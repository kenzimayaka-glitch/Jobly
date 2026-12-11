package com.jobly.android

import android.net.Uri
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import org.json.JSONObject

internal data class NativePartnerReferral(val code:String,val link:String)

internal object NativePartnerReferralContract {
    fun parse(payload:JSONObject,route:String):NativePartnerReferral?=runCatching {
        require(route=="/partner/referral" && payload.getString("route")==route)
        require(payload.keys().asSequence().toSet()==setOf("route","code","link"))
        val code=payload.get("code") as String
        val link=payload.get("link") as String
        require(Regex("^[A-Za-z0-9_-]{1,128}$").matches(code) && link.length<=512)
        val uri=Uri.parse(link)
        require(uri.scheme=="https" && !uri.host.isNullOrBlank() && uri.userInfo==null && uri.fragment==null)
        require(uri.encodedPath=="/join" && uri.encodedQuery=="ref="+code)
        NativePartnerReferral(code,link)
    }.getOrNull()
}

// A render-only component; the session-bound bridge must supply a fresh projection.
// No clipboard access, navigation, or mutation occurs automatically.
@Composable
internal fun NativePartnerReferralScreen(data:NativePartnerReferral?,lang:String,onCopy:(String)->Unit,onWeb:()->Unit,onShare:((String)->Unit)?=null,kyc:String?=null,onBack:(()->Unit)?=null,onRefresh:(()->Unit)?=null,onNavigate:((String)->Unit)?=null){
    val en=lang=="en"
    Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(20.dp),verticalArrangement=Arrangement.spacedBy(16.dp)){
        Text(if(en)"My referral link" else "Mon lien de parrainage",Modifier.semantics{heading()},style=MaterialTheme.typography.headlineMedium)
        if(data==null){
            Text(if(en)"Referral link unavailable." else "Lien de parrainage indisponible.")
        }else{
            Text(if(en)"Referral code" else "Code de parrainage",style=MaterialTheme.typography.labelLarge)
            Text(data.code,style=MaterialTheme.typography.titleLarge)
            Text(data.link,style=MaterialTheme.typography.bodyMedium)
            Text(if(en)"KYC status" else "Statut KYC",style=MaterialTheme.typography.labelLarge)
            Text(when(kyc){"VERIFIED"->if(en)"Verified" else "Vérifié";"SUBMITTED"->if(en)"Submitted, human review pending" else "Dossier transmis, vérification humaine en attente";"PENDING"->if(en)"Pending" else "En attente";"REJECTED"->if(en)"Rejected" else "Refusé";else->if(en)"Unavailable" else "Indisponible"})
            Button(onClick={onCopy(data.link)},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){
                Text(if(en)"Copy my link" else "Copier mon lien")
            }
            if(onShare!=null)OutlinedButton(onClick={onShare(data.link)},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(if(en)"Share my link" else "Partager mon lien")}
            Text(if(en)"Commissions depend on eligible paid subscriptions." else "Les commissions dépendent des abonnements payants éligibles.")
        }
        Card(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Text(if(en)"Email referrals" else "Recommandations par e-mail",style=MaterialTheme.typography.titleMedium)
            Text(if(en)"Detection is not currently available. No commission is credited without a confirmed eligible subscription." else "La détection est actuellement indisponible. Aucune commission n’est créditée sans inscription éligible confirmée.")
            OutlinedButton(onClick={},enabled=false,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(if(en)"Scanner unavailable" else "Scanner indisponible")}
        }}
        if(onNavigate!=null){
            listOf("/partner/profile" to (if(en)"Profile" else "Profil"),"/partner/payment" to (if(en)"Payments" else "Paiements"),"/partner/settings" to (if(en)"Settings" else "Paramètres")).forEach{(route,label)->OutlinedButton(onClick={onNavigate(route)},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label)}}
        }
        if(onRefresh!=null)OutlinedButton(onClick=onRefresh,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(if(en)"Refresh" else "Actualiser")}
        if(onBack!=null)OutlinedButton(onClick=onBack,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(if(en)"Back to partner workspace" else "Retour à l’espace partenaire")}
        OutlinedButton(onClick=onWeb,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){
            Text(if(en)"Full workspace" else "Espace complet")
        }
    }
}
