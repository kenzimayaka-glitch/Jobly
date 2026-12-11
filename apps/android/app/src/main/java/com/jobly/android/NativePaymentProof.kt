package com.jobly.android

import android.content.ContentResolver
import android.net.Uri
import android.util.Base64
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.SecureFlagPolicy
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.coroutines.launch
import kotlinx.coroutines.delay
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.util.UUID

internal data class NativeProofFile(val mime:String,val bytes:ByteArray)
internal object NativePaymentProofContract {
    const val MAX_BYTES=10*1024*1024
    const val CHUNK_BYTES=24*1024
    val mimeTypes=setOf("image/jpeg","image/png","image/webp","image/gif","application/pdf")
    private val transferId=Regex("^[a-f0-9-]{36}$")
    fun valid(action:String,value:String)=runCatching{
        require(value.length<=33000)
        val o=JSONObject(value)
        require(transferId.matches(o.get("id") as String))
        when(action){
            "paymentProofBegin"->{
                require(o.keys().asSequence().toSet()==setOf("id","mime","size","draft"))
                val size=o.get("size");require(size is Int&&size in 1..MAX_BYTES)
                o.get("mime") in mimeTypes&&NativeB6ResidualContract.payment(o.get("draft") as String)
            }
            "paymentProofChunk"->{
                require(o.keys().asSequence().toSet()==setOf("id","index","data"))
                val index=o.get("index");val data=o.get("data") as String
                index is Int&&index in 0..(MAX_BYTES-1)/CHUNK_BYTES&&data.length in 4..32768&&data.length%4==0&&data.matches(Regex("[A-Za-z0-9+/]+={0,2}"))
            }
            "paymentProofSubmit"->o.keys().asSequence().toSet()==setOf("id")
            else->false
        }
    }.getOrDefault(false)
    fun read(resolver:ContentResolver,uri:Uri):NativeProofFile{
        require(uri.scheme=="content")
        val mime=resolver.getType(uri);require(mime!=null&&mime in mimeTypes)
        val bytes=requireNotNull(resolver.openInputStream(uri)).use{input->
            val out=ByteArrayOutputStream();val buf=ByteArray(8192)
            while(true){val n=input.read(buf);if(n<0)break;if(n==0)continue;require(out.size()+n<=MAX_BYTES);out.write(buf,0,n)}
            out.toByteArray()
        }
        require(bytes.isNotEmpty())
        return NativeProofFile(mime,bytes)
    }
    suspend fun transmit(file:NativeProofFile,draft:String,onAction:(String,String)->Unit){
        require(file.bytes.size in 1..MAX_BYTES&&file.mime in mimeTypes&&NativeB6ResidualContract.payment(draft))
        val id=UUID.randomUUID().toString()
        onAction("paymentProofBegin",JSONObject().put("id",id).put("mime",file.mime).put("size",file.bytes.size).put("draft",draft).toString())
        var offset=0;var index=0
        while(offset<file.bytes.size){
            val end=minOf(offset+CHUNK_BYTES,file.bytes.size)
            val encoded=Base64.encodeToString(file.bytes,offset,end-offset,Base64.NO_WRAP)
            onAction("paymentProofChunk",JSONObject().put("id",id).put("index",index++).put("data",encoded).toString())
            offset=end;delay(5)
        }
        onAction("paymentProofSubmit",JSONObject().put("id",id).toString())
    }
}

