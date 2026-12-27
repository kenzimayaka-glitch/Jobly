package com.jobly.android

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import com.google.firebase.FirebaseApp
import com.google.firebase.FirebaseOptions
import com.google.firebase.messaging.FirebaseMessaging
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import kotlinx.coroutines.launch
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.collect
import kotlinx.coroutines.withTimeoutOrNull
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONObject

/** Revoke locally without waiting for the network. Serialize DELETE behind
 * any outstanding POST, ignoring the old reply even for the same account. */
internal class PushBindingQueue {
    private val requests=Mutex()
    private var ticket:Any?=null
    private var registering=false

    @Synchronized fun begin():Any {
        registering=true
        return Any().also{ticket=it}
    }
    @Synchronized fun finish(key:Any){
        if(ticket===key)registering=false
    }
    @Synchronized fun awaitingRegistration()=registering
    @Synchronized fun current(key:Any)=ticket===key && registering
    @Synchronized fun rotate():Any?{
        if(registering)return null
        return Any().also{ticket=it}
    }
    @Synchronized fun revoke(clear:()->Unit){
        ticket=null
        registering=false
        clear()
    }
    suspend fun bind(key:Any,allowed:()->Boolean,send:suspend ()->Boolean,save:()->Unit):Boolean =
        requests.withLock{
            if(!synchronized(this){ticket===key && allowed()})return@withLock false
            if(!send())return@withLock false
            synchronized(this){
                if(ticket!==key || !allowed())false else {save();true}
            }
        }
    suspend fun remove(send:suspend ()->Unit)=requests.withLock{send()}
}

