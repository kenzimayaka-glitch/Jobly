package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.horizontalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import org.json.JSONObject

internal data class RecruiterOffer(val id:String,val title:String,val company:String,val location:String,
    val status:String,val views:Long?,val applications:Long?){
    companion object {
        fun parse(message:JSONObject):List<RecruiterOffer>?=runCatching {
            val rows=message.getJSONArray("offers")
            require(rows.length()<=1500)
            List(rows.length()){ index ->
                val row=rows.getJSONObject(index)
                fun count(key:String):Long? {
                    if(row.isNull(key))return null
                    val value=row.get(key)
                    require(value is Int || value is Long)
                    return (value as Number).toLong().also { require(it>=0) }
                }
                fun field(key:String)=row.getString(key).also { require(it.length<=240 && it.none{c->c.isISOControl()}) }
                RecruiterOffer(field("id").also { require(it.matches(Regex("[A-Za-z0-9_-]{1,160}")) && it!="new") },
                    field("title").also{require(it.isNotBlank())},field("company"),field("location"),
                    field("status").also{require(it in setOf("draft","published","closed"))},count("views"),count("applications"))
            }.also { list-> require(list.distinctBy{it.id}.size==list.size) }
        }.getOrNull()
    }
}

@Composable internal fun RecruiterOffersScreen(offers:List<RecruiterOffer>,lang:String,action:(String)->Unit){
    fun t(fr:String,en:String)=if(lang=="en")en else fr
    var query by remember(offers){mutableStateOf("")}
    var filter by remember(offers){mutableStateOf("all")}
    var detail by remember(offers){mutableStateOf<RecruiterOffer?>(null)}
    val names=mapOf("all" to t("Toutes","All"),"published" to t("Publiées","Published"),"draft" to t("Brouillons","Drafts"),"closed" to t("Clôturées","Closed"))
    val filtered=offers.filter{(filter=="all"||it.status==filter)&&listOf(it.title,it.company,it.location).any{v->v.contains(query.trim(),true)}}
    val unknown=t("Indisponible","Unavailable")
    @Composable fun metrics(row:RecruiterOffer){
        Text(t("Vues · ","Views · ")+(row.views?.toString()?:unknown))
        Text(t("Candidatures · ","Applications · ")+(row.applications?.toString()?:unknown))
    }
    Surface(Modifier.fillMaxSize()){
        LazyColumn(Modifier.fillMaxSize(),contentPadding=PaddingValues(16.dp),verticalArrangement=Arrangement.spacedBy(10.dp)){
            item{
                Text(t("Mes offres","My jobs"),Modifier.semantics{heading()},style=MaterialTheme.typography.headlineMedium)
                Row(Modifier.horizontalScroll(rememberScrollState())){
                    Button(onClick={action("new")}){Text(t("Créer une offre","Create job"))}
                    TextButton(onClick={action("refresh")}){Text(t("Actualiser","Refresh"))}
                    TextButton(onClick={action("listings")}){Text(t("Listes officielles","Official listings"))}
                }
                OutlinedTextField(value=query,onValueChange={query=it.take(160)},singleLine=true,label={Text(t("Poste, entreprise ou ville","Role, company or city"))},modifier=Modifier.fillMaxWidth())
                Row(Modifier.horizontalScroll(rememberScrollState()),horizontalArrangement=Arrangement.spacedBy(8.dp)){
                    names.forEach{(key,label)->FilterChip(selected=filter==key,onClick={filter=key},label={Text(label)})}
                }
            }
            if(filtered.isEmpty())item{Text(if(offers.isEmpty())t("Aucune offre créée.","No jobs created.") else t("Aucun résultat.","No results."))}
            items(filtered,key={it.id}){row->
                Surface(onClick={detail=row},modifier=Modifier.fillMaxWidth()){
                    Column(Modifier.padding(vertical=12.dp)){
                        Text(names.getValue(row.status),color=MaterialTheme.colorScheme.primary)
                        Text(row.title,style=MaterialTheme.typography.titleLarge)
                        Text(listOf(row.company,row.location).filter{it.isNotBlank()}.joinToString(" · "))
                        metrics(row)
                    }
                }
                HorizontalDivider()
            }
        }
    }
    detail?.let{row->
        AlertDialog(onDismissRequest={detail=null},title={Text(row.title)},text={Column{
            Text(row.company); Text(row.location); Text(names.getValue(row.status)); metrics(row)
        }},confirmButton={TextButton(onClick={action("edit/"+row.id)}){Text(t("Modifier","Edit"))}},
        dismissButton={TextButton(onClick={detail=null}){Text(t("Fermer","Close"))}})
    }
}
