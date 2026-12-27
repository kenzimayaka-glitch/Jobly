package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import kotlinx.coroutines.CancellationException
import org.json.JSONObject

@Composable internal fun RoleIndicators(session:JoblySession,t:DeskLanguage,open:(Desk)->Unit){
    val target=when(session.role){"partner"->Desk.PAY;"recruiter"->Desk.INBOX;else->return}
    var revision by remember(session){mutableIntStateOf(0)}
    var data by remember(session){mutableStateOf<JSONObject?>(null)}
    var error by remember(session){mutableStateOf("")}
    TextButton(onClick={revision++}){Text(if(revision==0)t("Afficher mes indicateurs","Show my metrics") else t("Actualiser mes indicateurs","Refresh my metrics"))}
    if(revision==0)return
    LaunchedEffect(revision,session){
        data=null
        error=""
        try{data=session.readDesk(target)}
        catch(e:CancellationException){throw e}
        catch(e:Exception){error=t.error(e)}
    }
    val current=data
    if(error.isNotEmpty())JoblyReadError(error)
    else if(current==null)JoblyPendingRead(t)
    else{
        if(target==Desk.PAY){
            val totals=current.optJSONObject("totals")
            for((key,title) in mapOf("pending" to t("En attente","Pending"),"payable" to t("À payer","Payable"),"paid" to t("Déjà payé","Paid")))
                Text(title+" · "+totals?.field(key).orEmpty().ifBlank{"—"})
        }else if(current.optJSONArray("applications")!=null){
            val apps=current.rows("applications")
            Text(t("Candidatures chargées","Applications loaded")+" · "+apps.size)
            Text(t("Entretiens","Interviews")+" · "+apps.count{it.field("status")=="INTERVIEW"})
            Text(t("Propositions","Offers")+" · "+apps.count{it.field("status")=="OFFER"})
        }else Text(t("Indicateurs indisponibles","Metrics unavailable"))
        OutlinedButton(onClick={open(target)}){Text(t.name(target))}
    }
}

@Composable internal fun PlanDetails(data:JSONObject,t:DeskLanguage,open:(Desk)->Unit){
    val rights=data.optJSONObject("entitlements")?:return
    if(rights.optBoolean("testUnlimited"))Text(t("Compte de test sans plafond","Unlimited test account"))
    val labels=mapOf("applicationsPerWeek" to t("Candidatures par semaine","Applications per week"),
        "bulkApplicationLimit" to t("Candidatures par lot","Applications per batch"),
        "aiCredits" to t("Crédits J’IA","AI credits"),"storageMb" to t("Stockage en Mo","Storage in MB"),
        "cvVersions" to t("Versions de CV","CV versions"),"savedJobs" to t("Offres enregistrées","Saved jobs"),
        "alerts" to t("Alertes","Alerts"))
    labels.forEach{(key,label)->if(!rights.isNull(key))Text(label+" · "+rights.field(key))}
    val usage=data.optJSONObject("usage")?.field("applicationsThisWeek").orEmpty()
    if(usage.isNotEmpty())Text(t("Candidatures cette semaine","Applications this week")+" · "+usage)
    OutlinedButton(onClick={open(Desk.SUPPORT)}){Text(t("Contacter le support pour le renouvellement","Contact support about renewal"))}
}

@Composable internal fun AgreementConsent(session:JoblySession,t:DeskLanguage,data:JSONObject,busy:Boolean,write:(suspend ()->Unit)->Unit){
    val version=data.field("termsVersion")
    val previous=data.optJSONObject("agreement")
    if(version.isBlank()||data.field("terms").isBlank()||session.role!="recruiter")return
    if(previous?.field("termsVersion")==version && previous.optBoolean("accepted"))return
    var company by remember(data){mutableStateOf("")}
    var months by remember(data){mutableIntStateOf(0)}
    var authorized by remember(data){mutableStateOf(false)}
    var consent by remember(data){mutableStateOf(false)}
    OutlinedTextField(company,{company=it.take(160);authorized=false;consent=false},Modifier.fillMaxWidth(),enabled=!busy,singleLine=true,label={Text(t("Entreprise représentée","Represented company"))})
    Text(t("Durée de remboursement en mois","Repayment period in months"))
    Row{for(m in 1..3)FilterChip(selected=months==m,onClick={months=m;consent=false},enabled=!busy,label={Text(m.toString())})}
    Row{Checkbox(authorized,{authorized=it},enabled=!busy);Text(t("Je suis habilité à représenter cette entreprise.","I am authorised to represent this company."))}
    Row{Checkbox(consent,{consent=it},enabled=!busy);Text(t("J’accepte les conditions et la garantie de remboursement.","I accept the terms and repayment guarantee."))}
    val name=company.trim()
    ConfirmAction(t,t("Accepter la convention","Accept agreement"),name+" · "+version+" · "+months+t(" mois"," months"),busy||!authorized||!consent||months==0||name.isEmpty()){
        val duration=months
        write{
            val payload=JSONObject().put("companyName",name).put("termsVersion",version).put("acceptTerms",true)
                .put("authorizedRepresentative",true).put("payrollDeductionMonths",duration)
            val record=session.call(Desk.AGREEMENT.api,"POST",payload).getJSONObject("agreement")
            check(record.getBoolean("accepted") && record.field("termsVersion")==version && record.field("companyName")==name && record.getInt("payrollDeductionMonths")==duration)
        }
    }
}
