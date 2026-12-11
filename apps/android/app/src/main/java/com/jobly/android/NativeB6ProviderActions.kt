package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import org.json.JSONObject

internal object NativeB6ProviderContract {
    private const val prefix="/bons-plans/mobility/partner/"
    val routes=mapOf(prefix+"demandes" to "HOUSING",prefix+"dossiers" to "FINANCE",prefix+"trajets" to "TRANSPORT",prefix+"validations" to "TRANSPORT")
    val statuses=setOf("PROPOSED","ACCEPTED","DECLINED","IN_PROGRESS","COMPLETED","CANCELLED")
    val transitions=mapOf("PROPOSED" to listOf("ACCEPTED","DECLINED"),"ACCEPTED" to listOf("IN_PROGRESS"),"IN_PROGRESS" to listOf("COMPLETED"))
    private val uuid=Regex("[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}")
    private val pass=Regex("JOBLY-MOB-[0-9a-f]{32}")
    fun validRow(route:String,row:NativeB6Row):Boolean {
        val role=routes[route]?:return false
        val parts=row.category.split(":")
        return uuid.matches(row.id)&&parts.size==2&&parts[0]==role&&parts[1] in statuses&&(!route.endsWith("/validations")||parts[1]=="IN_PROGRESS")
    }
    fun permits(data:NativeB6Catalog,value:String):Boolean=runCatching{
        require(data.allowed&&data.route in routes&&value.length<=500)
        val o=JSONObject(value);val row=data.rows.firstOrNull{it.id==o.getString("id")}?:return false
        require(validRow(data.route,row))
        val (type,status)=row.category.split(":")
        when(o.getString("kind")){
            "transition"->!data.route.endsWith("/validations")&&o.keys().asSequence().toSet()==setOf("id","kind","status")&&o.getString("status") in transitions[status].orEmpty()
            "consume"->o.keys().asSequence().toSet()==setOf("id","kind","passCode")&&status=="IN_PROGRESS"&&type in setOf("TRANSPORT","HOUSING")&&pass.matches(o.getString("passCode"))
            else->false
        }
    }.getOrDefault(false)
}
@Composable internal fun NativeB6ProviderActions(data:NativeB6Catalog,row:NativeB6Row,lang:String,onAction:(String,String)->Unit){
    val en=lang=="en";fun l(fr:String,english:String)=if(en)english else fr
    val (type,status)=row.category.split(":")
    var pending by remember(data,row.id){mutableStateOf("")}
    var code by remember(data,row.id){mutableStateOf("")}
    fun label(s:String)=when(s){"ACCEPTED"->l("Accepter","Accept");"DECLINED"->l("Refuser","Decline");"IN_PROGRESS"->l("Démarrer","Start");"COMPLETED"->l("Terminer","Complete");else->l("Confirmer un usage du Pass","Confirm pass usage")}
    if(!data.route.endsWith("/validations"))NativeB6ProviderContract.transitions[status].orEmpty().forEach{s->
        OutlinedButton(onClick={pending=s;code=""},modifier=Modifier.heightIn(min=48.dp)){Text(label(s))}
    }
    if(status=="IN_PROGRESS"&&type in setOf("TRANSPORT","HOUSING")){
        OutlinedButton(onClick={pending="consume";code=""},modifier=Modifier.heightIn(min=48.dp)){Text(label("consume"))}
    }
    if(pending.isNotEmpty()){
        if(pending=="consume")OutlinedTextField(value=code,onValueChange={code=it.trim().take(42)},label={Text(l("Code présenté par le Talent","Code presented by talent"))},singleLine=true,modifier=Modifier.fillMaxWidth())
        Text(l("Confirmer cette opération sur cette affectation ?","Confirm this action for this assignment?"))
        val value=JSONObject().put("id",row.id).put("kind",if(pending=="consume")"consume" else "transition").apply{if(pending=="consume")put("passCode",code)else put("status",pending)}.toString()
        Button(onClick={onAction("providerAction",value);pending="";code=""},enabled=NativeB6ProviderContract.permits(data,value),modifier=Modifier.heightIn(min=48.dp)){Text(l("Confirmer","Confirm"))}
        TextButton(onClick={pending="";code=""}){Text(l("Annuler","Cancel"))}
    }
}
