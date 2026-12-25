package com.jobly.android

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import kotlinx.coroutines.*
import org.json.JSONObject
import java.net.URI
import javax.net.ssl.HttpsURLConnection

internal fun eventProofLink(row:JSONObject):URI {
    val host=if(BuildConfig.JOBLY_PRODUCTION_ORIGIN)"mpoyaegtwtmhookdzqdy.supabase.co" else "ofqqrryamslxoqkklraw.supabase.co"
    val link=URI(row.getString("proofUrl"))
    val path=row.getString("proofPath")
    val prefix=localId(row.getString("userId"))+"/"
    require(path.startsWith(prefix) && path.removePrefix(prefix).matches(Regex("(?i)[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}[.](jpg|png|webp|gif)")))
    require(link.scheme=="https" && link.rawAuthority==host && link.rawFragment==null)
    require(link.rawPath=="/storage/v1/object/sign/jobly-payment-proofs/"+path)
    require(link.rawQuery?.matches(Regex("token=[A-Za-z0-9_.-]{1,4096}"))==true)
    return link
}

private suspend fun readProof(row:JSONObject):Bitmap=withContext(Dispatchers.IO){
    val c=eventProofLink(row).toURL().openConnection() as HttpsURLConnection
    val limit=10*1024*1024
    val buffer=ByteArray(limit+1)
    try{
        c.instanceFollowRedirects=false
        c.useCaches=false
        c.connectTimeout=12000
        c.readTimeout=20000
        c.setRequestProperty("Cookie","")
        c.setRequestProperty("Cache-Control","no-store")
        require(c.responseCode==200 && c.contentLength in 1..limit)
        val size=c.contentLength
        c.inputStream.use{input->
            var n=0
            while(n<size){
                val count=input.read(buffer,n,size-n)
                require(count>0)
                n+=count
            }
            require(input.read()==-1)
        }
        val opts=BitmapFactory.Options().apply{inJustDecodeBounds=true}
        BitmapFactory.decodeByteArray(buffer,0,size,opts)
        require(opts.outMimeType in setOf("image/jpeg","image/png","image/webp","image/gif"))
        require(opts.outWidth in 1..12000 && opts.outHeight in 1..12000)
        opts.inJustDecodeBounds=false
        opts.inSampleSize=1
        while(maxOf(opts.outWidth,opts.outHeight)/opts.inSampleSize>2048)opts.inSampleSize*=2
        requireNotNull(BitmapFactory.decodeByteArray(buffer,0,size,opts))
    }finally{buffer.fill(0);c.disconnect()}
}

@Composable internal fun EventReview(session:JoblySession,t:DeskLanguage,row:JSONObject,busy:Boolean,write:(suspend ()->Unit)->Unit){
    if(session.role!="admin" || row.field("status")!="SUBMITTED")return
    val id=row.field("id")
    val payment=row.optJSONObject("payment")?:return
    val event=row.optJSONObject("event")?:return
    if(id.isBlank() || payment.field("id")!=row.field("paymentId") || event.field("id")!=row.field("eventId"))return
    val summary=event.field("title")+" · "+payment.field("amount")+" "+payment.field("currency")
    Text(summary,style=MaterialTheme.typography.titleMedium)
    if(row.field("proofPath").endsWith(".pdf",true)){
        Text(t("Vérifiez ce PDF dans la console d’administration.","Review this PDF in the administration console."))
        return
    }
    var image by remember(row){mutableStateOf<Bitmap?>(null)}
    var failed by remember(row){mutableStateOf(false)}
    LaunchedEffect(row){
        try{image=readProof(row)}
        catch(e:CancellationException){throw e}
        catch(e:Exception){failed=true}
    }
    val receipt=image
    if(receipt==null){
        if(failed)Text(t("Justificatif indisponible. Actualisez la liste.","Receipt unavailable. Refresh the list."))
        else LinearProgressIndicator()
        return
    }
    Image(receipt.asImageBitmap(),t("Justificatif soumis","Submitted receipt"),Modifier.fillMaxWidth())
    var note by remember(id){mutableStateOf("")}
    OutlinedTextField(note,{note=it.take(1000)},enabled=!busy,label={Text(t("Motif obligatoire pour un refus","Reason required for rejection"))})
    for((value,label) in listOf("APPROVE" to t("Valider le paiement","Approve payment"),"REJECT" to t("Refuser le paiement","Reject payment"))){
        val reason=note.trim()
        ConfirmAction(t,label,summary+"\n"+reason,busy||(value=="REJECT" && reason.length<4)){
            write{
                session.validateOperation(Desk.MANUAL,id)
                val payload=JSONObject().put("decision",value).put("reviewNote",reason)
                val response=session.call(Desk.MANUAL.api+"/"+id+"/review","POST",payload)
                check(!response.isNull("result"))
            }
        }
    }
}
