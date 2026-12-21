package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.SecureFlagPolicy
import org.json.JSONObject

internal data class NativeJourneyEvidence(val id:String,val title:String,val description:String?,val verified:Boolean?,val metric:String?,val value:Double?,val unit:String?)
internal data class NativeJourneyScenario(val id:String,val title:String,val targetRole:String?)
internal data class NativeJourneyDetails(val evidence:List<NativeJourneyEvidence>,val scenarios:List<NativeJourneyScenario>,val missing:List<String>)
internal object NativeJourneyDetailsContract{
    fun parse(o:JSONObject):NativeJourneyDetails{
        fun rows(key:String):List<JSONObject>{if(!o.has(key))return emptyList();val a=o.getJSONArray(key);require(a.length()<=50);return (0 until a.length()).map{a.getJSONObject(it)}}
        fun text(row:JSONObject,key:String,max:Int):String?{val v=row.opt(key);if(v==null||v==JSONObject.NULL)return null;require(v is String&&v.length<=max&&v.none{it.isISOControl()});return v}
        fun id(row:JSONObject)=requireNotNull(text(row,"id",160)).also{require(it.matches(Regex("[A-Za-z0-9_-]{1,160}")))}
        fun title(row:JSONObject)=requireNotNull(text(row,"title",240)).also{require(it.isNotBlank())}
        val evidence=rows("evidenceRows").map{r->
            require(r.keys().asSequence().all{it in setOf("id","title","description","verified","metric","value","unit")})
            val v=r.opt("verified");require(v==null||v==JSONObject.NULL||v is Boolean)
            val raw=r.opt("value");val value=if(raw==null||raw==JSONObject.NULL)null else {require(raw is Number&&raw.toDouble().isFinite()&&kotlin.math.abs(raw.toDouble())<=1e12);raw.toDouble()}
            NativeJourneyEvidence(id(r),title(r),text(r,"description",2000),v as? Boolean,text(r,"metric",200),value,text(r,"unit",30))
        }
        val scenarios=rows("scenarioRows").map{r->require(r.keys().asSequence().all{it in setOf("id","title","targetRole")});NativeJourneyScenario(id(r),title(r),text(r,"targetRole",240))}
        require(evidence.map{it.id}.distinct().size==evidence.size&&scenarios.map{it.id}.distinct().size==scenarios.size)
        val missing=if(o.has("missingData")){val a=o.getJSONArray("missingData");require(a.length()<=50);(0 until a.length()).map{i->(a.get(i) as String).also{require(it.isNotBlank()&&it.length<=400&&it.none{ch->ch.isISOControl()})}}}else emptyList()
        return NativeJourneyDetails(evidence,scenarios,missing)
    }
}
@Composable internal fun NativeJourneyEvidenceCard(row:NativeJourneyEvidence,lang:String){
    val en=lang=="en"
    AlphaImmersiveCard(Modifier.fillMaxWidth().testTag("native-journey-recorded-evidence-"+row.id)){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
        Text(row.title,style=MaterialTheme.typography.titleMedium)
        Text(when(row.verified){true->if(en)"Verified" else "Vérifiée";false->if(en)"Not verified" else "Non vérifiée";null->if(en)"Verification unknown" else "Vérification inconnue"},style=MaterialTheme.typography.labelLarge)
        row.description?.let{Text(it)}
        row.metric?.let{Text(it+" : "+(row.value?.let{v->java.text.NumberFormat.getNumberInstance(if(en)java.util.Locale.UK else java.util.Locale.FRANCE).format(v)}?:"—")+" "+row.unit.orEmpty())}
    }}
}
@Composable internal fun NativeJourneyRecoveryScreen(data:NativeCareerJourneyData,lang:String,onAction:(String)->Unit){
    if(data.screenState!="recovery"){NativeCareerStatusScreen("Career Journey 360°",data.screenState,lang,onAction);return}
    val en=lang=="en";fun l(fr:String,e:String)=if(en)e else fr
    var confirmed by remember{mutableStateOf(false)}
    Dialog(onDismissRequest={onAction("web")},properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn,usePlatformDefaultWidth=false,dismissOnClickOutside=false)){
        Surface(Modifier.fillMaxSize()){Column(Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(20.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
            AlphaImmersiveHeading(l("Vérifier votre dernière action","Verify your last action"))
            Text(when(data.recoveryState){
                "pending"->l("La confirmation est en attente. Actualisez les données avant toute nouvelle action.","Confirmation is pending. Refresh the data before taking another action.")
                "rejected"->l("Cette action a été refusée. Vérifiez les données avant de réessayer.","This action was rejected. Check the data before retrying.")
                else->l("Le résultat n’est pas confirmé. Vérifiez les données avant de réessayer.","The result is unconfirmed. Check the data before retrying.")
            })
            Text(l("Aucune opération n’est renvoyée automatiquement.","No operation is automatically retried."))
            OutlinedButton(onClick={onAction("refresh")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(l("Actualiser les données","Refresh data"))}
            if(NativeCareerJourneyContract.permitsAction(data,"journeyRecoveryRetry"))OutlinedButton(onClick={onAction("journeyRecoveryRetry")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(l("Renvoyer la même déclaration","Retry the same declaration"))}
            if(NativeCareerJourneyContract.canDismissRecovery(data)){
                Row{Checkbox(confirmed,{confirmed=it});Text(l("J’ai vérifié le résultat.","I have verified the result."))}
                Button(enabled=confirmed,onClick={onAction("journeyRecoveryDismiss")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(l("Fermer après vérification","Close after verification"))}
            }
            TextButton(onClick={onAction("web")}){Text(l("Retour","Back"))}
        }}
    }
}
