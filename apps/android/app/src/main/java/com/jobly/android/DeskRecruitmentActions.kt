package com.jobly.android

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.semantics.*
import androidx.compose.ui.platform.testTag
import kotlinx.coroutines.*
import org.json.JSONObject
import java.net.URI
import javax.net.ssl.HttpsURLConnection

internal fun selectionRequest(id:String,decision:String,reason:String,now:Long?=null):JSONObject{
    val payload=JSONObject().put("applicationId",localId(id))
    if(decision=="score")return payload.put("action","score")
    require(decision in setOf("SHORTLISTED","RESERVE","DEFERRED","REJECTED"))
    payload.put("action","shortlist").put("status",decision)
    if(decision=="REJECTED"){
        require(reason.trim().length in 5..500)
        payload.put("reason",reason.trim())
    }
    if(decision=="DEFERRED"){
        val iso=java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",java.util.Locale.US)
        iso.timeZone=java.util.TimeZone.getTimeZone("UTC")
        payload.put("deferUntil",iso.format(java.util.Date(requireNotNull(now)+604800000L)))
    }
    return payload
}

@Composable internal fun RecruitmentSelection(session:JoblySession,t:DeskLanguage,row:JSONObject,busy:Boolean,write:(suspend ()->Unit)->Unit){
    if(session.role!="recruiter" || row.field("id").isBlank())return
    val score=row.optJSONObject("assessment")
    Text("ATS · "+(score?.field("atsScore")?.ifBlank{"—"}?:"—"))
    Text(t("Profil complet","Profile completeness")+" · "+(score?.field("profileCompleteness")?.takeIf{it.isNotBlank()}?.plus(" %")?:"—"))
    val current=row.optJSONObject("shortlist")?.field("status")
    var reason by remember(row){mutableStateOf("")}
    val options=mapOf("score" to t("Recalculer le score ATS","Recalculate ATS score"),
        "SHORTLISTED" to t("Retenir","Shortlist"),"RESERVE" to t("Placer dans le vivier","Add to pool"),
        "DEFERRED" to t("Différer de sept jours","Defer for seven days"),"REJECTED" to t("Refuser","Reject"))
    if(!current.isNullOrBlank()){
        val label=when(current){
            "SHORTLISTED"->t("Présélection","Shortlisted")
            "RESERVE"->t("Vivier","Talent pool")
            "DEFERRED"->t("Report","Deferred")
            "REJECTED"->t("Refus","Rejected")
            else->t("Statut à vérifier","Check status")
        }
        Text(t("Décision actuelle","Current decision")+" · "+label,Modifier.semantics{liveRegion=LiveRegionMode.Polite})
    }
    for((decision,label) in options){
        if(current==decision && decision!="DEFERRED")continue
        if(decision=="REJECTED"){
            OutlinedTextField(reason,{reason=it.take(500)},Modifier.fillMaxWidth(),enabled=!busy,label={Text(t("Motif du refus · 5 caractères minimum","Reason for rejection · 5 characters minimum"))})
            if(reason.trim().length<5)continue
        }
        ConfirmAction(t,label,t("Candidature","Application")+" "+row.field("id")+" · "+label+if(decision=="REJECTED")" · "+reason else "",busy){
            write{
                val stamp=if(decision=="DEFERRED")checkNotNull(session.serverTime.bounds()).earliest else 0L
                val payload=selectionRequest(row.field("id"),decision,reason,stamp)
                val result=session.call(Desk.PROCESS.api,"POST",payload)
                check(!result.isNull(if(decision=="score")"assessment" else "shortlist"))
            }
        }
    }
}

