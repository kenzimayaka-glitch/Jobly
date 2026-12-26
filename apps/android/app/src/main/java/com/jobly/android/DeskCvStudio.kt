package com.jobly.android

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.*
import org.json.JSONObject
import java.net.URI
import java.net.URL
import javax.net.ssl.HttpsURLConnection

/** Only the server's short-lived link for the current owner's original is accepted. */
internal fun privateOriginalLink(raw:String,owner:String):URI {
    val host=if(BuildConfig.JOBLY_PRODUCTION_ORIGIN)"mpoyaegtwtmhookdzqdy.supabase.co" else "ofqqrryamslxoqkklraw.supabase.co"
    val link=URI(raw)
    require(link.scheme=="https" && link.rawAuthority==host && link.host==host && link.rawFragment==null)
    val prefix="/storage/v1/object/sign/talent-cvs/"+localId(owner)+"/"
    require(link.rawPath.startsWith(prefix))
    require(link.rawPath.removePrefix(prefix).matches(Regex("(?i)[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}[.]pdf")))
    require(link.rawQuery?.matches(Regex("token=[A-Za-z0-9_.-]+"))==true)
    return link
}

internal fun readDeskPdf(input:java.io.InputStream):ByteArray {
    val stream=java.io.ByteArrayOutputStream()
    val chunk=ByteArray(16384)
    while(true){
        val n=input.read(chunk)
        if(n<0)break
        require(n>0 && n<=PDF_LIMIT-stream.size())
        stream.write(chunk,0,n)
    }
    return stream.toByteArray().also{checkCv(it)}
}

// An original is retrieved with the signed URL alone. Bearer credentials stay on the Jobly origin.
internal suspend fun fetchDeskPdf(link:URI?,payload:JSONObject?,bearer:String):ByteArray=withContext(Dispatchers.IO){
    require((link!=null && payload==null && bearer.isBlank()) ||
        (link==null && payload!=null && bearer.isNotBlank()))
    val url=link?.toURL()?:URL(BuildConfig.JOBLY_BASE_URL+"/api/talent/cv/export")
    require(url.protocol=="https" && url.userInfo==null)
    val connection=url.openConnection() as HttpsURLConnection
    try{
        connection.instanceFollowRedirects=false
        connection.useCaches=false
        connection.connectTimeout=12000
        connection.readTimeout=35000
        connection.setRequestProperty("Accept","application/pdf")
        connection.setRequestProperty("Cache-Control","no-store")
        connection.setRequestProperty("Cookie","")
        if(payload!=null){
            connection.requestMethod="POST"
            connection.setRequestProperty("Authorization","Bearer "+bearer)
            connection.setRequestProperty("Content-Type","application/json")
            val bytes=payload.toString().toByteArray()
            connection.doOutput=true
            connection.setFixedLengthStreamingMode(bytes.size)
            connection.outputStream.use{it.write(bytes)}
        }
        val status=connection.responseCode
        if(status!=200)throw JoblyFailure(if(link!=null && status==401)403 else status)
        check(connection.contentType?.substringBefore(';')?.trim().equals("application/pdf",true))
        require(connection.contentLength<=PDF_LIMIT)
        connection.inputStream.use{readDeskPdf(it)}
    }finally{connection.disconnect()}
}

private val cvLimits=NativeCvHubContract.limits+mapOf("fullName" to 120,"headline" to 180,
    "email" to 160,"experience" to 10000,"education" to 6000)
private fun draftFields(values:Map<String,String>)=cvLimits.mapValues{(k,max)->
    values[k].orEmpty().filterNot{it.isISOControl() && it !in listOf('\n','\t','\r')}.take(max)
}
internal fun extractedDeskCv(cv:JSONObject):Map<String,String>{
    val result=draftFields(cvLimits.keys.associateWith{key->
        if(key=="skills" && cv.optJSONArray(key)!=null)cv.strings(key).joinToString(", ")
        else (cv.opt(key) as? String).orEmpty()
    })
    require(result.values.any{it.isNotBlank()})
    return result
}
internal fun deskProfileCv(data:JSONObject):Map<String,String>{
    fun list(key:String,vararg fields:String):String{
        val entries=data.optJSONArray(key)?:return ""
        return (0 until entries.length()).mapNotNull{i->
            val row=entries.optJSONObject(i)?:return@mapNotNull null
            fields.map{row.field(it)}.filter{it.isNotBlank()}.joinToString(" · ").ifBlank{null}
        }.joinToString(if(key=="skills")", " else "\n")
    }
    val user=data.getJSONObject("user")
    val profile=data.optJSONObject("profile")?:JSONObject()
    return draftFields(mapOf("fullName" to user.field("displayName"),"headline" to profile.field("headline"),
        "email" to user.field("email"),"phone" to profile.field("phone").ifBlank{user.field("phone")},
        "summary" to profile.field("summary"),"skills" to list("skills","name"),
        "experience" to list("experiences","title","company","startDate","endDate","description"),
        "education" to list("education","degree","school","startDate","endDate")))
}
internal fun deskCvPayload(fields:Map<String,String>,service:String,paymentId:String):JSONObject{
    require(service in setOf("ATS","OPTIMIZED"))
    require(NativeCvHubContract.draft(JSONObject(fields))!=null && fields==draftFields(fields))
    require(fields.getValue("fullName").isNotBlank())
    return JSONObject().put("service",service).put("cv",JSONObject(fields)).apply{
        if(paymentId.isNotBlank())put("paymentId",localId(paymentId.trim()))
    }
}

