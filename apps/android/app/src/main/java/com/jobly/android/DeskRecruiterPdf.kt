package com.jobly.android

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.*
import kotlinx.coroutines.*
import org.json.JSONObject
import java.net.URL
import javax.net.ssl.HttpsURLConnection

// The receipt flag comes from the authenticated recruiter list. Never open cvUrl or proofUrl.
internal fun recruiterAttachment(row:JSONObject):Pair<String,String>? {
    if(row.opt("directCvAvailable")!=true)return null
    val job=row.opt("recruiterJobId") as? String ?:return null
    val reference=row.opt("id") as? String ?:return null
    return runCatching{localId(job) to localId(reference)}.getOrNull()
}

internal fun recruiterPdfRequest(reference:String,owner:String)=JSONObject()
    .put("owner",localId(owner)).put("source","recruiter")
    .put("action","document").put("reference",localId(reference))

internal fun readRecruiterPdf(mime:String?,length:Long,input:java.io.InputStream):ByteArray {
    require(mime?.substringBefore(';')?.trim().equals("application/pdf",true))
    require(length==-1L || length in 6L..PDF_LIMIT.toLong())
    val buffer=ByteArray(PDF_LIMIT+1)
    try {
        var count=0
        while(true){
            val n=input.read(buffer,count,buffer.size-count)
            if(n<0)break
            require(n>0 && n<=PDF_LIMIT-count)
            count+=n
        }
        require(length==-1L || count.toLong()==length)
        require(count>=6 && String(buffer,0,5,Charsets.US_ASCII)=="%PDF-")
        return buffer.copyOf(count)
    } finally {buffer.fill(0)}
}

internal suspend fun fetchRecruiterPdf(job:String,reference:String,owner:String,bearer:String):ByteArray {
    require(bearer.isNotBlank() && bearer.none{it.isWhitespace()})
    var pending:ByteArray?=null
    try {
        withContext(Dispatchers.IO){
            val url=URL(BuildConfig.JOBLY_BASE_URL+"/api/jobs/"+localId(job))
            require(url.protocol=="https" && url.userInfo==null)
            val c=url.openConnection() as HttpsURLConnection
            try{
                c.instanceFollowRedirects=false
                c.useCaches=false
                c.connectTimeout=12000
                c.readTimeout=35000
                c.requestMethod="POST"
                c.setRequestProperty("Accept","application/pdf")
                c.setRequestProperty("Content-Type","application/json")
                c.setRequestProperty("Cache-Control","no-store")
                c.setRequestProperty("Cookie","")
                c.setRequestProperty("Authorization","Bearer "+bearer)
                val body=recruiterPdfRequest(reference,owner).toString().toByteArray()
                c.doOutput=true
                c.setFixedLengthStreamingMode(body.size)
                c.outputStream.use{it.write(body)}
                val status=c.responseCode
                if(status!=200)throw JoblyFailure(status)
                val length=c.getHeaderField("Content-Length")?.toLong() ?: -1L
                c.inputStream.use{pending=readRecruiterPdf(c.contentType,length,it)}
            }finally{c.disconnect()}
        }
        return checkNotNull(pending).also{pending=null}
    }finally{pending?.fill(0)}
}

@Composable internal fun DeskRecruiterPdf(session:JoblySession,t:DeskLanguage,row:JSONObject,busy:Boolean,expired:()->Unit){
    val attachment=recruiterAttachment(row) ?:return
    if(session.role!="recruiter" || session.institutionOnly)return
    val ticket=session.recruiterTicket()
    key(session,ticket,attachment){
        val resolver=LocalContext.current.contentResolver
        val scope=rememberCoroutineScope()
        var active by remember{mutableStateOf(false)}
        var pending by remember{mutableStateOf<ByteArray?>(null)}
        var message by remember{mutableStateOf("")}
        val failed=t("CV indisponible ou enregistrement impossible.","Résumé unavailable or could not be saved.")
        DisposableEffect(Unit){onDispose{pending?.fill(0);pending=null}}
        val save=rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/pdf")){uri->
            val bytes=pending
            pending=null
            if(uri==null || bytes==null){
                bytes?.fill(0)
                active=false
            }else scope.launch(start=CoroutineStart.UNDISPATCHED){
                try{
                    require(uri.scheme=="content")
                    check(ticket==session.recruiterTicket())
                    withContext(Dispatchers.IO){
                        checkNotNull(resolver.openOutputStream(uri,"wt")).use{out->
                            ensureActive()
                            check(ticket==session.recruiterTicket())
                            out.write(bytes)
                        }
                    }
                    message=t("CV enregistré.","Résumé saved.")
                }catch(e:CancellationException){throw e}
                catch(e:Exception){message=failed}
                finally{bytes.fill(0);active=false}
            }
        }
        OutlinedButton(enabled=!busy && !active,onClick={
            active=true
            message=""
            scope.launch{
                try{
                    check(attachment==recruiterAttachment(row))
                    pending=session.recruiterDocument(row,ticket)
                    ensureActive()
                    save.launch("Jobly-CV.pdf")
                }catch(e:Exception){
                    pending?.fill(0)
                    pending=null
                    active=false
                    if(e is CancellationException)throw e
                    if(e is JoblyFailure && e.status==401)expired() else message=failed
                }
            }
        }){Text(t("Enregistrer le CV reçu","Save submitted résumé"))}
        if(message.isNotEmpty())Text(message,Modifier.semantics{liveRegion=LiveRegionMode.Polite})
    }
}