internal fun listingTicket(response:JSONObject,recruitment:String,version:String):Pair<URI,String>{
    require(response.getBoolean("ok"))
    val record=response.getJSONObject("export")
    require(record.field("status")=="READY")
    val path=record.getString("storagePath")
    val prefix=localId(recruitment)+"/"+localId(version)+"/"
    require(path.startsWith(prefix) && Regex("[A-Za-z0-9_-]+[.]pdf").matches(path.removePrefix(prefix)))
    val host=if(BuildConfig.JOBLY_PRODUCTION_ORIGIN)"mpoyaegtwtmhookdzqdy.supabase.co" else "ofqqrryamslxoqkklraw.supabase.co"
    val link=URI(response.getString("downloadUrl"))
    require(link.scheme=="https" && link.rawAuthority==host && link.host==host && link.rawFragment==null)
    require(link.rawPath=="/storage/v1/object/sign/recruitment-listings/"+path && link.rawQuery?.startsWith("token=")==true)
    val digest=record.getString("checksum")
    require(Regex("[a-f0-9]{64}").matches(digest))
    return link to digest
}

private fun saveListing(context:android.content.Context,destination:android.net.Uri,ticket:Pair<URI,String>){
    require(destination.scheme=="content")
    val connection=ticket.first.toURL().openConnection() as HttpsURLConnection
    try{
        connection.instanceFollowRedirects=false
        connection.useCaches=false
        connection.connectTimeout=12000
        connection.readTimeout=25000
        connection.setRequestProperty("Cookie","")
        check(connection.responseCode==200)
        val pdf=connection.inputStream.use{readRecruiterPdf(connection.contentType,connection.contentLengthLong,it)}
        try{
            val actual=java.security.MessageDigest.getInstance("SHA-256").digest(pdf).joinToString(""){"%02x".format(it)}
            require(actual==ticket.second)
            requireNotNull(context.contentResolver.openOutputStream(destination,"wt")).use{it.write(pdf)}
        }finally{pdf.fill(0)}
    }finally{connection.disconnect()}
}

@Composable internal fun ListingExport(session:JoblySession,t:DeskLanguage,row:JSONObject,expired:()->Unit){
    if(session.role!="recruiter" || row.optJSONArray("versions")==null)return
    val versions=row.rows("versions").filter{it.field("status") in setOf("PUBLISHED","EXTENDED","CLOSED")}
    if(versions.isEmpty()){
        Text(t("Aucune version publiable.","No publishable version."))
        return
    }
    val scope=rememberCoroutineScope()
    val context=LocalContext.current
    var version by remember(row){mutableStateOf(versions.first())}
    var stage by remember(row){mutableStateOf("CV")}
    var busy by remember(row){mutableStateOf(false)}
    var notice by remember(row){mutableStateOf("")}
    var ticket by remember(row){mutableStateOf<Pair<URI,String>?>(null)}
    val destination=rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/pdf")){uri->
        val pending=ticket
        if(uri!=null && pending!=null && !busy){
            busy=true
            scope.launch{
                try{
                    withContext(Dispatchers.IO){saveListing(context,uri,pending)}
                    notice=t("PDF enregistré.","PDF saved.")
                }catch(e:CancellationException){throw e}
                catch(_:Exception){notice=t("Téléchargement non confirmé. Vérifiez le lien ou réessayez.","Unconfirmed download. Check the link or retry.")}
                finally{busy=false}
            }
        }
    }
    if(ticket==null){
        Text(t("Version à publier","Version to publish"))
        for(v in versions)FilterChip(selected=v==version,onClick={version=v},enabled=!busy,label={Text("V"+v.field("versionNumber")+" · "+v.field("title"))})
        val phases=mapOf("CV" to "CV","TEST" to "Test","INTERVIEW" to t("Entretien","Interview"),"DECISION" to t("Décision","Decision"))
        Row(Modifier.horizontalScroll(rememberScrollState()),horizontalArrangement=Arrangement.spacedBy(8.dp)){
            phases.forEach{(key,label)->FilterChip(selected=stage==key,onClick={stage=key},enabled=!busy,label={Text(label)})}
        }
        ConfirmAction(t,t("Publier et générer le PDF","Publish and generate PDF"),
            t("Un lien public sera créé ou réutilisé pour les candidats consentants. Vérifiez votre habilitation.","A public link will be created or reused for consenting applicants. Verify your authority.")+" · V"+version.field("versionNumber")+" · "+phases[stage],busy){
            busy=true
            notice=""
            scope.launch{
                try{
                    val id=localId(row.getString("id"))
                    val selected=localId(version.getString("id"))
                    val payload=JSONObject().put("recruitmentId",id).put("versionId",selected).put("stage",stage).put("format","PDF").put("language",if(t.english)"en" else "fr")
                    ticket=listingTicket(session.call(Desk.LISTINGS.api,"POST",payload),id,selected)
                    notice=t("Liste générée. Lien de téléchargement valable une heure.","Listing generated. The download link is valid for one hour.")
                }catch(e:CancellationException){throw e}
                catch(e:Exception){if(e is JoblyFailure && e.status==401)expired() else notice=t("Publication non confirmée. Vérifiez avant toute nouvelle tentative.","Publication unconfirmed. Check before retrying.")}
                finally{busy=false}
            }
        }
    }else Button(enabled=!busy,onClick={destination.launch("Jobly-"+stage+".pdf")}){Text(t("Enregistrer le PDF","Save PDF"))}
    if(busy)LinearProgressIndicator(Modifier.fillMaxWidth())
    if(notice.isNotBlank())Text(notice,Modifier.semantics{liveRegion=LiveRegionMode.Polite})
}