/** Never persist an access token or display the plaintext contents of an account alert. */
internal object JoblyPush {
    const val ACTION = "com.jobly.android.OPEN_ALERTS"
    private const val CHANNEL = "jobly-account-notifications"
    private val fidPattern=Regex("[A-Za-z0-9_-]{22}")
    private val noticePattern=Regex("[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}")
    private val ids=MutableStateFlow("")
    private val bindings=PushBindingQueue()
    private fun storage(context:Context)=context.getSharedPreferences("jobly_push",Context.MODE_PRIVATE)
    fun hasConsentFor(context:Context,owner:String)=owner.isNotBlank()&&storage(context).getString("owner","")==owner
    internal fun devicePrefs(context: Context) = storage(context)
    fun permitted(context:Context)=Build.VERSION.SDK_INT<33 ||
        context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED
    fun enabled(context:Context)=BuildConfig.JOBLY_FCM_ENABLED && context.packageName=="com.jobly.android" &&
        BuildConfig.JOBLY_PRODUCTION_ORIGIN
    private fun initialize(context:Context):FirebaseMessaging? {
        if(!enabled(context))return null
        if(FirebaseApp.getApps(context).none{it.name==FirebaseApp.DEFAULT_APP_NAME}) {
            FirebaseApp.initializeApp(context,FirebaseOptions.Builder()
                .setApplicationId("1:158734275847:android:7995c18ef404cc293961a2")
                .setProjectId("jobly-276db").setGcmSenderId("158734275847")
                .setApiKey(BuildConfig.JOBLY_FCM_API_KEY).build())
        }
        return FirebaseMessaging.getInstance()
    }
    private fun channel(context:Context):NotificationManager {
        val manager=context.getSystemService(NotificationManager::class.java)
        val french=java.util.Locale.getDefault().language!="en"
        if(Build.VERSION.SDK_INT>=26)manager.createNotificationChannel(NotificationChannel(CHANNEL,if(french)"Actualités de votre compte" else "Your account updates",NotificationManager.IMPORTANCE_DEFAULT))
        return manager
    }
    fun onRegistered(context:Context,id:String)=synchronized(bindings){
        if(!enabled(context)||!fidPattern.matches(id))return@synchronized
        if(!bindings.awaitingRegistration() && storage(context).getString("owner","").isNullOrBlank())return@synchronized
        storage(context).edit().putString("fid",id).apply()
        ids.value=id
    }
    suspend fun activate(context:Context,session:JoblySession):Boolean {
        if(!enabled(context)||!permitted(context)||session.owner.isBlank())return false
        val owner=session.owner
        val prefs=storage(context)
        // Block notifications from the previous account before network binding.
        val key=synchronized(bindings){
            prefs.edit().putBoolean("bound",false).apply()
            ids.value=""
            bindings.begin()
        }
        try{
            channel(context)
            val messenger=initialize(context)?:return false
            // A newly started device can still be negotiating its Play Services
            // connection. Await the registration task as well as the SDK's FID
            // callback. Only a successful task for a still-current opt-in can bind.
            repeat(2){attempt->
                if(!bindings.current(key) || session.owner!=owner || !permitted(context))return false
                val completed=kotlinx.coroutines.CompletableDeferred<Boolean>()
                val task=try{messenger.register()}catch(e:RuntimeException){return false}
                task.addOnCompleteListener { result->completed.complete(result.isSuccessful) }
                val ok=withTimeoutOrNull(35000L){completed.await()}?:return false
                if(!bindings.current(key))return false
                if(ok){
                    val fid=withTimeoutOrNull(10000L){ids.first{fidPattern.matches(it)}}
                    if(fid!=null)return bind(context,session,owner,fid,key)
                }else if(task.exception !is java.io.IOException)return false
                if(attempt==0)kotlinx.coroutines.delay(1500L)
            }
            return false
        }finally{bindings.finish(key)}
    }
    private suspend fun bind(context:Context,session:JoblySession,owner:String,fid:String,key:Any):Boolean{
        if(owner.isBlank()||session.owner!=owner||!fidPattern.matches(fid))return false
        val prefs=storage(context)
        return try{
            bindings.bind(key,allowed={session.owner==owner && permitted(context) && ids.value==fid},send={
                session.call("/notifications/device","POST",JSONObject().put("fid",fid).put("platform","android")).opt("ok")==true
            },save={
                prefs.edit().putBoolean("bound",true).putString("owner",owner).putString("boundFid",fid).apply()
            })
        }
        catch(e:kotlinx.coroutines.CancellationException){throw e}
        catch(e:Exception){false}
    }
    /** Rotation callbacks are synchronized only while the same authenticated account is active. */
    suspend fun observeRegistration(context:Context,session:JoblySession){
        val owner=session.owner
        ids.collect{fid->
            val key=synchronized(bindings){
                if(!fidPattern.matches(fid)||!permitted(context)||session.owner!=owner||!hasConsentFor(context,owner)
                    || storage(context).getString("boundFid","")==fid)return@synchronized null
                bindings.rotate()?.also{storage(context).edit().putBoolean("bound",false).apply()}
            }
            if(key!=null)bind(context,session,owner,fid,key)
        }
    }
    fun clearLocal(context:Context){
        bindings.revoke{
            storage(context).edit().putBoolean("bound",false).remove("fid").remove("owner").remove("boundFid").apply()
            ids.value=""
            val manager=context.getSystemService(NotificationManager::class.java)
            manager.activeNotifications.filter{it.tag?.startsWith("jobly-push:")==true}.forEach{manager.cancel(it.tag,it.id)}
        }
        if(enabled(context)&&FirebaseApp.getApps(context).isNotEmpty())runCatching{FirebaseMessaging.getInstance().unregister()}
    }
    suspend fun deactivate(context:Context,session:JoblySession){
        val owner=session.owner
        clearLocal(context)
        try { bindings.remove{if(owner.isNotBlank() && session.owner==owner)session.call("/notifications/device","DELETE")} }
        catch(e:kotlinx.coroutines.CancellationException){throw e}
        catch(_:Exception){} // Local delivery is disabled even if disconnecting offline.
    }
    fun show(context:Context,id:String)=synchronized(bindings){
        if(!enabled(context)||!permitted(context)||!noticePattern.matches(id)||!storage(context).getBoolean("bound",false))return@synchronized
        val french=java.util.Locale.getDefault().language!="en"
        val intent=Intent(context,JoblyDeskActivity::class.java).setAction(ACTION).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        val pending=PendingIntent.getActivity(context,0,intent,PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val builder=if(Build.VERSION.SDK_INT>=26)Notification.Builder(context,CHANNEL) else @Suppress("DEPRECATION") Notification.Builder(context)
        val n=builder.setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle("Jobly").setContentText(if(french)"Une nouvelle notification vous attend." else "You have a new notification.")
            .setContentIntent(pending).setVisibility(Notification.VISIBILITY_PRIVATE).setOnlyAlertOnce(true).setAutoCancel(true).build()
        channel(context).notify("jobly-push:"+id,0,n)
    }
}
class JoblyMessagingService:FirebaseMessagingService(){
    override fun onRegistered(installationId:String){JoblyPush.onRegistered(applicationContext,installationId)}
    override fun onMessageReceived(message:RemoteMessage){message.data["id"]?.let{JoblyPush.show(applicationContext,it)}}
    override fun onUnregistered(installationId:String){ /* FID may be re-used on the next authenticated opt-in. */ }
}

internal enum class PhoneAlertState { OFF, RETRY, ACTIVE }

internal fun phoneAlertState(
    optedIn: Boolean, consent: Boolean, bound: Boolean, permitted: Boolean
): PhoneAlertState = when {
    !optedIn || !consent -> PhoneAlertState.OFF
    !bound || !permitted -> PhoneAlertState.RETRY
    else -> PhoneAlertState.ACTIVE
}

@androidx.compose.runtime.Composable
internal fun JoblyAlertPreferences(session:JoblySession,t:DeskLanguage){
    val context=androidx.compose.ui.platform.LocalContext.current.applicationContext
    val scope=androidx.compose.runtime.rememberCoroutineScope()
    var settings by androidx.compose.runtime.remember{androidx.compose.runtime.mutableStateOf<JSONObject?>(null)}
    var message by androidx.compose.runtime.remember{androidx.compose.runtime.mutableStateOf("")}
    var busy by androidx.compose.runtime.remember{androidx.compose.runtime.mutableStateOf(false)}
    var expanded by androidx.compose.runtime.remember{androidx.compose.runtime.mutableStateOf(false)}
    fun change(key:String,value:Boolean){
        if(busy)return
        busy=true
        scope.launch {
            try {
                if(key=="push"&&!value)JoblyPush.deactivate(context,session)
                val next=session.call("/notifications/preferences","PATCH",JSONObject().put(key,value)).getJSONObject("preferences")
                settings=next
                if(key=="push"&&value&&!JoblyPush.activate(context,session)){
                    message=t("Notification non activée sur cet appareil. Réessayez.","Notifications not activated on this device. Retry.")
                }else message=""
            }catch(e:kotlinx.coroutines.CancellationException){throw e}
            catch(_:Exception){message=t("Réglage indisponible.","Setting unavailable.")}
            finally{busy=false}
        }
    }
    val permission=androidx.activity.compose.rememberLauncherForActivityResult(androidx.activity.result.contract.ActivityResultContracts.RequestPermission()){allowed->
        if(allowed)change("push",true) else message=t("Autorisation refusée. Les notifications restent dans Jobly.","Permission denied. Updates remain in Jobly.")
    }
    androidx.compose.runtime.LaunchedEffect(session.owner){
        try{settings=session.call("/notifications/preferences").getJSONObject("preferences")}
        catch(e:kotlinx.coroutines.CancellationException){throw e}catch(_:Exception){message=t("Préférences indisponibles.","Preferences unavailable.")}
    }
    val value=settings
    androidx.compose.foundation.layout.Column {
        androidx.compose.material3.TextButton(onClick={expanded=!expanded}){androidx.compose.material3.Text(t("Régler mes notifications","Notification preferences"))}
        if(value!=null && expanded){
            androidx.compose.material3.Text(t("Les alertes compatibles sont créées dans Jobly ; les autres réglages contrôlent les alertes téléphone.","Match alerts are created in Jobly; other settings control phone alerts."))
            val labels=mapOf("matching" to t("Compatibilité ≥ 90 %","Match ≥ 90%"),"applications" to t("Candidatures","Applications"),
             "recruitment" to t("Recrutement","Recruitment"),"messages" to t("Messages","Messages"),"support" to t("Assistance","Support"),
             "billing" to t("Abonnements et paiements","Billing"),"security" to t("Sécurité","Security"),"events" to t("Événements et formations","Events and training"),
             "community" to t("Communautés","Communities"),"jia" to "J’IA","updates" to t("Mises à jour","Updates"),"other" to t("Autres","Other"))
            val lifecycle = androidx.lifecycle.compose.LocalLifecycleOwner.current.lifecycle
            val owner = session.owner
            val prefs = JoblyPush.devicePrefs(context)
            fun readState() = phoneAlertState(
                value.optBoolean("push"), JoblyPush.hasConsentFor(context, owner),
                prefs.getBoolean("bound", false), JoblyPush.permitted(context)
            )
            var phone by androidx.compose.runtime.remember(owner, value) {
                androidx.compose.runtime.mutableStateOf(readState())
            }
            androidx.compose.runtime.DisposableEffect(lifecycle, owner, value) {
                val observer = androidx.lifecycle.LifecycleEventObserver { _, event ->
                    if (event == androidx.lifecycle.Lifecycle.Event.ON_RESUME) phone = readState()
                }
                val listener = android.content.SharedPreferences.OnSharedPreferenceChangeListener { _, _ ->
                    phone = readState()
                }
                prefs.registerOnSharedPreferenceChangeListener(listener)
                lifecycle.addObserver(observer)
                phone = readState()
                onDispose {
                    lifecycle.removeObserver(observer)
                    prefs.unregisterOnSharedPreferenceChangeListener(listener)
                }
            }
            if (phone == PhoneAlertState.RETRY) {
                androidx.compose.material3.Text(t("Les alertes sont suspendues sur ce téléphone.", "Alerts are paused on this phone."))
            }
            androidx.compose.material3.TextButton(enabled=!busy&&JoblyPush.enabled(context),onClick={
                if (phone == PhoneAlertState.ACTIVE) change("push",false)
                else if(JoblyPush.permitted(context))change("push",true)
                else if(Build.VERSION.SDK_INT>=33)permission.launch(Manifest.permission.POST_NOTIFICATIONS)
            }) {
                androidx.compose.material3.Text(when (phone) {
                    PhoneAlertState.ACTIVE -> t("Désactiver les alertes téléphone","Turn off phone alerts")
                    PhoneAlertState.OFF -> t("Activer les alertes téléphone","Enable phone alerts")
                    PhoneAlertState.RETRY -> t("Réessayer l’activation","Retry activation")
                })
            }
            if (phone == PhoneAlertState.RETRY) {
                androidx.compose.material3.TextButton(enabled=!busy, onClick={ change("push",false) }) {
                    androidx.compose.material3.Text(t("Désactiver les alertes téléphone","Turn off phone alerts"))
                }
            }
            labels.forEach{(key,label)->androidx.compose.material3.TextButton(enabled=!busy,onClick={change(key,!value.optBoolean(key,true))}){
                androidx.compose.material3.Text(label+" : "+if(value.optBoolean(key,true))t("Activé","On") else t("Désactivé","Off"))
            }}
        }
        if(message.isNotBlank())androidx.compose.material3.Text(message)
    }
}
