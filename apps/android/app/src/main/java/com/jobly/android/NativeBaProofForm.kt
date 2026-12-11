package com.jobly.android

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Bundle
import android.os.Looper
import android.os.SystemClock
import android.util.Base64
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.*
import org.json.JSONObject
import java.util.UUID
import kotlin.coroutines.resume

internal object NativeBaProofContract {
    const val MAX=10*1024*1024
    const val CHUNK=24*1024
    val types=setOf("image/jpeg","image/png","application/pdf")
    private val idPattern=Regex("^[a-f0-9-]{36}$")
    fun valid(action:String,raw:String):Boolean=runCatching{
        require(raw.length<=33000)
        val o=JSONObject(raw)
        require(idPattern.matches(o.get("id") as String))
        fun keys(vararg fields:String)=o.keys().asSequence().toSet()==fields.toSet()
        fun size(k:String)=o.get(k).let{it is Int&&it in 1..MAX}
        fun coord(k:String,max:Double)=o.get(k).let{it is Number&&it.toDouble().isFinite()&&it.toDouble() in -max..max}
        when(action){
            "baProofBegin"->keys("id","frontMime","frontSize","backMime","backSize","lat","lng","consents")&&o.get("frontMime") in types&&o.get("backMime") in types&&size("frontSize")&&size("backSize")&&coord("lat",90.0)&&coord("lng",180.0)&&NativeB6ResidualContract.ba(o.get("consents") as String)
            "baProofChunk"->keys("id","side","index","data")&&o.get("side") in setOf("front","back")&&o.get("index").let{it is Int&&it in 0..(MAX-1)/CHUNK}&&o.get("data").let{it is String&&it.length in 4..32768&&it.length%4==0&&it.matches(Regex("[A-Za-z0-9+/]+={0,2}"))}
            "baProofSubmit"->keys("id")
            else->false
        }
    }.getOrDefault(false)
    suspend fun transmit(front:NativeProofFile,back:NativeProofFile,location:Location,consents:String,onAction:(String,String)->Unit){
        val id=UUID.randomUUID().toString()
        val begin=JSONObject().put("id",id).put("frontMime",front.mime).put("frontSize",front.bytes.size).put("backMime",back.mime).put("backSize",back.bytes.size).put("lat",location.latitude).put("lng",location.longitude).put("consents",consents).toString()
        require(valid("baProofBegin",begin))
        onAction("baProofBegin",begin)
        for((side,file) in listOf("front" to front,"back" to back)){
            var offset=0;var index=0
            while(offset<file.bytes.size){
                val end=minOf(offset+CHUNK,file.bytes.size)
                val raw=JSONObject().put("id",id).put("side",side).put("index",index++).put("data",Base64.encodeToString(file.bytes,offset,end-offset,Base64.NO_WRAP)).toString()
                onAction("baProofChunk",raw);offset=end;delay(5)
            }
        }
        onAction("baProofSubmit",JSONObject().put("id",id).toString())
    }
}

@SuppressLint("MissingPermission")
private suspend fun freshBaLocation(context:Context):Location? {
    val fine=context.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED
    val coarse=context.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)==PackageManager.PERMISSION_GRANTED
    if(!fine&&!coarse)return null
    val manager=context.getSystemService(LocationManager::class.java)?:return null
    val provider=when{
        fine&&manager.isProviderEnabled(LocationManager.GPS_PROVIDER)->LocationManager.GPS_PROVIDER
        manager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)->LocationManager.NETWORK_PROVIDER
        else->return null
    }
    return withTimeoutOrNull(20000L){
        suspendCancellableCoroutine<Location?>{continuation->
            val listener=object:LocationListener{
                override fun onLocationChanged(location:Location){
                    val age=SystemClock.elapsedRealtimeNanos()-location.elapsedRealtimeNanos
                    if(continuation.isActive)continuation.resume(location.takeIf{age in 0L..60000000000L&&it.latitude.isFinite()&&it.longitude.isFinite()})
                }
                override fun onProviderEnabled(provider:String){}
                override fun onProviderDisabled(provider:String){runCatching{manager.removeUpdates(this)};if(continuation.isActive)continuation.resume(null)}
                @Deprecated("Legacy listener callback")
                override fun onStatusChanged(provider:String?,status:Int,extras:Bundle?){}
            }
            continuation.invokeOnCancellation{runCatching{manager.removeUpdates(listener)}}
            runCatching{manager.requestSingleUpdate(provider,listener,Looper.getMainLooper())}.onFailure{if(continuation.isActive)continuation.resume(null)}
        }
    }
}