/** Search and filters remain in DeskContent. Opening a row never changes its stage. */
@Composable internal fun RecruiterBoard(
    rows: List<JSONObject>, t: DeskLanguage, select: (JSONObject) -> Unit
) {
    val groups = remember(rows) { rows.groupBy { it.field("status") } }
    BoxWithConstraints(Modifier.fillMaxWidth().testTag("recruiter-board")) {
        val capacity = when {
            maxWidth >= 900.dp -> 3
            maxWidth >= 600.dp -> 2
            else -> 1
        }
        val lanes = minOf(capacity, groups.size).coerceAtLeast(1)
        val gutter = 20.dp
        val hint = if (groups.size > lanes) 28.dp else 0.dp
        val width = (maxWidth - hint - gutter * (lanes - 1)) / lanes
        Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement=Arrangement.spacedBy(gutter)) {
            for ((stage, candidates) in groups) key(stage) {
                var limit by remember(rows) { mutableIntStateOf(16) }
                Column(Modifier.width(width)) {
                    val label = when (stage) {
                        "" -> t("Étape à vérifier","Check stage")
                        "VIEWED" -> t("Consultée","Viewed")
                        "SHORTLISTED" -> t("Présélection","Shortlist")
                        "SCREENING" -> t("Examen","Screening")
                        else -> statusLabel(stage,t)
                    }
                    Text(label + " · " + candidates.size,
                        Modifier.padding(vertical=8.dp).semantics { heading() },
                        color=MaterialTheme.colorScheme.primary, style=MaterialTheme.typography.titleMedium)
                    HorizontalDivider(color=MaterialTheme.colorScheme.primary)
                    for (candidate in candidates.take(limit)) {
                        Column(
                            Modifier.fillMaxWidth().clickable(
                                role=Role.Button,
                                onClickLabel=t("Ouvrir la candidature","Open application")
                            ) { select(candidate) }.padding(vertical=14.dp),
                            verticalArrangement=Arrangement.spacedBy(4.dp)
                        ) {
                            Text(candidate.field("candidateName").ifBlank { t("Candidature","Application") },
                                style=MaterialTheme.typography.titleMedium)
                            val role = listOf("jobTitle","companyName","location","headline","accountType")
                                .map { candidate.field(it) }.filter { it.isNotBlank() }.joinToString(" · ")
                            if (role.isNotBlank()) Text(role, style=MaterialTheme.typography.bodyMedium)
                            val date = deskLocalDate(candidate.field("interviewAt"),t)
                            if (date.isNotBlank()) Text(t("Entretien","Interview")+" · "+date,
                                color=MaterialTheme.colorScheme.primary)
                        }
                        HorizontalDivider()
                    }
                    if (limit < candidates.size) TextButton(onClick={ limit += 16 }) {
                        Text(t("Voir plus","Show more")+" · "+(candidates.size-limit))
                    }
                }
            }
        }
    }
}