@Composable internal fun DeskCvStudio(session:JoblySession,t:DeskLanguage,data:JSONObject,expired:()->Unit){
    if(session.role!="talent" || session.institutionOnly)return
    key(session,session.owner,data){CvEditor(session,t,data,expired)}
}

@Composable private fun CvEditor(session:JoblySession,t:DeskLanguage,data:JSONObject,expired:()->Unit){
    val resolver=LocalContext.current.contentResolver
    val focus=androidx.compose.ui.platform.LocalFocusManager.current
    val scope=rememberCoroutineScope()
    val initial=remember{deskProfileCv(data)}
    var drafts by remember{mutableStateOf(mapOf("ATS" to initial,"OPTIMIZED" to initial))}
    var service by remember{mutableStateOf("ATS")}
    val fields=drafts.getValue(service)
    var expanded by remember{mutableStateOf(false)}
    var preview by remember{mutableStateOf(false)}
    var busy by remember{mutableStateOf(false)}
    var picking by remember{mutableStateOf(false)}
    var selected by remember{mutableStateOf<ByteArray?>(null)}
    var result by remember{mutableStateOf<ByteArray?>(null)}
    var failure by remember{mutableStateOf("")}
    var saved by remember{mutableStateOf(false)}
    var payment by remember(service){mutableStateOf("")}
    var needsPayment by remember(service){mutableStateOf(false)}
    var extracted by remember{mutableStateOf<Map<String,String>?>(null)}
    val locked=busy||picking
    fun launchCv(action:suspend ()->Unit){
        if(busy)return
        busy=true
        failure=""
        saved=false
        scope.launch{
            try{action()}
            catch(e:CancellationException){throw e}
            catch(e:Exception){
                when((e as? JoblyFailure)?.status){
                    401->expired()
                    402->{needsPayment=true;failure=t("Un paiement confirmé est requis pour cet export. Aucun débit effectué ici.","This export requires a confirmed payment. No charge was made here.")}
                    413->failure=t("Le PDF dépasse la limite de votre formule.","The PDF exceeds your plan limit.")
                    422->failure=t("Le PDF doit contenir du texte lisible.","The PDF needs readable text.")
                    else->failure=if(e is JoblyFailure)t.error(e) else t("Opération interrompue. Vérifiez le document et sa destination.","Operation interrupted. Check the document and destination.")
                }
            }finally{busy=false}
        }
    }
    DisposableEffect(Unit){onDispose{selected?.fill(0);result?.fill(0)}}
    val save=rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/pdf")){uri->
        val bytes=result
        result=null
        picking=false
        if(bytes!=null){
            if(uri==null)bytes.fill(0)
            else launchCv{
                try{
                    require(uri.scheme=="content")
                    withContext(Dispatchers.IO){requireNotNull(resolver.openOutputStream(uri,"w")).use{it.write(bytes)}}
                    saved=true
                }finally{bytes.fill(0)}
            }
        }
    }
    fun savePdf(name:String,read:suspend ()->ByteArray){
        launchCv{
            result=read()
            picking=true
            try{save.launch(name)}catch(e:Exception){picking=false;result?.fill(0);result=null;throw e}
        }
    }
    val pick=rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()){uri->
        val expected=picking
        picking=false
        if(uri!=null && expected)launchCv{
            require(uri.scheme=="content")
            selected=withContext(Dispatchers.IO){requireNotNull(resolver.openInputStream(uri)).use{readDeskPdf(it)}}
        }
    }
    if(preview)NativeCvLocalPreview(fields,if(t.english)"en" else "fr"){preview=false}
    if(data.optJSONObject("user")?.field("cvOriginalFileName").orEmpty().isNotBlank()){
        OutlinedButton(onClick={savePdf("Jobly-original.pdf"){session.originalDocument()}},enabled=!locked){
            Text(t("Télécharger mon original privé","Download my private original"))
        }
    }
    Button(onClick={expanded=!expanded},enabled=!locked,modifier=Modifier.testTag("cv-studio")){
        Text(if(expanded)t("Replier l’éditeur","Collapse editor")else t("Préparer une variante","Prepare a version"))
    }
    if(busy)LinearProgressIndicator(Modifier.fillMaxWidth())
    if(saved)Text(t("PDF enregistré.","PDF saved."),Modifier.semantics{liveRegion=LiveRegionMode.Polite})
    if(failure.isNotBlank())Text(failure,Modifier.semantics{liveRegion=LiveRegionMode.Polite},color=MaterialTheme.colorScheme.error)
    if(!expanded)return
    Text(t("Chaque version part de votre profil. Les modifications restent ici jusqu’à la fermeture de cette page. Vérifiez les champs avant l’export.",
        "Each version starts with your profile. Edits stay here until you leave this page. Review the fields before exporting."))
    Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
        for(code in listOf("ATS","OPTIMIZED"))FilterChip(selected=service==code,enabled=!locked,
            onClick={focus.clearFocus(force=true);service=code;failure="";saved=false},label={Text(if(code=="ATS")"ATS" else t("Optimisé","Optimized"))})
    }
    OutlinedButton(enabled=!locked,onClick={focus.clearFocus(force=true);
        picking=true
        try{pick.launch(arrayOf("application/pdf"))}catch(_:Exception){picking=false;failure=t("Sélecteur indisponible.","Picker unavailable.")}
    }){Text(t("Extraire le contenu d’un PDF","Extract text from a PDF"))}
    fun cancelImport(){selected?.fill(0);selected=null}
    selected?.let{pdf->
        AlertDialog(onDismissRequest={cancelImport()},title={Text(t("Analyser ce PDF ?","Analyze this PDF?"))},
            text={Text(t("J’IA peut utiliser vos crédits. Limite de 1 Mo en formule gratuite, 3 Mo sinon. L’original enregistré et le profil restent inchangés.",
                "J’IA may use your credits. The free plan allows 1 MB, other plans 3 MB. Your saved original and profile stay unchanged."))},
            dismissButton={TextButton(onClick={cancelImport()}){Text(t("Annuler","Cancel"))}},
            confirmButton={Button(onClick={selected=null;launchCv{try{extracted=session.extractDraft(pdf)}finally{pdf.fill(0)}}}){Text(t("Analyser","Analyze"))}})
    }
    extracted?.let{values->
        AlertDialog(onDismissRequest={extracted=null},title={Text(t("Utiliser les champs extraits ?","Use extracted fields?"))},
            text={Text(t("Les champs renseignés remplaceront ceux de cette variante uniquement.","Non-empty fields will replace those in this version only."))},
            dismissButton={TextButton(onClick={extracted=null}){Text(t("Ignorer","Discard"))}},
            confirmButton={Button(onClick={drafts=drafts+(service to (fields+values.filterValues{it.isNotBlank()}));extracted=null}){
                Text(t("Utiliser et relire","Use and review"))}})
    }
    val labels=listOf(t("Nom complet","Full name"),t("Titre professionnel","Headline"),t("Courriel","Email"),
        t("Téléphone","Phone"),t("Résumé","Summary"),t("Compétences","Skills"),t("Expériences","Experience"),t("Formation","Education"))
    cvLimits.keys.forEachIndexed{i,k->
        OutlinedTextField(value=fields.getValue(k),onValueChange={value->
            drafts=drafts+(service to (fields+(k to value.take(cvLimits.getValue(k)))))
            saved=false
        },enabled=!locked,modifier=Modifier.fillMaxWidth().keepFieldVisible().testTag("desk-cv-"+k),label={Text(labels[i])},
            singleLine=i<4,maxLines=if(i<4)1 else 6)
    }
    OutlinedButton(enabled=!locked,onClick={focus.clearFocus(force=true);preview=true}){Text(t("Aperçu du brouillon local","Preview local draft"))}
    if(needsPayment)OutlinedTextField(payment,{payment=it.trim().take(100)},enabled=!locked,singleLine=true,
        label={Text(t("Référence du paiement CV confirmé","Confirmed CV payment ID"))},modifier=Modifier.fillMaxWidth().keepFieldVisible())
    Text(t("Le PDF sera enregistré à l’emplacement choisi. Utilisez un dossier privé.","The PDF will be saved where you choose. Use a private folder."))
    Button(onClick={focus.clearFocus(force=true);savePdf("Jobly-"+service+".pdf"){session.exportDraft(fields,service,payment)}},
        enabled=!locked&&fields.getValue("fullName").isNotBlank()&&(!needsPayment||payment.isNotBlank())){
        Text(t("Exporter le PDF Jobly","Export Jobly PDF"))
    }
}
