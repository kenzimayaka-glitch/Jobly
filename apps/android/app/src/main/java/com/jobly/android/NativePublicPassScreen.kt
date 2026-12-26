package com.jobly.android

import android.net.Uri
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.SecureFlagPolicy
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.URL
import javax.net.ssl.HttpsURLConnection

internal sealed class PublicPassResult {
    object Loading:PublicPassResult()
    object Invalid:PublicPassResult()
    object Unavailable:PublicPassResult()
    data class Valid(val usages:Int):PublicPassResult()
}
internal object NativePublicPassContract {
    private val codePattern=Regex("JOBLY-MOB-[0-9a-f]{32}")
    fun code(route:String):String?=route.removePrefix("/pass/").takeIf{route=="/pass/"+it&&codePattern.matches(it)}
    fun parse(body:String,code:String):PublicPassResult {
        return runCatching{
            val p=JSONObject(body).getJSONObject("pass")
            require(p.getString("passCode")==code&&p.getString("status")=="VALID")
            val n=p.get("passUsages");require(n is Number&&n.toDouble()==n.toInt().toDouble()&&n.toInt()>0)
            PublicPassResult.Valid(n.toInt())
        }.getOrElse{PublicPassResult.Invalid}
    }
    suspend fun load(route:String):PublicPassResult=withContext(Dispatchers.IO){
        val code=code(route)?:return@withContext PublicPassResult.Invalid
        val base=Uri.parse(BuildConfig.JOBLY_BASE_URL.trimEnd('/'))
        if(base.scheme!="https"||base.host.isNullOrBlank()||base.userInfo!=null||base.encodedQuery!=null||base.encodedFragment!=null)return@withContext PublicPassResult.Unavailable
        val endpoint=base.buildUpon().appendPath("api").appendPath("pass").appendPath(code).build()
        val connection=runCatching{URL(endpoint.toString()).openConnection() as HttpsURLConnection}.getOrNull()?:return@withContext PublicPassResult.Unavailable
        try{
            connection.instanceFollowRedirects=false
            connection.useCaches=false
            connection.connectTimeout=8000
            connection.readTimeout=8000
            connection.requestMethod="GET"
            connection.setRequestProperty("Accept","application/json")
            connection.setRequestProperty("Cache-Control","no-store")
            when(connection.responseCode){
                404->PublicPassResult.Invalid
                200->{val b=connection.inputStream.use{stream->val out=java.io.ByteArrayOutputStream();val buffer=ByteArray(1024);while(true){val count=stream.read(buffer);if(count<0)break;if(out.size()+count>8192)return@withContext PublicPassResult.Unavailable;out.write(buffer,0,count)};out.toString("UTF-8")};parse(b,code)}
                else->PublicPassResult.Unavailable
            }
        }catch(_:Exception){PublicPassResult.Unavailable}finally{connection.disconnect()}
    }
}
@Composable internal fun NativePublicPassScreen(route:String,onHome:()->Unit,modifier:Modifier=Modifier,t:DeskLanguage=DeskLanguage(false)){
    val lifecycle=LocalLifecycleOwner.current.lifecycle
    var resumed by remember(lifecycle){mutableStateOf(lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED))}
    var result by remember(route){mutableStateOf<PublicPassResult>(PublicPassResult.Loading)}
    var retry by remember(route){mutableIntStateOf(0)}
    DisposableEffect(lifecycle){
        val observer=LifecycleEventObserver{_,event->
            if(event==Lifecycle.Event.ON_RESUME)resumed=true
            else if(event==Lifecycle.Event.ON_PAUSE||event==Lifecycle.Event.ON_STOP){resumed=false;result=PublicPassResult.Loading}
        }
        lifecycle.addObserver(observer)
        onDispose{lifecycle.removeObserver(observer)}
    }
    LaunchedEffect(route,resumed,retry){
        result=PublicPassResult.Loading
        if(resumed){
            result=NativePublicPassContract.load(route)
            if(result is PublicPassResult.Valid){delay(30000);result=PublicPassResult.Unavailable}
        }
    }
    Box(modifier.fillMaxSize()){
        Dialog(onDismissRequest=onHome,properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn,usePlatformDefaultWidth=false,dismissOnClickOutside=false)){
            Surface(Modifier.fillMaxSize(),color=MaterialTheme.colorScheme.background){
                PublicPassDetails(route,result,t,{retry++},onHome)
            }
        }
    }
}

@Composable internal fun PublicPassDetails(
    route:String, result:PublicPassResult, t:DeskLanguage, retry:()->Unit, onHome:()->Unit
){
    Column(Modifier.fillMaxSize().safeDrawingPadding().clipToBounds()
        .verticalScroll(rememberScrollState()).padding(24.dp),verticalArrangement=Arrangement.spacedBy(16.dp)){
        Text("JOBLY MOBILITY PASS",Modifier.semantics { heading() },style=MaterialTheme.typography.headlineMedium)
        val state = Modifier.semantics { liveRegion = LiveRegionMode.Polite }
        when(result){
            PublicPassResult.Loading->{
                CircularProgressIndicator()
                Text(t("Vérification en cours…","Checking pass…"),state)
            }
            PublicPassResult.Invalid->{
                Text(t("Pass invalide","Invalid pass"),state,color=MaterialTheme.colorScheme.error,style=MaterialTheme.typography.titleLarge)
                Text(t("Ce code ne correspond à aucun pass Jobly Mobility actif.","This code does not match an active Jobly Mobility pass."))
            }
            PublicPassResult.Unavailable->{
                Text(t("Vérification indisponible","Verification unavailable"),state,style=MaterialTheme.typography.titleLarge)
                Text(t("Vérifiez votre connexion ou relancez la vérification. Aucun droit ne peut être confirmé hors connexion.",
                    "Check your connection or try again. A pass cannot be verified offline."))
            }
            is PublicPassResult.Valid->{
                Surface(Modifier.fillMaxWidth(), shape = MaterialTheme.shapes.extraLarge,
                    color = MaterialTheme.colorScheme.primaryContainer) {
                    Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text(t("Pass actif","Active pass"), state, style=MaterialTheme.typography.titleLarge)
                        Text(t("Utilisations restantes","Remaining uses")+" · "+result.usages,style=MaterialTheme.typography.titleMedium)
                        HorizontalDivider(color=MaterialTheme.colorScheme.onPrimaryContainer.copy(alpha=.35f))
                        Text(NativePublicPassContract.code(route).orEmpty(),style=MaterialTheme.typography.bodyLarge,
                            fontFamily=FontFamily.Monospace)
                    }
                }
                Text(t("Présentez ce code au partenaire pour validation. Les droits sont contrôlés côté Jobly.",
                    "Show this code to the partner for validation. Jobly checks your eligibility."))
            }
        }
        if(result !is PublicPassResult.Loading)Button(onClick=retry,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){
            Text(t("Vérifier à nouveau","Check again"))
        }
        OutlinedButton(onClick=onHome,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){
            Text(t("Retour à JOBLY","Back to JOBLY"))
        }
    }
}
