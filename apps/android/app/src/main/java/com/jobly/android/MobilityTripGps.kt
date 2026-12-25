package com.jobly.android

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.location.*
import android.os.Bundle
import android.os.Looper
import android.os.SystemClock
import androidx.activity.ComponentActivity
import androidx.activity.compose.LocalActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver

internal fun trackedMeters(distance:Float,accuracy:Float,seconds:Float):Float {
    if(!distance.isFinite() || !accuracy.isFinite() || seconds !in 1f..60f || accuracy !in 0f..50f)return 0f
    return if(distance>maxOf(5f,accuracy) && distance/seconds<=65f)distance else 0f
}

internal class TripProgress(context:Context,owner:String,id:String){
    private val key=java.security.MessageDigest.getInstance("SHA-256").digest(("trip:"+owner+":"+id).toByteArray()).joinToString(""){"%02x".format(it)}
    private val file=android.util.AtomicFile(java.io.File(context.noBackupFilesDir,"trip-"+key))
    fun read():Float=runCatching{file.openRead().use{java.io.DataInputStream(it).readFloat()}}.getOrNull()?.takeIf{it.isFinite() && it>=0f}?:0f
    fun store(value:Float){
        val out=runCatching{file.startWrite()}.getOrNull()?:return
        try{java.io.DataOutputStream(out).writeFloat(value);file.finishWrite(out)}catch(_:Exception){file.failWrite(out)}
    }
    fun clear(){file.delete()}
}

@Composable internal fun TripGps(t:DeskLanguage,owner:String,id:String,isTracking:Boolean,select:(String?)->Unit){
    val context=LocalContext.current
    val lifecycle=(LocalActivity.current as? ComponentActivity)?.lifecycle ?:return
    val manager=context.getSystemService(LocationManager::class.java)?:return
    val progress=remember(owner,id){TripProgress(context,owner,id)}
    var meters by remember(owner,id){mutableFloatStateOf(progress.read())}
    var message by remember(owner,id){mutableStateOf("")}
    val fine=Manifest.permission.ACCESS_FINE_LOCATION
    fun start(){
        when{
            context.checkSelfPermission(fine)!=PackageManager.PERMISSION_GRANTED->message=t("Position précise refusée. Le trajet reste accessible.","Precise location denied. The trip remains accessible.")
            !manager.isProviderEnabled(LocationManager.GPS_PROVIDER)->message=t("Activez le GPS puis réessayez.","Enable GPS and retry.")
            else->{message=t("Recherche du signal GPS…","Waiting for GPS…");select(id)}
        }
    }
    val permission=rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()){start()}
    Text(t("Distance GPS estimée","Estimated GPS distance")+" · "+meters.toInt()+" m")
    if(message.isNotBlank())Text(message)
    if(!isTracking){
        ConfirmAction(t,if(meters>0)t("Reprendre le GPS","Resume GPS") else t("Démarrer le GPS","Start GPS"),
            t("Utiliser la position précise uniquement sur cet écran pour mesurer le trajet. Seule la distance reste sur ce téléphone. Aucun partage. La collecte s’arrête en quittant cet écran ou en passant en arrière-plan.",
              "Use precise location only on this screen to measure your trip. Only distance stays on this phone. Nothing is shared. Tracking stops when you leave this screen or switch apps."),false){
            if(context.checkSelfPermission(fine)==PackageManager.PERMISSION_GRANTED)start()
            else permission.launch(arrayOf(Manifest.permission.ACCESS_COARSE_LOCATION,fine))
        }
        if(meters>0f)TextButton(onClick={meters=0f;progress.clear()}){Text(t("Effacer la distance","Clear distance"))}
        return
    }
    OutlinedButton(onClick={select(null);message=""}){Text(t("Suspendre le GPS","Pause GPS"))}
    DisposableEffect(owner,id,lifecycle){
        var prev:Location?=null
        var listening=false
        val listener=object:LocationListener{
            override fun onLocationChanged(location:Location){
                if(!listening || !location.hasAccuracy() || location.accuracy>50f ||
                    SystemClock.elapsedRealtimeNanos()-location.elapsedRealtimeNanos !in 0L..15000000000L)return
                message=t("Précision","Accuracy")+" ± "+location.accuracy.toInt()+" m"
                val old=prev
                if(old==null){prev=location;return}
                val seconds=(location.elapsedRealtimeNanos-old.elapsedRealtimeNanos)/1_000_000_000f
                val delta=trackedMeters(location.distanceTo(old),maxOf(location.accuracy,old.accuracy),seconds)
                if(delta>0){
                    meters+=delta
                    progress.store(meters)
                }
                if(delta>0 || seconds>60f)prev=location
            }
            override fun onProviderDisabled(provider:String){select(null);message=t("GPS désactivé","GPS disabled")}
            override fun onProviderEnabled(provider:String){}
            @Deprecated("Legacy listener")
            override fun onStatusChanged(provider:String?,status:Int,extras:Bundle?){}
        }
        fun stop(){
            listening=false
            prev=null
            runCatching{manager.removeUpdates(listener)}
        }
        // The permission result may be delivered before the activity resumes.
        var authorized=true
        fun subscribe(){
            if(!authorized || listening || !lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED))return
            if(context.checkSelfPermission(fine)!=PackageManager.PERMISSION_GRANTED){
                authorized=false
                select(null)
                return
            }
            try{
                manager.requestLocationUpdates(LocationManager.GPS_PROVIDER,3000L,3f,listener,Looper.getMainLooper())
                listening=true
            }catch(e:RuntimeException){authorized=false;select(null);message=t("GPS indisponible.","GPS unavailable.")}
        }
        val observer=LifecycleEventObserver{_,event->
            if(event==Lifecycle.Event.ON_RESUME)subscribe()
            if(event==Lifecycle.Event.ON_PAUSE){
                authorized=false
                stop()
                select(null)
                message=t("GPS suspendu.","GPS paused.")
            }
        }
        lifecycle.addObserver(observer)
        subscribe()
        onDispose{stop();lifecycle.removeObserver(observer)}
    }
}
