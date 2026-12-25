package com.jobly.android

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalContext
import kotlinx.coroutines.*
import java.net.URL
import javax.net.ssl.HttpsURLConnection

internal fun sharedPdfUrl(path:String):URL{
    require(Regex("/(public/recruitment-listing/[A-Za-z0-9_-]{20,100}|cv-share/[A-Za-z0-9_-]{1,160})").matches(path))
    return URL(BuildConfig.JOBLY_BASE_URL+"/api"+path+"/pdf").also{
        require(it.protocol=="https" && it.userInfo==null && it.query==null && it.ref==null)
    }
}

private suspend fun transferPdf(context:android.content.Context,path:String,version:Int,dest:Uri)=withContext(Dispatchers.IO){
    require(dest.scheme=="content")
    val connection=sharedPdfUrl(path).openConnection() as HttpsURLConnection
    try{
        connection.useCaches=false
        connection.instanceFollowRedirects=false
        connection.setRequestProperty("Accept","application/pdf")
        connection.setRequestProperty("Cookie","")
        connection.setRequestProperty("Cache-Control","no-store")
        connection.connectTimeout=12000
        connection.readTimeout=35000
        if(connection.responseCode!=200)throw JoblyFailure(connection.responseCode)
        if(path.startsWith("/public/")){
            check(version>0 && connection.getHeaderField("Content-Disposition")?.contains("listing-officiel-jobly-v"+version+".pdf")==true)
        }
        val bytes=connection.inputStream.use{readRecruiterPdf(connection.contentType,connection.contentLengthLong,it)}
        try{
            ensureActive()
            requireNotNull(context.contentResolver.openOutputStream(dest,"wt")).use{it.write(bytes)}
        }finally{bytes.fill(0)}
    }finally{connection.disconnect()}
}

@Composable internal fun PublicPdfSave(path:String,version:Int,t:DeskLanguage){
    var busy by remember{mutableStateOf(false)}
    var notice by remember{mutableStateOf("")}
    val context=LocalContext.current
    val scope=rememberCoroutineScope()
    val save=rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/pdf")){dest->
        if(dest==null)busy=false
        else scope.launch{
            try{
                transferPdf(context,path,version,dest)
                notice=t("PDF enregistré.","PDF saved.")
            }catch(e:CancellationException){throw e}
            catch(e:Exception){
                notice=if(e is JoblyFailure && e.status in setOf(403,404,410))t("Partage expiré ou révoqué.","Share expired or revoked.")
                else t("Enregistrement impossible. Vérifiez le partage et la taille du PDF (3 Mio maximum).","Could not save. Check sharing and PDF size (3 MiB maximum).")
            }finally{busy=false}
        }
    }
    ConfirmAction(t,t("Enregistrer le PDF","Save PDF"),
        t("La copie enregistrée reste accessible après révocation du lien. Choisissez un emplacement privé.","Saved copies remain accessible after revocation. Choose private storage."),busy){
        busy=true
        notice=""
        try{save.launch(if(path.startsWith("/public/"))"Jobly-liste-v"+version+".pdf" else "Jobly-CV.pdf")}
        catch(e:Exception){busy=false;notice=t("Sélecteur indisponible.","File picker unavailable.")}
    }
    if(busy)LinearProgressIndicator()
    if(notice.isNotBlank())Text(notice)
}
