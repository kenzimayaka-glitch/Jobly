package com.jobly.android
import android.util.Base64
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.*
import org.json.JSONObject
import java.util.UUID

internal object NativeCvImportContract {
    const val MAX=3*1024*1024
    fun valid(action:String,raw:String):Boolean=runCatching{
        require(raw.length<=33000);val o=JSONObject(raw)
        require(Regex("[a-f0-9-]{36}").matches(o.get("id") as String))
        when(action){
            "cvImportBegin"->o.keys().asSequence().toSet()==setOf("id","mime","size")&&o.get("mime")=="application/pdf"&&o.get("size").let{it is Int&&it in 1..MAX}
            "cvImportChunk"->NativePaymentProofContract.valid("paymentProofChunk",raw)
            "cvImportSubmit"->NativePaymentProofContract.valid("paymentProofSubmit",raw)
            else->false
        }
    }.getOrDefault(false)
    suspend fun send(file:NativeProofFile,onAction:(String,String)->Unit){
        val id=UUID.randomUUID().toString()
        val start=JSONObject().put("id",id).put("mime",file.mime).put("size",file.bytes.size).toString()
        require(valid("cvImportBegin",start));onAction("cvImportBegin",start)
        var offset=0;var index=0
        while(offset<file.bytes.size){val end=minOf(offset+NativePaymentProofContract.CHUNK_BYTES,file.bytes.size);onAction("cvImportChunk",JSONObject().put("id",id).put("index",index++).put("data",Base64.encodeToString(file.bytes,offset,end-offset,Base64.NO_WRAP)).toString());offset=end;delay(5)}
        onAction("cvImportSubmit",JSONObject().put("id",id).toString())
    }
}
@Composable internal fun NativeCvImportCard(lang:String,onAction:(String,String)->Unit){
    val en=lang=="en";fun l(fr:String,e:String)=if(en)e else fr
    val context=LocalContext.current;val scope=rememberCoroutineScope()
    var file by remember{mutableStateOf<NativeProofFile?>(null)}
    var reading by remember{mutableStateOf(false)};var confirm by remember{mutableStateOf(false)};var sent by remember{mutableStateOf(false)};var notice by remember{mutableStateOf("")}
    val picker=rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()){uri->
        if(uri!=null&&!reading&&!sent){file?.bytes?.fill(0);file=null;reading=true;confirm=false;scope.launch{
            var selected:NativeProofFile?=null
            try{withContext(Dispatchers.IO){selected=NativePaymentProofContract.read(context.contentResolver,uri)};require(selected?.let{it.mime=="application/pdf"&&it.bytes.size in 1..NativeCvImportContract.MAX}==true);file=selected;selected=null;notice=""}
            catch(e:CancellationException){throw e}
            catch(_:Exception){notice=l("PDF refusé : 3 Mo maximum, selon les droits de votre compte.","PDF refused: max 3 MB, subject to account entitlements.")}
            finally{selected?.bytes?.fill(0);reading=false}
        }}
    }
    DisposableEffect(Unit){onDispose{file?.bytes?.fill(0)}}
    AlphaImmersiveCard(Modifier.fillMaxWidth()){
        Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Text(l("Importer mon CV PDF","Import my PDF CV"),style=MaterialTheme.typography.titleLarge)
            Text(l("Limites du compte : Free 1 Mo, autres formules 3 Mo. JOBLY vérifiera vos droits.","Account limits: Free 1 MB, other plans 3 MB. JOBLY verifies your entitlement."))
            OutlinedButton(onClick={runCatching{picker.launch(arrayOf("application/pdf"))}.onFailure{notice=l("Sélecteur indisponible.","File picker unavailable.")}},enabled=!reading&&!sent,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(if(file==null)l("Choisir un PDF","Choose a PDF")else l("PDF sélectionné — remplacer","PDF selected — replace"))}
            if(reading)CircularProgressIndicator()
            if(notice.isNotBlank())Text(notice)
            if(sent)Text(l("Extraction demandée. Vérifiez ensuite les champs proposés.","Extraction requested. Review the resulting fields."))
            else if(confirm){
                Text(l("Envoyer ce PDF pour extraction ? J’IA peut utiliser les crédits disponibles selon votre formule. Les données extraites ne seront pas enregistrées automatiquement.","Send this PDF for extraction? J’IA may use available credits depending on your plan. Extracted data is not automatically saved."))
                AlphaImmersiveButton(onClick={val selected=file;if(!sent&&selected!=null){sent=true;scope.launch{try{NativeCvImportContract.send(selected,onAction)}catch(e:CancellationException){throw e}catch(_:Exception){notice=l("Envoi interrompu. Vérifiez avant de réessayer.","Transfer interrupted. Check before retrying.")}finally{selected.bytes.fill(0);file=null}}}},enabled=file!=null&&!reading,modifier=Modifier.fillMaxWidth()){Text(l("Confirmer l’import","Confirm import"))}
                TextButton(onClick={confirm=false}){Text(l("Annuler","Cancel"))}
            }else AlphaImmersiveButton(onClick={confirm=true},enabled=file!=null&&!reading,modifier=Modifier.fillMaxWidth()){Text(l("Vérifier et importer","Review and import"))}
        }
    }
}
