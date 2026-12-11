package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.SecureFlagPolicy
import org.json.JSONObject

internal data class NativeCareerRow(val title:String,val detail:String?,val score:Double?,val done:Boolean?)
internal data class NativeCareerProjection(val kind:String,val readiness:Double?,val currentLevel:Int?,val targetLevel:Int?,val gapCount:Int?,val nextAction:String?,val rows:List<NativeCareerRow>,val truncated:Boolean)
internal object NativeCareerProjectionContract {
    val routes=mapOf("/career-gps" to "gps","/career-gap" to "gap","/readiness" to "readiness")
    val destinations=mapOf("careerOs" to "/career-os","careerJourney" to "/career-journey","careerGps" to "/career-gps","careerGap" to "/career-gap","careerReadiness" to "/readiness","careerRadar" to "/opportunity-radar")
    fun parse(o:JSONObject,route:String):NativeCareerProjection?=runCatching{
        require(o.keys().asSequence().all{it in setOf("kind","readiness","currentLevel","targetLevel","gapCount","nextAction","rows","truncated")})
        val kind=routes[route]?:error("route");require(o.getString("kind")==kind)
        fun text(obj:JSONObject,k:String,max:Int):String?{val v=obj.opt(k);if(v==null||v==JSONObject.NULL)return null;require(v is String&&v.length<=max&&v.none{it.isISOControl()});return v}
        fun number(obj:JSONObject,k:String,max:Int):Double?{val v=obj.opt(k);if(v==null||v==JSONObject.NULL)return null;require(v is Number&&v.toDouble().isFinite()&&v.toDouble() in 0.0..max.toDouble());return v.toDouble()}
        fun int(k:String,max:Int)=number(o,k,max)?.also{require(it==it.toInt().toDouble())}?.toInt()
        val a=o.getJSONArray("rows");require(a.length()<=60)
        val rows=(0 until a.length()).map{i->
            val row=a.getJSONObject(i);require(row.keys().asSequence().all{it in setOf("title","detail","score","done")})
            val title=requireNotNull(text(row,"title",600));require(title.isNotBlank())
            val detail=text(row,"detail",1000);val score=number(row,"score",100);val done=row.opt("done")
            require(done==null||done==JSONObject.NULL||done is Boolean)
            when(kind){"gps"->require(score==null);"gap"->require(score==null&&done !is Boolean&&detail==null);"readiness"->require(done !is Boolean&&detail==null)}
            NativeCareerRow(title,detail,score,done as? Boolean)
        }
        val truncated=o.get("truncated");require(truncated is Boolean)
        NativeCareerProjection(kind,number(o,"readiness",100),int("currentLevel",100),int("targetLevel",100),int("gapCount",10000),text(o,"nextAction",1000),rows,truncated)
    }.getOrNull()
}
@Composable internal fun NativeCareerProjectionScreen(data:NativeCareerProjection,lang:String,onAction:(String)->Unit){
    val en=lang=="en"
    fun label(fr:String,english:String)=if(en)english else fr
    fun score(value:Double?)=value?.let{java.text.NumberFormat.getNumberInstance(if(en)java.util.Locale.UK else java.util.Locale.FRANCE).format(it)+" %"}?:"—"
    val title=when(data.kind){"gps"->"Career GPS";"gap"->"Career Gap";else->"Career Readiness"}
    Dialog(onDismissRequest={onAction("web")},properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn,usePlatformDefaultWidth=false,dismissOnClickOutside=false)){
        Surface(Modifier.fillMaxSize(),color=MaterialTheme.colorScheme.background){
            LazyColumn(Modifier.fillMaxSize().safeDrawingPadding().testTag("native-career-projection").padding(horizontal=16.dp),verticalArrangement=Arrangement.spacedBy(12.dp),contentPadding=PaddingValues(vertical=16.dp)){
                item{Text(title,Modifier.semantics{heading()},style=MaterialTheme.typography.headlineMedium);Text(label("Analyse enregistrée par JOBLY","Recorded JOBLY assessment"))}
                item{Card(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
                    Text(label("Préparation","Readiness"),style=MaterialTheme.typography.titleMedium)
                    Text(score(data.readiness),style=MaterialTheme.typography.headlineLarge)
                    data.readiness?.let{LinearProgressIndicator(progress={it.toFloat()/100f},modifier=Modifier.fillMaxWidth())}
                    if(data.kind!="readiness")Text(label("Écarts","Gaps")+" : "+(data.gapCount?.toString()?:"—"))
                    if(data.kind=="gps"){Text((data.currentLevel?.let{"L$it"}?:"—")+" → "+(data.targetLevel?.let{"L$it"}?:"—"));Text(data.nextAction?:label("Aucune priorité enregistrée","No recorded priority"))}
                }}}
                item{Text(when(data.kind){"gps"->label("Feuille de route","Roadmap");"gap"->label("Priorités","Priorities");else->label("Dimensions de préparation","Readiness dimensions")},Modifier.semantics{heading()},style=MaterialTheme.typography.titleMedium)}
                if(data.rows.isEmpty())item{Text(label("Aucun élément à afficher","No items to display"))}
                items(data.rows){row->Card(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
                    Text(row.title,style=MaterialTheme.typography.titleMedium)
                    row.detail?.let{Text(it)}
                    if(data.kind=="gps")Text(when(row.done){true->label("Terminée","Completed");false->label("À réaliser","Pending");null->label("État inconnu","Unknown status")})
                    if(data.kind=="readiness"){Text(score(row.score));row.score?.let{LinearProgressIndicator(progress={it.toFloat()/100f},modifier=Modifier.fillMaxWidth())}}
                }}}
                if(data.truncated)item{Text(label("Liste partielle. Consultez la vue complète.","Partial list. See full view."))}
                item{Button(onClick={onAction("web")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-projection-full")){Text(label("Vue complète","Full view"))}}
                items(NativeCareerProjectionContract.destinations.entries.filter{NativeCareerProjectionContract.routes[it.value]!=data.kind}.toList(),key={it.key}){entry->
                    OutlinedButton(onClick={onAction(entry.key)},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(when(entry.key){"careerOs"->"Career OS";"careerJourney"->"Career Journey 360°";"careerGps"->"Career GPS";"careerGap"->"Career Gap";"careerReadiness"->"Career Readiness";else->"Opportunity Radar"})}
                }
            }
        }
    }
}