@Composable internal fun NativePaymentProofInput(lang:String,draft:String,onAction:(String,String)->Unit,onBusy:(Boolean)->Unit){
    val en=lang=="en";fun l(fr:String,e:String)=if(en)e else fr
    val context=LocalContext.current;val scope=rememberCoroutineScope()
    var file by remember{mutableStateOf<NativeProofFile?>(null)}
    var reading by remember{mutableStateOf(false)}
    var sending by remember{mutableStateOf(false)}
    var confirm by remember(draft){mutableStateOf(false)}
    var notice by remember{mutableStateOf("")}
    val picker=rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()){uri->
        if(uri!=null&&!sending){reading=true;confirm=false;file?.bytes?.fill(0);file=null;scope.launch{
            val picked=withContext(Dispatchers.IO){runCatching{NativePaymentProofContract.read(context.contentResolver,uri)}.getOrNull()}
            file=picked;reading=false;notice=if(picked==null)l("Fichier refusé : image ou PDF, 10 Mo maximum.","File rejected: image or PDF, max 10 MB.") else ""
        }}
    }
    DisposableEffect(Unit){onDispose{file?.bytes?.fill(0);onBusy(false)}}
    LaunchedEffect(sending){onBusy(sending)}
    val selected=file
    Column(verticalArrangement=Arrangement.spacedBy(8.dp)){
        OutlinedButton(onClick={runCatching{picker.launch(NativePaymentProofContract.mimeTypes.toTypedArray())}.onFailure{notice=l("Sélecteur indisponible.","File picker unavailable.")}},enabled=!reading&&!sending,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("payment-proof-picker")){Text(l("Choisir le reçu","Choose receipt"))}
        if(reading)Text(l("Lecture du fichier…","Reading file…"))
        if(selected!=null)Text(l("Justificatif sélectionné","Receipt selected")+" · "+selected.bytes.size+" "+l("octets","bytes"))
        if(notice.isNotBlank())Text(notice)
        if(confirm&&!sending){
            Text(l("Transmettre ce justificatif à JOBLY Finance ? Aucun paiement ni publication ne sera déclenché.","Send this proof to JOBLY Finance? No payment or publication is triggered."))
            AlphaImmersiveButton(onClick={
                if(selected!=null){sending=true;scope.launch{
                    try{NativePaymentProofContract.transmit(selected,draft,onAction);notice=l("Transmission en cours. Attendez la confirmation de JOBLY.","Submitting. Await JOBLY confirmation.")}
                    finally{selected.bytes.fill(0);file=null}
                }}
            },enabled=selected!=null&&NativeB6ResidualContract.payment(draft),modifier=Modifier.fillMaxWidth().testTag("payment-proof-submit")){Text(l("Confirmer l’envoi","Confirm submission"))}
            TextButton(onClick={confirm=false}){Text(l("Annuler","Cancel"))}
        }else if(!sending)AlphaImmersiveButton(onClick={confirm=true},enabled=selected!=null&&!reading&&NativeB6ResidualContract.payment(draft),modifier=Modifier.fillMaxWidth()){Text(l("Vérifier et transmettre","Review and submit"))}
        if(sending){CircularProgressIndicator();Text(l("Vérification serveur en cours. Ne renvoyez pas le reçu.","Server verification in progress. Do not resend."))}
    }
}

@Composable internal fun NativeEventPaymentScreen(data:NativeB6Catalog,lang:String,onAction:(String,String)->Unit){
    val en=lang=="en";fun l(fr:String,e:String)=if(en)e else fr
    var busy by remember(data.route){mutableStateOf(false)}
    val back={onAction("paymentBack","")}
    Dialog(onDismissRequest={if(!busy)back()},properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn,usePlatformDefaultWidth=false,dismissOnClickOutside=false)){
        Surface(Modifier.fillMaxSize(),color=MaterialTheme.colorScheme.background){
            Column(Modifier.fillMaxSize().safeDrawingPadding().padding(horizontal=alphaContentGutter()),verticalArrangement=Arrangement.spacedBy(8.dp)){
                Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.SpaceBetween){
                    TextButton(onClick=back,enabled=!busy){Text(l("Retour aux événements","Back to events"))}
                    TextButton(onClick={onAction("catalogRefresh","")},enabled=!busy&&!data.loading){Text(l("Actualiser","Refresh"))}
                }
                Column(Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()).padding(bottom=16.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
                    AlphaImmersiveHeading(data.heading?:l("Confirmer votre paiement","Confirm your payment"),data.summary)
                    data.actionNotice?.let{Text(it,Modifier.semantics{liveRegion=LiveRegionMode.Polite})}
                    if(data.loading){repeat(3){AlphaSkeletonCard()}}
                    else if(data.loadFailure){Text(l("Impossible de vérifier ce paiement.","Unable to verify this payment."));if(data.providerWriteLocked)Text(l("Vérification requise avant un nouvel envoi.","Verification required before resubmission."))}
                    else{
                        data.rows.filter{it.category=="INFO"}.forEach{row->
                            AlphaImmersiveCard(Modifier.fillMaxWidth(),featured=row.id=="amount"){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
                                Text(row.title,style=MaterialTheme.typography.labelLarge)
                                Text(row.detail,style=if(row.id=="amount")MaterialTheme.typography.headlineMedium else MaterialTheme.typography.bodyLarge)
                            }}
                        }
                        if(data.providerWriteLocked)Text(l("Actions verrouillées. Vérifiez le statut auprès de JOBLY avant toute nouvelle soumission.","Actions locked. Verify the status with JOBLY before another submission."))
                        if(data.allowed&&!data.providerWriteLocked&&data.rows.any{it.category=="PAYMENT_DRAFT"})AlphaImmersiveCard(Modifier.fillMaxWidth()){
                            Column(Modifier.padding(16.dp)){NativeB6PaymentDraft(lang,onAction){busy=it}}
                        }
                        data.rows.singleOrNull{it.category=="PAYMENT_EVENT"}?.let{row->
                            AlphaImmersiveButton(onClick={onAction("paymentOpenEvent",row.detail)},enabled=!busy,modifier=Modifier.fillMaxWidth().testTag("payment-open-event")){Text(l("Voir l’événement","View event"))}
                        }
                    }
                }
            }
        }
    }
}
