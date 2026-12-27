package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.net.URI
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics

internal fun shareApi(input:String,base:String=BuildConfig.JOBLY_BASE_URL):String{
    val uri=URI(input.trim())
    val server=URI(base)
    require(uri.scheme=="https" && uri.host!=null && uri.host.equals(server.host,true) && uri.port==server.port)
    require(uri.rawUserInfo==null && uri.rawQuery==null && uri.rawFragment==null)
    val parts=uri.rawPath.split("/")
    require(parts.size==4 && parts.first().isEmpty())
    val token=localId(parts[3])
    return when(parts[1]+"/"+parts[2]){
        "public/recruitment-listing"->{require(token.length in 20..100);"/public/recruitment-listing/"+token}
        "cv/share"->"/cv-share/"+token
        "recruiter/discover"->"/recruiter/discover/"+token
        "shared/analytics"->{require(token.length in 40..60);"/shared/analytics/"+token}
        else->error("Unsupported link")
    }
}

@Composable internal fun SharedDocument(t:DeskLanguage,transport:JoblyTransport=JoblyApi,initialLink:String="",close:()->Unit){
    var input by remember{mutableStateOf(initialLink)}
    var document by remember{mutableStateOf<JSONObject?>(null)}
    var pdfPath by remember{mutableStateOf("")}
    var category by remember{mutableStateOf("")}
    var loading by remember{mutableStateOf(false)}
    var error by remember{mutableStateOf("")}
    val scope=rememberCoroutineScope()
    val focus=androidx.compose.ui.platform.LocalFocusManager.current
    androidx.activity.compose.BackHandler{close()}
    Column(Modifier.fillMaxSize().safeDrawingPadding().imePadding().clipToBounds().verticalScroll(rememberScrollState()).padding(20.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
        TextButton(onClick=close){Text(t("Retour","Back"))}
        Text(t("Lien de partage Jobly","Shared Jobly link"),Modifier.semantics{heading()},style=MaterialTheme.typography.headlineSmall)
        Text(t("CV, sélection de talents, liste officielle ou rapport partagé","Shared résumé, talent shortlist, official listing or report"))
        OutlinedTextField(input,{input=it.take(512);document=null;pdfPath="";error=""},enabled=!loading,modifier=Modifier.fillMaxWidth().keepFieldVisible(),maxLines=3,label={Text(t("Lien HTTPS","HTTPS link"))})
        Button(enabled=!loading && input.isNotBlank(),onClick={
            if(!loading){
                focus.clearFocus(force=true)
                document=null
                error=""
                loading=true
                scope.launch{
                    try{
                        val path=shareApi(input)
                        category=path.split("/")[1]
                        val result=transport.request(path,"GET",null,"")
                        if(category=="public"){
                            // Reject incomplete or malformed lists before exposing data or the PDF action.
                            result.rows("posts")
                            result.rows("errata")
                        }
                        document=result
                        pdfPath=if(category=="public" || category=="cv-share")path else ""
                        input=""
                    }catch(e:CancellationException){throw e}
                    catch(e:Exception){
                        error=when {
                            e is org.json.JSONException -> t("Liste incomplète. Rechargez le lien.","Incomplete listing. Reload the link.")
                            e is java.io.IOException -> t("Connexion interrompue. Réessayez avec ce lien.","Connection interrupted. Try this link again.")
                            e is JoblyFailure && e.status!=404 && e.status!=410 -> t.error(e)
                            else -> t("Lien invalide, expiré ou révoqué.","Invalid, expired or revoked link.")
                        }
                    }finally{loading=false}
                }
            }
        }){Text(t("Consulter","View"))}
        if(loading)JoblyPendingRead(t)
        if(error.isNotBlank())JoblyReadError(error)
        document?.let{d->
            if(pdfPath.isNotEmpty())key(pdfPath){PublicPdfSave(pdfPath,d.optInt("version"),t)}
            when(category){
                "public"->{
                    Text(d.field("companyName"),style=MaterialTheme.typography.titleLarge)
                    val info=listOf(d.field("city"),d.field("stage"),d.field("version").let{if(it.isBlank())"" else "v"+it}).filter{it.isNotBlank()}
                    if(info.isNotEmpty())Text(info.joinToString(" · "))
                    if(d.rows("posts").isEmpty())Text(t("Aucun poste publié.","No published positions."))
                    d.rows("posts").forEach{post->
                        Text(post.field("title"),style=MaterialTheme.typography.titleMedium)
                        post.strings("entries").forEachIndexed{i,name->Text((i+1).toString()+". "+name)}
                    }
                    d.rows("errata").forEach{Text(it.field("summary")+" · "+it.field("details"))}
                    Text(d.field("signerTitle"))
                }
                "cv-share"->{
                    Text(d.optJSONObject("user")?.field("displayName").orEmpty(),style=MaterialTheme.typography.titleLarge)
                    Text(d.optJSONObject("profile")?.field("headline").orEmpty())
                    Text(d.optJSONObject("profile")?.field("summary").orEmpty())
                    for(key in listOf("experiences","education","skills")){
                        val entries=d.optJSONArray(key)?:continue
                        for(i in 0 until entries.length()){
                            val entry=entries.optJSONObject(i)?:continue
                            HorizontalDivider()
                            Text(listOf("title","company","degree","school","institution","field","name","level","description").map{entry.field(it)}.filter{it.isNotBlank()}.joinToString(" · "))
                        }
                    }
                }
                "shared"->{
                    Text(d.field("title"),style=MaterialTheme.typography.titleLarge)
                    deskLocalDate(d.field("shareExpiresAt"),t,showTime=false).takeIf{it.isNotBlank()}?.let{Text(t("Fin du partage","Sharing expires")+" · "+it)}
                    Text(readableOutput(d.opt("payload")))
                }
                "recruiter"->{
                    Text(d.optJSONObject("share")?.field("jobTitle").orEmpty(),style=MaterialTheme.typography.titleLarge)
                    val entries=d.optJSONArray("talents")
                    if(entries==null || entries.length()==0)Text(t("Aucun talent proposé.","No recommendations."))
                    else for(i in 0 until entries.length()){
                        val row=entries.optJSONObject(i)?:continue
                        HorizontalDivider()
                        val score=row.field("matchPercent").toFloatOrNull()?.takeIf{it in 0f..100f}
                        Text(row.field("name")+if(score==null)"" else " · "+row.field("matchPercent")+" %")
                        Text(row.field("headline"))
                        Text(row.strings("skills").joinToString(" · "))
                    }
                }
            }
        }
    }
}
