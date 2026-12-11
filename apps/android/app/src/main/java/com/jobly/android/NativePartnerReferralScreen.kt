package com.jobly.android

import android.net.Uri
import androidx.compose.foundation.layout.*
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
internal fun NativePartnerReferralScreen(data:NativePartnerReferral?,lang:String,onCopy:(String)->Unit,onWeb:()->Unit,onShare:((String)->Unit)?=null){
    val en=lang=="en"
    Column(Modifier.fillMaxWidth().padding(20.dp),verticalArrangement=Arrangement.spacedBy(16.dp)){
        Text(if(en)"My referral link" else "Mon lien de parrainage",Modifier.semantics{heading()},style=MaterialTheme.typography.headlineMedium)
        if(data==null){
            Text(if(en)"Referral link unavailable." else "Lien de parrainage indisponible.")
        }else{
            Text(data.link,style=MaterialTheme.typography.bodyMedium)
            Button(onClick={onCopy(data.link)},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){
                Text(if(en)"Copy my link" else "Copier mon lien")
            }
            if(onShare!=null)OutlinedButton(onClick={onShare(data.link)},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(if(en)"Share my link" else "Partager mon lien")}
            Text(if(en)"Commissions depend on eligible paid subscriptions." else "Les commissions dépendent des abonnements payants éligibles.")
        }
        OutlinedButton(onClick=onWeb,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){
            Text(if(en)"Full workspace" else "Espace complet")
        }
    }
}