@Composable internal fun NativeBaProofForm(data:NativeB6Catalog,lang:String,onAction:(String,String)->Unit){
    if(!data.allowed||data.providerWriteLocked||!NativeB6CatalogContract.baRoute(data.route))return
    val en=lang=="en";fun l(fr:String,e:String)=if(en)e else fr
    val context=LocalContext.current;val scope=rememberCoroutineScope()
    var front by remember(data.route){mutableStateOf<NativeProofFile?>(null)}
    var back by remember(data.route){mutableStateOf<NativeProofFile?>(null)}
    var location by remember(data.route){mutableStateOf<Location?>(null)}
    var locating by remember(data.route){mutableStateOf(false)}
    var reading by remember(data.route){mutableStateOf(false)}
    var sent by remember(data.route){mutableStateOf(false)}
    var confirm by remember(data.route){mutableStateOf(false)}
    var notice by remember(data.route){mutableStateOf("")}
    val checks=remember(data.route){mutableStateListOf(false,false,false,false)}
    fun locate(){if(locating||sent)return;locating=true;confirm=false;location=null;scope.launch{
        try{location=freshBaLocation(context);notice=if(location==null)l("Localisation indisponible. Activez la localisation et réessayez.","Location unavailable. Enable location and retry.") else ""}
        catch(e:CancellationException){throw e}
        catch(_:Exception){notice=l("Localisation indisponible.","Location unavailable.")}
        finally{locating=false}
    }}
    val permission=rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()){result->
        if(result.values.any{it})locate() else notice=l("Autorisation de localisation refusée.","Location permission denied.")
    }
    fun picked(uri:android.net.Uri?,isFront:Boolean){
        if(uri==null||sent||reading)return
        confirm=false;reading=true
        if(isFront){front?.bytes?.fill(0);front=null}else{back?.bytes?.fill(0);back=null}
        scope.launch{
            var file:NativeProofFile?=null
            try{
                withContext(Dispatchers.IO){file=NativePaymentProofContract.read(context.contentResolver,uri)}
                require(file?.mime in NativeBaProofContract.types)
                if(isFront)front=file else back=file
                file=null;notice=""
            }catch(e:CancellationException){throw e}
            catch(_:Exception){notice=l("Document refusé. JPEG, PNG ou PDF, 10 Mo maximum.","Document refused. JPEG, PNG or PDF, max 10 MB.")}
            finally{file?.bytes?.fill(0);reading=false}
        }
    }
    val frontPicker=rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()){picked(it,true)}
    val backPicker=rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()){picked(it,false)}
    DisposableEffect(data.route){onDispose{front?.bytes?.fill(0);back?.bytes?.fill(0)}}
    val labels=listOf(l("Conditions du programme et rémunération","Program terms and remuneration"),l("Confidentialité et protection des données","Privacy and data protection"),l("Sécurité de mon accès","Account security"),l("Intégrité et lutte contre la fraude","Integrity and anti-fraud"))
    val ready=front!=null&&back!=null&&location!=null&&checks.all{it}&&!reading&&!locating&&!sent
    AlphaImmersiveCard(Modifier.fillMaxWidth()){
        Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
            Text(l("Dossier de vérification","Verification application"),style=MaterialTheme.typography.titleLarge)
            Text(l("La position est demandée une seule fois pour le programme BA. Aucun suivi permanent.","Location is requested once for the BA program. No continuous tracking."))
            OutlinedButton(onClick={
                if(context.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED||context.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)==PackageManager.PERMISSION_GRANTED)locate()
                else permission.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION,Manifest.permission.ACCESS_COARSE_LOCATION))
            },enabled=!locating&&!sent,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(if(location==null)l("Autoriser et relever ma position","Consent and obtain location") else l("Actualiser ma position","Refresh location"))}
            if(locating)CircularProgressIndicator()
            if(location!=null)Text(l("Position disponible pour ce dossier.","Location available for this application."))
            Text(l("Document d’identité — deux faces","Identity document — both sides"),style=MaterialTheme.typography.titleMedium)
            OutlinedButton(onClick={frontPicker.launch(NativeBaProofContract.types.toTypedArray())},enabled=!reading&&!sent,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(if(front==null)l("Choisir le recto","Choose front") else l("Recto sélectionné — remplacer","Front selected — replace"))}
            OutlinedButton(onClick={backPicker.launch(NativeBaProofContract.types.toTypedArray())},enabled=!reading&&!sent,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(if(back==null)l("Choisir le verso","Choose back") else l("Verso sélectionné — remplacer","Back selected — replace"))}
            if(reading)CircularProgressIndicator()
            Text(l("Consultez les conditions complètes dans les paramètres avant de les accepter.","Read the complete terms in settings before accepting."))
            labels.forEachIndexed{i,label->Row(verticalAlignment=Alignment.CenterVertically){Checkbox(checked=checks[i],onCheckedChange={checks[i]=it;confirm=false},enabled=!sent);Text(label)}}
            if(notice.isNotBlank())Text(notice)
            if(sent){CircularProgressIndicator();Text(l("Vérification serveur. Ne soumettez pas à nouveau.","Server verification. Do not submit again."))}
            else if(confirm){
                Text(l("Transmettre les deux pièces, votre position et vos consentements à JOBLY ? Une validation humaine reste nécessaire.","Send both documents, location and consents to JOBLY? Human review remains required."))
                AlphaImmersiveButton(onClick={
                    val f=front;val b=back;val loc=location
                    if(!sent&&ready&&f!=null&&b!=null&&loc!=null){
                        sent=true;scope.launch{
                            try{
                                val age=SystemClock.elapsedRealtimeNanos()-loc.elapsedRealtimeNanos
                                require(age in 0L..300000000000L)
                                val consent=JSONObject().put("programme",true).put("privacy",true).put("security",true).put("antiFraud",true).toString()
                                NativeBaProofContract.transmit(f,b,loc,consent,onAction)
                            }catch(e:CancellationException){throw e}
                            catch(_:Exception){notice=l("Envoi interrompu. Actualisez le dossier avant toute nouvelle tentative.","Submission interrupted. Refresh the application before retrying.")}
                            finally{f.bytes.fill(0);b.bytes.fill(0);front=null;back=null;location=null}
                        }
                    }
                },enabled=ready,modifier=Modifier.fillMaxWidth()){Text(l("Confirmer la transmission","Confirm submission"))}
                TextButton(onClick={confirm=false}){Text(l("Annuler","Cancel"))}
            }else AlphaImmersiveButton(onClick={confirm=true},enabled=ready,modifier=Modifier.fillMaxWidth()){Text(l("Vérifier mon dossier","Review my application"))}
        }
    }
}
