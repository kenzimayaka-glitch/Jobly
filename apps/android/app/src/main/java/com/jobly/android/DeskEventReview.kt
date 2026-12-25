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
    require(path.startsWith(prefix) && path.removePrefix(prefix).matches(Regex("(?i)[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}[.](jpg|jpeg|png|webp|gif|pdf)")))
    require(link.scheme=="https" && link.rawAuthority==host && link.rawFragment==null)
    require(link.rawPath=="/storage/v1/object/sign/jobly-payment-proofs/"+path)
    require(link.rawQuery?.matches(Regex("token=[A-Za-z0-9_.-]{1,4096}"))==true)
    return link
}

private suspend fun readProof(row:JSONObject):ByteArray=withContext(Dispatchers.IO){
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
        require(c.responseCode==200)
        val declared=c.contentLengthLong
        require(declared == -1L || declared in 1L..limit.toLong())
        var size=0
        c.inputStream.use{input->
            while(true){
                val count=input.read(buffer,size,buffer.size-size)
                if(count<0)break
                require(count>0 && count<=limit-size)
                size+=count
            }
        }
        require(size>0 && (declared == -1L || size.toLong()==declared))
        buffer.copyOf(size)
    }finally{buffer.fill(0);c.disconnect()}
}

private suspend fun proofImage(buffer:ByteArray):ReceiptPage=withContext(Dispatchers.IO){
        val size=buffer.size
        val opts=BitmapFactory.Options().apply{inJustDecodeBounds=true}
        BitmapFactory.decodeByteArray(buffer,0,size,opts)
        require(opts.outMimeType in setOf("image/jpeg","image/png","image/webp","image/gif"))
        require(opts.outWidth in 1..12000 && opts.outHeight in 1..12000)
        opts.inJustDecodeBounds=false
        opts.inSampleSize=1
        while(maxOf(opts.outWidth,opts.outHeight)/opts.inSampleSize>2048)opts.inSampleSize*=2
        ReceiptPage(requireNotNull(BitmapFactory.decodeByteArray(buffer,0,size,opts)),1)
}

@Composable internal fun EventReview(session:JoblySession,t:DeskLanguage,row:JSONObject,busy:Boolean,write:(suspend ()->Unit)->Unit){
    if(session.role!="admin" || row.field("status")!="SUBMITTED")return
    val id=row.field("id")
    val payment=row.optJSONObject("payment")?:return
    val event=row.optJSONObject("event")?:return
    if(id.isBlank() || payment.field("id")!=row.field("paymentId") || event.field("id")!=row.field("eventId"))return
    val summary=event.field("title")+" · "+payment.field("amount")+" "+payment.field("currency")
    Text(summary,style=MaterialTheme.typography.titleMedium)
    val pdf=row.field("proofPath").endsWith(".pdf",true)
    val context=androidx.compose.ui.platform.LocalContext.current
    var note by remember(row){mutableStateOf("")}
    var page by remember(row){mutableIntStateOf(0)}
    var attempt by remember(row){mutableIntStateOf(0)}
    var data by remember(row){mutableStateOf<ByteArray?>(null)}
    var seen by remember(row){mutableStateOf(emptySet<Int>())}
    var image by remember(row,page,attempt){mutableStateOf<ReceiptPage?>(null)}
    var failed by remember(row,page,attempt){mutableStateOf(false)}
    DisposableEffect(row){onDispose{data?.fill(0)}}
    LaunchedEffect(row,page,attempt){
        try{
            val source=data?:readProof(row).also{data=it}
            image=if(pdf)renderReceipt(context,source,page) else proofImage(source)
            seen=seen+page
        }catch(e:TimeoutCancellationException){failed=true}
        catch(e:CancellationException){throw e}
        catch(e:Exception){failed=true}
    }
    val receipt=image
    if(receipt==null){
        if(failed){
            Text(t("Justificatif indisponible. Actualisez la liste si le lien a expiré.","Receipt unavailable. Refresh the list if the link expired."))
            TextButton(onClick={attempt++}){Text(t("Réessayer","Retry"))}
        }else LinearProgressIndicator()
        return
    }
    if(pdf)Text("PDF · "+(page+1)+" / "+receipt.pages)
    Image(receipt.bitmap.asImageBitmap(),t("Justificatif soumis","Submitted receipt")+" "+(page+1),Modifier.fillMaxWidth())
    if(receipt.pages>1){
        androidx.compose.foundation.layout.Row{
            TextButton(enabled=!busy && page>0,onClick={page--}){Text(t("Précédent","Previous"))}
            TextButton(enabled=!busy && page+1<receipt.pages,onClick={page++}){Text(t("Suivant","Next"))}
        }
        if(seen.size!=receipt.pages){
            Text(t("Parcourez toutes les pages avant la décision.","Review all pages before deciding."))
            return
        }
    }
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
