package com.jobly.android
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import org.json.JSONObject

internal object NativeB6ResidualContract {
 fun payout(raw:String)=runCatching{require(raw.length<=180);val o=JSONObject(raw);require(o.keys().asSequence().toSet()==setOf("phone","provider"));val phone=o.get("phone") as String;val provider=o.get("provider") as String;provider in setOf("MTN_MOMO","ORANGE_MONEY")&&phone.length<=30&&Regex("^\\+?[0-9][0-9 -]{5,28}[0-9]$").matches(phone)&&phone.count{it in '0'..'9'} in 7..15}.getOrDefault(false)
 val methods=listOf("MTN_MOMO","ORANGE_MONEY","BANK_TRANSFER","OTHER")
 fun ba(raw:String)=runCatching{require(raw.length<=200);val o=JSONObject(raw);require(o.keys().asSequence().toSet()==setOf("programme","privacy","security","antiFraud"));o.keys().asSequence().all{o.get(it)==true}}.getOrDefault(false)
 fun payment(raw:String)=runCatching{
  require(raw.length<=1800);val o=JSONObject(raw);require(o.keys().asSequence().toSet()==setOf("method","reference","notes"))
  val method=o.get("method") as String;val reference=o.get("reference") as String;val notes=o.get("notes") as String
  method in methods&&reference.trim().length>=4&&reference.length<=120&&reference.none{it.isISOControl()}&&notes.length<=1000&&notes.none{it.isISOControl()&&it!='\n'&&it!='\t'}
 }.getOrDefault(false)
}
@Composable internal fun NativeB6BaDraft(lang:String,onAction:(String,String)->Unit){
 val en=lang=="en";fun l(fr:String,e:String)=if(en)e else fr
 val keys=listOf("programme","privacy","security","antiFraud")
 val labels=listOf(l("J’accepte les conditions du programme et les règles de rémunération.","I accept the program and remuneration terms."),l("J’accepte les règles de confidentialité et de protection des données.","I accept privacy and data protection rules."),l("Je m’engage à protéger mon accès et respecter les règles de sécurité.","I agree to protect my access and follow security rules."),l("Je m’engage à respecter les règles d’intégrité et de lutte contre la fraude.","I agree to integrity and anti-fraud rules."))
 val checks=remember{mutableStateListOf(false,false,false,false)}
 Column(verticalArrangement=Arrangement.spacedBy(8.dp)){
  Text(l("Préparation des consentements","Prepare consents"),style=MaterialTheme.typography.titleLarge)
  for(i in keys.indices)Row(verticalAlignment=Alignment.CenterVertically){Checkbox(checks[i],{checks[i]=it});Text(labels[i])}
  Button(enabled=checks.all{it},onClick={val o=JSONObject();keys.forEach{o.put(it,true)};onAction("baDraft",o.toString())},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(l("Continuer vers les pièces et la localisation","Continue to documents and location"))}
 }
}
@Composable internal fun NativeB6PaymentDraft(lang:String,onAction:(String,String)->Unit){
 val en=lang=="en";fun l(fr:String,e:String)=if(en)e else fr
 var method by remember{mutableStateOf("MTN_MOMO")};var reference by remember{mutableStateOf("")};var notes by remember{mutableStateOf("")}
 val names=listOf("MTN Mobile Money","Orange Money",l("Virement bancaire","Bank transfer"),l("Autre","Other"))
 Column(verticalArrangement=Arrangement.spacedBy(8.dp)){
  Text(l("Préparer le justificatif","Prepare payment proof"),style=MaterialTheme.typography.titleLarge)
  NativeB6ResidualContract.methods.forEachIndexed{i,m->Row(verticalAlignment=Alignment.CenterVertically){RadioButton(method==m,{method=m});Text(names[i])}}
  OutlinedTextField(reference,{reference=it.take(120)},label={Text(l("Référence de transaction","Transaction reference"))},modifier=Modifier.fillMaxWidth(),singleLine=true)
  OutlinedTextField(notes,{notes=it.take(1000)},label={Text(l("Note facultative","Optional note"))},modifier=Modifier.fillMaxWidth())
  val raw=JSONObject().put("method",method).put("reference",reference.trim()).put("notes",notes).toString()
  Button(enabled=NativeB6ResidualContract.payment(raw),onClick={onAction("paymentDraft",raw)},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(l("Continuer vers le reçu et la confirmation","Continue to receipt and confirmation"))}
 }
}

@Composable internal fun NativeB6PayoutForm(lang:String,onAction:(String,String)->Unit,details:NativePayoutDetails?=null){
 val en=lang=="en";fun l(fr:String,e:String)=if(en)e else fr
 var provider by remember(details){mutableStateOf(details?.provider.orEmpty())};var phone by remember(details){mutableStateOf(details?.phone.orEmpty())};var confirm by remember(details){mutableStateOf(false)}
 val raw=JSONObject().put("phone",phone.trim()).put("provider",provider).toString()
 Column(verticalArrangement=Arrangement.spacedBy(8.dp)){
  Text(l("Coordonnées de paiement","Payout details"),style=MaterialTheme.typography.titleLarge)
  listOf("MTN_MOMO","ORANGE_MONEY").forEach{p->Row(verticalAlignment=Alignment.CenterVertically){RadioButton(provider==p,{if(provider!=p){provider=p;phone="";confirm=false}});Text(if(p=="MTN_MOMO")"MTN MoMo" else "Orange Money")}}
  OutlinedTextField(phone,{phone=it.take(30);confirm=false},label={Text(l("Numéro de paiement","Payout phone"))},modifier=Modifier.fillMaxWidth(),singleLine=true)
  if(confirm){Text(l("Confirmez la modification des coordonnées. Aucun paiement ne sera exécuté.","Confirm the change of details. No payment will be executed."));Button(enabled=NativeB6ResidualContract.payout(raw),onClick={onAction("payoutSave",raw);phone="";confirm=false},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(l("Confirmer","Confirm"))};TextButton(onClick={confirm=false}){Text(l("Annuler","Cancel"))}}
  else OutlinedButton(enabled=NativeB6ResidualContract.payout(raw),onClick={confirm=true},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(l("Enregistrer","Save"))}
 }
}
