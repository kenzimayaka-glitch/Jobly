package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import org.json.JSONObject

internal data class NativeApplicationCatalog(val rows:List<NativeApplicationTimelineData>,val sent:Int,val seen:Int,val interviews:Int,val truncated:Boolean,val notice:String?)
internal object NativeApplicationCatalogContract{
    val statuses=setOf("DISCOVERED","PREPARED","USER_REVIEW","SUBMITTING","SUBMITTED","ACKNOWLEDGED","INTERVIEW","OFFER","REJECTED")
    fun parse(o:JSONObject):NativeApplicationCatalog?=runCatching{
        require(o.keys().asSequence().toSet()==setOf("kind","rows","sent","seen","interviews","truncated","notice"))
        require(o.get("kind")=="catalog")
        val a=o.getJSONArray("rows");require(a.length()<=500)
        val rows=(0 until a.length()).map{val row=a.getJSONObject(it);require(!row.has("kind"));requireNotNull(NativeApplicationTimelineContract.parse(row)).also{parsed->require(parsed.status in statuses&&parsed.catalog==null)}}
        require(rows.map{it.id}.distinct().size==rows.size)
        fun count(k:String):Int{val v=o.get(k);require(v is Number&&v.toDouble()==v.toInt().toDouble()&&v.toInt() in 0..1000000);return v.toInt()}
        val notice=o.opt("notice").let{if(it==null||it==JSONObject.NULL)null else (it as String).also{v->require(v.length<=400&&v.none{ch->ch.isISOControl()})}}
        val truncated=o.get("truncated");require(truncated is Boolean)
        NativeApplicationCatalog(rows,count("sent"),count("seen"),count("interviews"),truncated,notice)
    }.getOrNull()
    fun permits(data:NativeApplicationCatalog,action:String,value:String)=when(action){
        "timelineSelect"->data.rows.any{it.id==value}
        "timelineRefresh","timelineJobs","web"->value.isEmpty()
        else->false
    }
    fun matches(row:NativeApplicationTimelineData,filter:String,query:String):Boolean{
        val status=when(filter){"all"->true;"progress"->row.status in setOf("DISCOVERED","PREPARED","USER_REVIEW","SUBMITTING","SUBMITTED","ACKNOWLEDGED");"interview"->row.status=="INTERVIEW";"result"->row.status in setOf("OFFER","REJECTED");else->false}
        return status&&(row.title+" "+row.company.orEmpty()).contains(query.trim(),ignoreCase=true)
    }
}
@Composable internal fun NativeApplicationCatalogScreen(data:NativeApplicationCatalog,lang:String,onAction:(String,String)->Unit){
    val en=lang=="en";fun l(fr:String,e:String)=if(en)e else fr
    var query by remember{mutableStateOf("")};var filter by remember{mutableStateOf("all")}
    val visible=data.rows.filter{NativeApplicationCatalogContract.matches(it,filter,query)}
    fun dispatch(a:String,v:String=""){if(NativeApplicationCatalogContract.permits(data,a,v))onAction(a,v)}
    val narrow=LocalConfiguration.current.screenWidthDp<360||LocalConfiguration.current.fontScale>=1.5f
    LazyColumn(Modifier.fillMaxSize().safeDrawingPadding().padding(horizontal=alphaContentGutter()).testTag("native-application-catalog"),verticalArrangement=Arrangement.spacedBy(12.dp),contentPadding=PaddingValues(vertical=16.dp)){
        item{AlphaImmersiveHeading(l("Mes candidatures","My applications"),l("Suivez vos démarches et vos prochaines étapes.","Track applications and your next steps."))}
        item{
            val stats=listOf(l("Envoyées","Submitted") to data.sent,l("Vues","Viewed") to data.seen,l("Entretiens","Interviews") to data.interviews)
            if(narrow)Column(verticalArrangement=Arrangement.spacedBy(8.dp)){stats.forEach{(name,num)->AlphaImmersiveCard(Modifier.fillMaxWidth()){Row(Modifier.fillMaxWidth().padding(12.dp),horizontalArrangement=Arrangement.SpaceBetween){Text(name);Text(num.toString(),style=MaterialTheme.typography.titleLarge)}}}}
            else Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(8.dp)){stats.forEach{(name,num)->AlphaImmersiveCard(Modifier.weight(1f)){Column(Modifier.padding(12.dp)){Text(num.toString(),style=MaterialTheme.typography.headlineSmall);Text(name,style=MaterialTheme.typography.labelMedium)}}}}
        }
        item{data.notice?.let{Text(it)};OutlinedTextField(query,{query=it.take(200)},label={Text(l("Rechercher une candidature","Search applications"))},modifier=Modifier.fillMaxWidth(),singleLine=true)}
        item{LazyRow(modifier=Modifier.testTag("native-application-filters"),horizontalArrangement=Arrangement.spacedBy(8.dp)){items(listOf("all" to l("Toutes","All"),"progress" to l("En cours","In progress"),"interview" to l("Entretiens","Interviews"),"result" to l("Résultats","Results"))){(key,title)->FilterChip(selected=filter==key,onClick={filter=key},label={Text(title)},modifier=Modifier.heightIn(min=48.dp).testTag("native-application-filter-"+key))}}}
        item{Text(l("Candidatures","Applications")+" · "+visible.size,Modifier.semantics{heading()},style=MaterialTheme.typography.titleMedium)}
        if(visible.isEmpty())item{AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp)){Text(if(data.rows.isEmpty())l("Aucune candidature pour l'instant","No applications yet")else l("Aucun résultat","No results"));if(data.rows.isEmpty())AlphaImmersiveButton(onClick={dispatch("timelineJobs")},modifier=Modifier.fillMaxWidth()){Text(l("Voir les offres","Browse jobs"))}else TextButton(onClick={query="";filter="all"}){Text(l("Effacer les filtres","Clear filters"))}}}}
        items(visible,key={it.id}){row->AlphaImmersiveCard(onClick={dispatch("timelineSelect",row.id)},modifier=Modifier.fillMaxWidth().testTag("native-application-row-"+row.id)){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
            Text(row.title,style=MaterialTheme.typography.titleMedium);row.company?.let{Text(it)}
            Text(when(row.status){"DISCOVERED"->l("Brouillon","Draft");"PREPARED","USER_REVIEW"->l("À relire","To review");"SUBMITTING"->l("En cours d'envoi","Sending");"SUBMITTED"->l("Envoyée","Submitted");"ACKNOWLEDGED"->l("Consultée","Viewed");"INTERVIEW"->l("Entretien","Interview");"OFFER"->l("Acceptée","Accepted");else->l("Refusée","Rejected")},color=MaterialTheme.colorScheme.primary,style=MaterialTheme.typography.labelLarge)
            Text(l("Consulter le suivi","View tracking"),style=MaterialTheme.typography.labelMedium)
        }}}
        if(data.truncated)item{Text(l("Liste limitée aux 500 premières candidatures reçues. La liste complète reste à vérifier.","List limited to the first 500 received applications. Full list remains to be verified."))}
        item{OutlinedButton(onClick={dispatch("timelineRefresh")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(l("Actualiser","Refresh"))}}
        item{TextButton(onClick={dispatch("web")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(l("Autres options","Other options"))}}
    }
}
