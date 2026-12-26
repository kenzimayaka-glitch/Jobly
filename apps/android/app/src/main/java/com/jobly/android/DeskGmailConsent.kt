package com.jobly.android

import java.net.URI
import java.net.URLDecoder
import android.app.Activity
import android.app.ActivityManager
import android.os.SystemClock
import androidx.activity.ComponentActivity
import androidx.activity.compose.LocalActivity
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver

/** Do not launch arbitrary redirects, embedded pages or extra permissions. */
internal fun checkedGmailConsent(url:String):String {
    require(url.length in 1..8192 && url.all{it.code in 33..126})
    val consent=URI(url)
    require(consent.scheme=="https" && consent.rawAuthority=="accounts.google.com" &&
        consent.rawPath=="/o/oauth2/v2/auth" && consent.rawFragment==null)
    val fields=mutableMapOf<String,String>()
    for(entry in requireNotNull(consent.rawQuery).split('&')){
        require('=' in entry)
        val name=entry.substringBefore('=')
        val value=URLDecoder.decode(entry.substringAfter('='),"UTF-8")
        require(value.isNotBlank() && value.none{it.isISOControl()} && fields.put(name,value)==null)
    }
    require(fields.keys==setOf("client_id","response_type","redirect_uri","prompt","scope","state","access_type"))
    require(fields["response_type"]=="code" && fields["access_type"]=="offline" && fields["prompt"]=="consent")
    require(fields["redirect_uri"]==BuildConfig.JOBLY_BASE_URL+"/api/talent/gmail/callback")
    require(fields.getValue("state").matches(Regex("[A-Za-z0-9_-]{32,2048}")))
    require(fields.getValue("client_id").matches(Regex("[A-Za-z0-9_-]+[.]apps[.]googleusercontent[.]com")))
    require(fields.getValue("scope").split(" ").toSet()==setOf("openid","email","profile","https://www.googleapis.com/auth/gmail.send"))
    return consent.toASCIIString()
}

internal fun deskDateTime(timestamp:Long,english:Boolean):String =
    java.text.DateFormat.getDateTimeInstance(java.text.DateFormat.MEDIUM,java.text.DateFormat.SHORT,
        if(english) java.util.Locale.UK else java.util.Locale.FRANCE).format(java.util.Date(timestamp))

// Main thread only. No Activity, account identifier, token or callback URL
// is retained here. At most one browser launch can own the app-link return.
internal class GmailBrowserReturn(val taskId:Int){
    private var started=0L

    fun start(now:Long=SystemClock.elapsedRealtime()){
        started=now
        active=this
    }

    fun cancel(){
        if(active===this)active=null
    }

    fun resume(now:Long=SystemClock.elapsedRealtime()):Boolean{
        if(active!==this)return false
        active=null
        return now-started in 0L..TTL
    }

    companion object{
        private const val TTL=600_000L
        private var active:GmailBrowserReturn?=null

        // With a browser in a separate task, Android may create a fresh
        // exported activity for /jobs. Return to the original screen only
        // while that screen is waiting. A cold start still requires login.
        @Suppress("DEPRECATION")
        fun returnToCaller(incoming:Activity):Boolean{
            val ticket=active?:return false
            if(SystemClock.elapsedRealtime()-ticket.started !in 0L..TTL){
                ticket.cancel()
                return false
            }
            if(incoming.taskId==ticket.taskId)return true
            return runCatching{
                val manager=incoming.getSystemService(ActivityManager::class.java)
                val caller=manager?.appTasks?.firstOrNull{it.taskInfo.id==ticket.taskId}
                    ?:return@runCatching false
                caller.moveToFront()
                true
            }.getOrDefault(false)
        }
    }
}

@Composable
internal fun rememberGmailReturn(session:JoblySession,refresh:()->Unit):GmailBrowserReturn?{
    val activity=LocalActivity.current as? ComponentActivity ?:return null
    val owner=session.owner
    val ticket=remember(activity,session,owner){GmailBrowserReturn(activity.taskId)}
    val reload by rememberUpdatedState(refresh)
    DisposableEffect(ticket){
        val observer=LifecycleEventObserver{_,event->
            if(event==Lifecycle.Event.ON_RESUME && ticket.resume() &&
                owner.isNotBlank() && session.owner==owner && session.role=="talent" && !session.institutionOnly){
                reload()
            }
        }
        activity.lifecycle.addObserver(observer)
        onDispose{
            ticket.cancel()
            activity.lifecycle.removeObserver(observer)
        }
    }
    return ticket
}
