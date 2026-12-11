package com.jobly.android
import android.util.Base64
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.*
import org.json.JSONObject
import java.util.UUID

internal object NativeProviderRegistrationContract{
    const val ROUTE="/bons-plans/mobility/partner/dashboard"
    const val TERMS="JOBLY-MOBILITY-PROVIDER-2026-11-05-v1"
    val types=setOf("image/jpeg","image/png","application/pdf")
    val fields=mapOf("legalName" to 180,"displayName" to 180,"registrationNumber" to 100,"countryCode" to 2,"city" to 120,"contactEmail" to 254,"contactPhone" to 30)
    fun draft(raw:String):Boolean=runCatching{
        require(raw.length<=2000);val o=JSONObject(raw)
        require(o.keys().asSequence().toSet()==fields.keys+setOf("providerType","acceptTerms","termsVersion"))
        require(o.get("providerType") in NativeB6ProviderContract.roles&&o.get("acceptTerms")==true&&o.get("termsVersion")==TERMS)
        fields.forEach{(k,max)->val v=o.get(k) as String;require(v.length<=max&&v.none{it.isISOControl()});if(k in setOf("legalName","city"))require(v.isNotBlank());if(k=="countryCode")require(Regex("[A-Z]{2}").matches(v))}
        true
    }.getOrDefault(false)
    fun valid(action:String,raw:String):Boolean=runCatching{
        require(raw.length<=33000);val o=JSONObject(raw)
        require(Regex("[a-f0-9-]{36}").matches(o.get("id") as String))
        when(action){
            "providerKycBegin"->o.keys().asSequence().toSet()==setOf("id","mime","size","draft")&&o.get("mime") in types&&o.get("size").let{it is Int&&it in 1..NativePaymentProofContract.MAX_BYTES}&&draft(o.get("draft") as String)
            "providerKycChunk"->NativePaymentProofContract.valid("paymentProofChunk",raw)
            "providerKycSubmit"->NativePaymentProofContract.valid("paymentProofSubmit",raw)
            else->false
        }
    }.getOrDefault(false)
    suspend fun transmit(file:NativeProofFile,draft:String,onAction:(String,String)->Unit){
        val id=UUID.randomUUID().toString()
        val begin=JSONObject().put("id",id).put("mime",file.mime).put("size",file.bytes.size).put("draft",draft).toString()
        require(valid("providerKycBegin",begin));onAction("providerKycBegin",begin)
        var offset=0;var index=0
        while(offset<file.bytes.size){
            val end=minOf(offset+NativePaymentProofContract.CHUNK_BYTES,file.bytes.size)
            onAction("providerKycChunk",JSONObject().put("id",id).put("index",index++).put("data",Base64.encodeToString(file.bytes,offset,end-offset,Base64.NO_WRAP)).toString());offset=end;delay(5)
        }
        onAction("providerKycSubmit",JSONObject().put("id",id).toString())
    }
}
@Composable internal fun NativeProviderRegistrationForm(data:NativeB6Catalog,lang:String,onAction:(String,String)->Unit){
    if(data.route!=NativeProviderRegistrationContract.ROUTE||data.providerRole!=null||!data.allowed||data.providerWriteLocked||data.rows.none{it.category=="PROVIDER_REGISTER"})return
    val en=lang=="en";fun l(fr:String,e:String)=if(en)e else fr
    val context=LocalContext.current;val scope=rememberCoroutineScope()
    var role by remember{mutableStateOf("HOUSING")}
    val values=remember{mutableStateMapOf<String,String>().apply{NativeProviderRegistrationContract.fields.keys.forEach{put(it,if(it=="countryCode")"CM" else "")}}}
    var accepted by remember{mutableStateOf(false)};var confirm by remember{mutableStateOf(false)};var sent by remember{mutableStateOf(false)};var reading by remember{mutableStateOf(false)}
    var file by remember{mutableStateOf<NativeProofFile?>(null)};var notice by remember{mutableStateOf("")}
    val picker=rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()){uri->
        if(uri!=null&&!sent&&!reading){file?.bytes?.fill(0);file=null;reading=true;confirm=false;scope.launch{
            var selected:NativeProofFile?=null
            try{withContext(Dispatchers.IO){selected=NativePaymentProofContract.read(context.contentResolver,uri)};require(selected?.mime in NativeProviderRegistrationContract.types);file=selected;selected=null;notice=""}
            catch(e:CancellationException){throw e}
            catch(_:Exception){notice=l("Fichier refusé : PDF, JPEG ou PNG, 10 Mo maximum.","File rejected: PDF, JPEG or PNG, max 10 MB.")}
            finally{selected?.bytes?.fill(0);reading=false}
        }}
    }
    DisposableEffect(Unit){onDispose{file?.bytes?.fill(0)}}
    val raw=JSONObject().apply{values.forEach{(k,v)->put(k,if(k=="countryCode")v.uppercase(java.util.Locale.ROOT)else v.trim())};put("providerType",role);put("acceptTerms",accepted);put("termsVersion",NativeProviderRegistrationContract.TERMS)}.toString()
    val ready=file!=null&&!reading&&!sent&&NativeProviderRegistrationContract.draft(raw);val edit=!confirm&&!sent
    val labels=mapOf("legalName" to l("Raison sociale","Legal name"),"displayName" to l("Nom commercial","Trading name"),"registrationNumber" to l("Identifiant légal / RCCM","Registration number"),"countryCode" to l("Code pays","Country code"),"city" to l("Ville","City"),"contactEmail" to l("Email professionnel","Business email"),"contactPhone" to l("Téléphone professionnel","Business phone"))
    AlphaImmersiveCard(Modifier.fillMaxWidth()){
        Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Text(l("Devenir prestataire Mobility","Become a Mobility provider"),style=MaterialTheme.typography.titleLarge)
            listOf("FINANCE","HOUSING","TRANSPORT").forEach{r->FilterChip(selected=role==r,onClick={role=r},enabled=edit,label={Text(when(r){"FINANCE"->l("Financement","Funding");"HOUSING"->l("Hébergement","Housing");else->"Transport"})})}
            NativeProviderRegistrationContract.fields.forEach{(k,max)->OutlinedTextField(values[k].orEmpty(),{values[k]=it.take(max)},enabled=edit,label={Text(labels.getValue(k))},modifier=Modifier.fillMaxWidth())}
            OutlinedButton(onClick={runCatching{picker.launch(NativeProviderRegistrationContract.types.toTypedArray())}.onFailure{notice=l("Sélecteur indisponible.","File picker unavailable.")}},enabled=edit&&!reading,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(if(file==null)l("Choisir le justificatif KYC","Choose KYC document")else l("Justificatif sélectionné — remplacer","Document selected — replace"))}
            if(reading)CircularProgressIndicator()
            Text(l("Je certifie l'exactitude des informations et documents transmis, j'accepte les contrôles KYC de Jobly, les règles de confidentialité et les conditions de service Mobility. Je reconnais qu'aucun accès aux dossiers bénéficiaires ou aux financements ne sera accordé avant vérification et activation.","I certify the accuracy of my information and documents, accept JOBLY KYC checks, privacy rules and Mobility service terms. No access to beneficiary cases or funding is granted before verification and activation."))
            Row(verticalAlignment=Alignment.CenterVertically){Checkbox(accepted,{accepted=it},enabled=edit);Text(l("J’accepte la convention","I accept the agreement")+" ("+NativeProviderRegistrationContract.TERMS+")")}
            if(notice.isNotBlank())Text(notice)
            if(sent){CircularProgressIndicator();Text(l("Vérification serveur en cours. Ne renvoyez pas le dossier.","Server verification in progress. Do not resend."))}
            else if(confirm){
                Text(l("Transmettre le dossier pour examen ? Aucun accès opérationnel n’est accordé automatiquement.","Submit for review? No operational access is granted automatically."))
                AlphaImmersiveButton(onClick={val selected=file;if(!sent&&ready&&selected!=null){sent=true;scope.launch{try{NativeProviderRegistrationContract.transmit(selected,raw,onAction)}catch(e:CancellationException){throw e}catch(_:Exception){notice=l("Envoi interrompu. Actualisez avant toute nouvelle tentative.","Submission interrupted. Refresh before retrying.")}finally{selected.bytes.fill(0);file=null}}}},enabled=ready,modifier=Modifier.fillMaxWidth()){Text(l("Confirmer la transmission","Confirm submission"))}
                TextButton(onClick={confirm=false}){Text(l("Modifier","Edit"))}
            }else AlphaImmersiveButton(onClick={confirm=true},enabled=ready,modifier=Modifier.fillMaxWidth()){Text(l("Vérifier mon dossier","Review application"))}
        }
    }
}
