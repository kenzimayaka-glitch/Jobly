package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import kotlinx.coroutines.delay
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.SecureFlagPolicy
import org.json.JSONObject

internal data class NativeCareerRow(val title:String,val detail:String?,val score:Double?,val done:Boolean?,val step:Int?=null,val evidence:List<String> = emptyList())
internal data class NativeRadarOffer(val id:String,val source:String,val title:String,val company:String?,val location:String?,val contract:String?,val remote:String?,val score:Double?,val expiresAt:Long?){val route:String get()="/jobs/"+id+"?source="+source}
internal data class NativeCareerProjection(val kind:String,val readiness:Double?,val currentLevel:Int?,val targetLevel:Int?,val gapCount:Int?,val nextAction:String?,val rows:List<NativeCareerRow>,val truncated:Boolean,val radarOffers:List<NativeRadarOffer> = emptyList(),val goals:List<String> = emptyList(),val city:String?=null,val sampleSize:Int?=null,val screenState:String="ready")
internal object NativeCareerProjectionContract {
    val routes=mapOf("/career-gps" to "gps","/career-gap" to "gap","/readiness" to "readiness","/opportunity-radar" to "radar")
    fun empty(kind:String,state:String)=NativeCareerProjection(kind,null,null,null,null,null,emptyList(),false,screenState=state)
    fun isAvailable(offer:NativeRadarOffer,now:Long)=offer.expiresAt==null||offer.expiresAt>now
    val ctaActions=setOf("primaryCta","secondaryCta","refresh")
    val destinations=mapOf("careerOs" to "/career-os","careerJourney" to "/career-journey","careerGps" to "/career-gps","careerGap" to "/career-gap","careerReadiness" to "/readiness","careerRadar" to "/opportunity-radar")
    fun parse(o:JSONObject,route:String):NativeCareerProjection?=runCatching{
        require(o.keys().asSequence().all{it in setOf("state","kind","readiness","currentLevel","targetLevel","gapCount","nextAction","rows","truncated","offers","goals","city","sampleSize")})
        val kind=routes[route]?:error("route");require(o.getString("kind")==kind)
        if(o.has("state")){
            require(o.keys().asSequence().toSet()==setOf("kind","state"))
            val state=o.get("state") as String;require(state in setOf("loading","error"))
            return@runCatching empty(kind,state)
        }
        fun text(obj:JSONObject,k:String,max:Int):String?{val v=obj.opt(k);if(v==null||v==JSONObject.NULL)return null;require(v is String&&v.length<=max&&v.none{it.isISOControl()});return v}
        fun number(obj:JSONObject,k:String,max:Int):Double?{val v=obj.opt(k);if(v==null||v==JSONObject.NULL)return null;require(v is Number&&v.toDouble().isFinite()&&v.toDouble() in 0.0..max.toDouble());return v.toDouble()}
        fun int(k:String,max:Int)=number(o,k,max)?.also{require(it==it.toInt().toDouble())}?.toInt()
        val a=o.getJSONArray("rows");require(a.length()<=60)
        val rows=(0 until a.length()).map{i->
            val row=a.getJSONObject(i);require(row.keys().asSequence().all{it in setOf("title","detail","score","done","step","evidence")})
            val title=requireNotNull(text(row,"title",600));require(title.isNotBlank())
            val detail=text(row,"detail",1000);val score=number(row,"score",100);val done=row.opt("done")
            require(done==null||done==JSONObject.NULL||done is Boolean)
            when(kind){"gps"->require(score==null);"gap"->require(score==null&&done !is Boolean&&detail==null);"readiness"->require(done !is Boolean&&detail==null)}
            val step=number(row,"step",10000)?.also{require(kind=="gps"&&it>=1&&it==it.toInt().toDouble())}?.toInt()
            val evidence=if(row.has("evidence")){
                require(kind=="readiness")
                val list=row.getJSONArray("evidence");require(list.length()<=12)
                (0 until list.length()).map{index->(list.get(index) as String).also{require(it.isNotBlank()&&it.length<=400&&it.none{ch->ch.isISOControl()})}}
            }else emptyList()
            NativeCareerRow(title,detail,score,done as? Boolean,step,evidence)
        }
        if(kind=="gps"){val steps=rows.mapNotNull{it.step};require(steps.size==steps.distinct().size)}
        val truncated=o.get("truncated");require(truncated is Boolean)
        if(kind!="radar"){require(listOf("offers","goals","city","sampleSize").none{o.has(it)});return@runCatching NativeCareerProjection(kind,number(o,"readiness",100),int("currentLevel",100),int("targetLevel",100),int("gapCount",10000),text(o,"nextAction",1000),rows,truncated)}
        require(rows.isEmpty())
        val offers=o.getJSONArray("offers");require(offers.length()<=4)
        val seen=mutableSetOf<String>()
        val radar=(0 until offers.length()).map{i->
            val row=offers.getJSONObject(i);require(row.keys().asSequence().all{it in setOf("id","source","title","company","location","contract","remote","score","expiresAt")})
            val id=requireNotNull(text(row,"id",160));require(id.matches(Regex("[A-Za-z0-9_-]{1,160}")))
            val source=requireNotNull(text(row,"source",20));require(source in setOf("discovery","recruiter")&&seen.add(source+":"+id))
            val title=requireNotNull(text(row,"title",240));require(title.isNotBlank())
            val rawExpiry=row.opt("expiresAt");val expiry=if(rawExpiry==null||rawExpiry==JSONObject.NULL)null else {require(rawExpiry is Number&&rawExpiry.toDouble()==rawExpiry.toLong().toDouble()&&rawExpiry.toLong()>0);rawExpiry.toLong()}
            NativeRadarOffer(id,source,title,text(row,"company",180),text(row,"location",180),text(row,"contract",80),text(row,"remote",80),number(row,"score",100),expiry)
        }
        val ga=o.getJSONArray("goals");require(ga.length()<=20)
        val goals=(0 until ga.length()).map{i->ga.get(i).let{require(it is String&&it.isNotBlank()&&it.length<=240&&it.none{ch->ch.isISOControl()});it}}
        val size=int("sampleSize",40);require(size!=null&&size>=radar.size)
        NativeCareerProjection(kind,null,null,null,null,null,emptyList(),truncated,radar,goals,text(o,"city",180),size)
    }.getOrNull()
}
@Composable internal fun NativeCareerProjectionScreen(data:NativeCareerProjection,lang:String,onAction:(String)->Unit,onOffer:(String)->Unit={}){
    NativeCareerProjectionContent(data,lang,onAction,onOffer){dismiss,content->
        Dialog(onDismissRequest=dismiss,properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn,usePlatformDefaultWidth=false,dismissOnClickOutside=false),content=content)
    }
}
@Composable internal fun NativeCareerProjectionContent(data:NativeCareerProjection,lang:String,onAction:(String)->Unit,onOffer:(String)->Unit,container:@Composable (onDismiss:()->Unit,content:@Composable ()->Unit)->Unit){
    val en=lang=="en"
    fun label(fr:String,english:String)=if(en)english else fr
    fun score(value:Double?)=value?.let{java.text.NumberFormat.getNumberInstance(if(en)java.util.Locale.UK else java.util.Locale.FRANCE).format(it)+" %"}?:"—"
    // Keep disclosure across lazy-list disposal, but only for the current projection.
    val expandedEvidence = remember(data) { mutableStateMapOf<Int, Boolean>() }
    var now by remember(data){mutableLongStateOf(System.currentTimeMillis())}
    LaunchedEffect(data){if(data.kind=="radar"){while(data.radarOffers.any{it.expiresAt!=null&&it.expiresAt>now}){delay(1000);now=System.currentTimeMillis()}}}
    val title=when(data.kind){"gps"->"Career GPS";"gap"->"Career Gap";"radar"->"Opportunity Radar";else->"Career Readiness"}
    if(data.screenState!="ready"){
        NativeCareerStatusScreen(title,data.screenState,lang,onAction);return
    }
    container({onAction("web")}){
        Surface(Modifier.fillMaxSize(),color=MaterialTheme.colorScheme.background){
            LazyColumn(Modifier.fillMaxSize().safeDrawingPadding().testTag("native-career-projection").padding(horizontal=alphaContentGutter()),verticalArrangement=Arrangement.spacedBy(12.dp),contentPadding=PaddingValues(vertical=16.dp)){
                item{AlphaImmersiveHeading(title,label("Analyse enregistrée par JOBLY","Recorded JOBLY assessment"));Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(8.dp)){OutlinedButton(onClick={onAction("careerJourney")},modifier=Modifier.weight(1f).heightIn(min=48.dp)){Text("Journey 360°")};OutlinedButton(onClick={onAction("refresh")},modifier=Modifier.weight(1f).heightIn(min=48.dp)){Text(label("Actualiser","Refresh"))}}}
                if(data.kind=="radar"){
                    item{AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
                        Text(label("Objectifs professionnels","Career goals"),style=MaterialTheme.typography.titleMedium)
                        if(data.goals.isEmpty())Text(label("Aucun objectif affiché","No goal displayed")) else data.goals.forEach{Text(it)}
                        data.city?.let{Text(label("Ville cible","Target city")+" : "+it)}
                        Text(label("Échantillon consulté","Sample reviewed")+" : "+data.sampleSize)
                    }}}
                    if(data.radarOffers.isEmpty())item{Text(label("Aucune offre dans cet aperçu","No offers in this preview"))}
                    items(data.radarOffers,key={it.source+":"+it.id}){offer->AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
                        Text(offer.title,style=MaterialTheme.typography.titleMedium);offer.company?.let{Text(it)}
                        Text(listOfNotNull(offer.location,offer.contract,offer.remote).joinToString(" · "))
                        Text(label("Source","Source")+" : "+if(offer.source=="recruiter")label("Recruteur","Recruiter")else label("Découverte","Discovery"))
                        Text(label("Compatibilité","Match")+" : "+score(offer.score))
                        val available=NativeCareerProjectionContract.isAvailable(offer,now)
                        if(!available)Text(label("Offre expirée","Offer expired"),color=MaterialTheme.colorScheme.error,style=MaterialTheme.typography.labelLarge)
                        AlphaImmersiveButton(onClick={if(NativeCareerProjectionContract.isAvailable(offer,System.currentTimeMillis()))onOffer(offer.route)},enabled=available,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-radar-offer-"+offer.source+"-"+offer.id)){Text(if(available)label("Consulter l’offre","View offer")else label("Offre indisponible","Offer unavailable"))}
                    }}}
                }else{
                item{AlphaImmersiveCard(Modifier.fillMaxWidth(),featured=true){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
                    Text(label("Préparation","Readiness"),style=MaterialTheme.typography.titleMedium)
                    Text(score(data.readiness),style=MaterialTheme.typography.headlineLarge)
                    if(data.kind=="readiness")data.readiness?.let{value->Text(when{value>=75->label("Niveau de préparation élevé","High readiness");value>=45->label("Niveau de préparation intermédiaire","Intermediate readiness");else->label("Préparation à renforcer","Readiness needs improvement")})}
                    data.readiness?.let{AlphaMetricProgress(it.toFloat()/100f)}
                    if(data.kind!="readiness")Text(label("Écarts","Gaps")+" : "+(data.gapCount?.toString()?:"—"))
                    if(data.kind=="gps"){Text((data.currentLevel?.let{"L$it"}?:"—")+" → "+(data.targetLevel?.let{"L$it"}?:"—"));Text(data.nextAction?:label("Aucune priorité enregistrée","No recorded priority"))}
                }}}
                item{Text(when(data.kind){"gps"->label("Feuille de route","Roadmap");"gap"->label("Priorités","Priorities");else->label("Dimensions de préparation","Readiness dimensions")},Modifier.semantics{heading()},style=MaterialTheme.typography.titleMedium)}
                if(data.rows.isEmpty())item{Text(label("Aucun élément à afficher","No items to display"))}
                items(data.rows.withIndex().toList()){indexed->val row=indexed.value;AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
                    if(data.kind=="gap")Text(label("Priorité ","Priority ")+(indexed.index+1),color=MaterialTheme.colorScheme.primary,style=MaterialTheme.typography.labelLarge)
                    Text(if(data.kind=="gps"&&row.step!=null)label("Étape ","Step ")+row.step+" · "+row.title else row.title,style=MaterialTheme.typography.titleMedium)
                    row.detail?.let{Text(it)}
                    if(data.kind=="gps")Text(when(row.done){true->label("Terminée","Completed");false->label("À réaliser","Pending");null->label("État inconnu","Unknown status")})
                    if(data.kind=="readiness"){
                        Text(score(row.score));row.score?.let{AlphaMetricProgress(it.toFloat()/100f)}
                        if(row.evidence.isNotEmpty()){
                            val expanded = expandedEvidence[indexed.index] == true
                            OutlinedButton(onClick={
                                if (expanded) expandedEvidence.remove(indexed.index)
                                else expandedEvidence[indexed.index] = true
                            },modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(if(expanded)label("Masquer les éléments","Hide evidence")else label("Voir les éléments pris en compte","View supporting evidence"))}
                            if(expanded)row.evidence.forEach{Text(it,style=MaterialTheme.typography.bodyMedium)}
                        }
                    }
                }}}
                }
                if(data.truncated)item{Text(label("Liste partielle. Consultez la vue complète.","Partial list. See full view."))}
                item{AlphaImmersiveButton(onClick={onAction("primaryCta")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-career-primary")){Text(when(data.kind){"gps"->"Career OS";"gap","readiness"->"Career Brain";else->label("Opportunités","Opportunities")})}}
                item{OutlinedButton(onClick={onAction("secondaryCta")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-career-secondary")){Text(when(data.kind){"gps"->label("Mes candidatures","My applications");"readiness"->label("Mes CV","My CVs");else->label("Offres d’emploi","Job offers")})}}
                item{Button(onClick={onAction("web")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-projection-full")){Text(label("Vue complète","Full view"))}}
                item{OutlinedButton(onClick={onAction("refresh")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-career-refresh")){Text(label("Actualiser mon analyse","Refresh my assessment"))}}
                items(NativeCareerProjectionContract.destinations.entries.filter{NativeCareerProjectionContract.routes[it.value]!=data.kind}.toList(),key={it.key}){entry->
                    OutlinedButton(onClick={onAction(entry.key)},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(when(entry.key){"careerOs"->"Career OS";"careerJourney"->"Career Journey 360°";"careerGps"->"Career GPS";"careerGap"->"Career Gap";"careerReadiness"->"Career Readiness";else->"Opportunity Radar"})}
                }
            }
        }
    }
}
