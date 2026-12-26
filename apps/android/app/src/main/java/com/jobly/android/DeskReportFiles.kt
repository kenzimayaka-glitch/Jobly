package com.jobly.android

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalContext
import kotlinx.coroutines.*
import org.json.JSONObject
import java.net.URL
import javax.net.ssl.HttpsURLConnection

internal suspend fun downloadExecutiveReport(token:String):ByteArray = withContext(Dispatchers.IO){
    require(token.isNotBlank() && token.none{it.isWhitespace()})
    val url=URL(BuildConfig.JOBLY_BASE_URL+"/api/admin/analytics/export?format=pdf")
    require(url.protocol=="https" && url.userInfo==null)
    val c=url.openConnection() as HttpsURLConnection
    try{
        c.instanceFollowRedirects=false
        c.useCaches=false
        c.connectTimeout=12000
        c.readTimeout=45000
        c.setRequestProperty("Cookie","")
        c.setRequestProperty("Authorization","Bearer "+token)
        c.setRequestProperty("Accept","application/pdf")
        if(c.responseCode!=200)throw JoblyFailure(c.responseCode)
        require(!c.getHeaderField("X-Report-Id").isNullOrBlank())
        c.inputStream.use{readRecruiterPdf(c.contentType,c.contentLength.toLong(),it)}
    }finally{c.disconnect()}
}

private fun reportCsv(rows:List<JSONObject>):ByteArray {
    val fields=listOf("departCity","arriveeCity","distanceKm","costTotal","subventionPercent","status","createdAt")
    fun cell(value:String):String{
        val clean=value.replace(Regex("[\\r\\n\\t]")," ").trim()
        val prefix=if(clean.isNotEmpty() && clean.first() in "=+-@")"'" else ""
        return "\""+prefix+clean.replace("\"","\"\"")+"\""
    }
    return buildString{
        append("\uFEFF").append(fields.joinToString(";")).append("\r\n")
        rows.forEach{r->append(fields.joinToString(";"){cell(r.field(it))}).append("\r\n")}
    }.toByteArray()
}

@Composable internal fun SaveDeskReport(session:JoblySession,t:DeskLanguage,expired:()->Unit,rows:List<JSONObject>?=null){
    val admin=rows==null
    val context=LocalContext.current
    val scope=rememberCoroutineScope()
    var busy by remember{mutableStateOf(false)}
    var note by remember{mutableStateOf("")}
    var ticket by remember{mutableLongStateOf(-1L)}
    val picker=rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument(if(admin)"application/pdf" else "text/csv")){uri->
        if(uri==null)busy=false
        else scope.launch{
            try{
                check(uri.scheme=="content" && ticket==session.reportGeneration(admin))
                val bytes=if(rows==null)session.executiveReport(ticket) else reportCsv(rows)
                try{
                    withContext(Dispatchers.IO){
                        check(ticket==session.reportGeneration(admin))
                        requireNotNull(context.contentResolver.openOutputStream(uri,"wt")).use{it.write(bytes)}
                    }
                    note=t("Rapport enregistré.","Report saved.")
                }finally{bytes.fill(0)}
            }catch(e:CancellationException){throw e}
            catch(e:Exception){
                if(e is JoblyFailure && e.status==401)expired()
                else note=t("Export non confirmé. Actualisez la liste.","Export unconfirmed. Refresh the list.")
            }finally{busy=false}
        }
    }
    OutlinedButton(enabled=!busy && (admin||!rows.isNullOrEmpty()),onClick={
        try{
            ticket=session.reportGeneration(admin)
            busy=true
            note=""
            picker.launch(if(admin)"Jobly-360.pdf" else "Jobly-mobility.csv")
        }catch(e:Exception){busy=false;note=t("Export indisponible.","Export unavailable.")}
    }){Text(if(admin)t("Générer et archiver le rapport PDF","Generate and archive PDF report") else t("Exporter cette sélection (CSV)","Export this selection (CSV)"))}
    if(busy)LinearProgressIndicator()
    if(note.isNotBlank())Text(note)
}

@Composable internal fun PartnerReports(session:JoblySession,t:DeskLanguage,expired:()->Unit,rows:List<JSONObject>){
    var query by remember(rows){mutableStateOf("")}
    OutlinedTextField(query,{query=it.take(100)},label={Text(t("Ville ou état sur cette page","City or status on this page"))},singleLine=true)
    val visible=rows.filter{row->listOf("departCity","arriveeCity","status").any{row.field(it).contains(query.trim(),true)}}
    Text(t("Résultats sur cette page","Results on this page")+" · "+visible.size)
    SaveDeskReport(session,t,expired,visible)
    visible.forEach{row->
        HorizontalDivider()
        Text(row.field("departCity")+" → "+row.field("arriveeCity"))
        Text(listOf(row.field("status"),row.field("costTotal"),deskLocalDate(row.field("createdAt"),t,showTime=false)).filter{it.isNotBlank()}.joinToString(" · "))
    }
}
