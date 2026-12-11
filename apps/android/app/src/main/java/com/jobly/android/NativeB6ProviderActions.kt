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
    val workspaceRoutes=setOf(prefix+"dashboard",prefix+"rapports",prefix+"logements",prefix+"financements")
    val serviceRoles=mapOf(prefix+"logements" to "HOUSING",prefix+"financements" to "FINANCE")
    val roles=setOf("FINANCE","HOUSING","TRANSPORT")
    fun navigationRole(route:String,role:String?):Boolean=if(route in workspaceRoutes)role in roles&&(serviceRoles[route]==null||serviceRoles[route]==role) else routes[route]==role
    fun workspaceLinks(role:String)=when(role){"FINANCE"->setOf("dossiers","financements","rapports");"HOUSING"->setOf("demandes","logements","rapports");"TRANSPORT"->setOf("trajets","validations","rapports");else->emptySet()}.map{prefix+it}.toSet()
    fun validWorkspace(route:String,role:String,rows:List<NativeB6Row>):Boolean=navigationRole(route,role)&&when(route){
        prefix+"dashboard"->rows.all{when(it.category){"PROFILE"->it.id=="profile"&&it.href==null;"METRIC"->it.id=="services"&&it.href==null;"NAV"->it.href in workspaceLinks(role)&&it.href==prefix+it.id;else->false}}
        prefix+"rapports"->rows.all{it.category=="REPORT"&&uuid.matches(it.id)&&it.href==null}
        else->rows.all{it.category=="SERVICE"&&uuid.matches(it.id)&&it.href==null}
    }
    fun serviceDraft(data:NativeB6Catalog,value:String):Boolean=runCatching{
        require(data.allowed&&!data.providerWriteLocked&&data.route in serviceRoles&&value.length<=5000&&data.providerRole==serviceRoles[data.route])
        val o=JSONObject(value);require(o.keys().asSequence().toSet()==setOf("city","description","priceAmount","title"))
        fun field(k:String,max:Int,required:Boolean):Boolean{val v=o.get(k);return v is String&&v.length<=max&&(!required||v.isNotBlank())}
        val p=o.get("priceAmount");field("title",180,true)&&field("city",120,true)&&field("description",2000,false)&&(p==JSONObject.NULL||p is Number&&p.toDouble().isFinite()&&p.toDouble() in 0.0..9007199254740991.0)
    }.getOrDefault(false)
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
        require(data.allowed&&!data.providerWriteLocked&&data.route in routes&&value.length<=500)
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

@Composable internal fun NativeB6ProviderServiceForm(data:NativeB6Catalog,lang:String,onAction:(String,String)->Unit){
    val en=lang=="en";fun l(fr:String,english:String)=if(en)english else fr
    var title by remember(data){mutableStateOf("")};var city by remember(data){mutableStateOf("")}
    var description by remember(data){mutableStateOf("")};var price by remember(data){mutableStateOf("")};var confirm by remember(data){mutableStateOf(false)}
    Text(l("Publier un service","Publish a service"),style=MaterialTheme.typography.titleLarge)
    OutlinedTextField(value=title,onValueChange={title=it.take(180);confirm=false},label={Text(l("Nom du service","Service name"))},modifier=Modifier.fillMaxWidth())
    OutlinedTextField(value=city,onValueChange={city=it.take(120);confirm=false},label={Text(l("Ville desservie","City served"))},modifier=Modifier.fillMaxWidth())
    OutlinedTextField(value=price,onValueChange={price=it.take(22);confirm=false},label={Text(l("Prix XAF (facultatif)","Price XAF (optional)"))},modifier=Modifier.fillMaxWidth())
    OutlinedTextField(value=description,onValueChange={description=it.take(2000);confirm=false},label={Text(l("Description","Description"))},modifier=Modifier.fillMaxWidth())
    val amount=price.trim().toDoubleOrNull()
    val priceValid=price.isBlank()||amount!=null&&amount.isFinite()&&amount>=0&&amount<=9007199254740991.0
    val value=JSONObject().put("title",title.trim()).put("city",city.trim()).put("description",description.trim()).put("priceAmount",if(priceValid&&amount!=null)amount else JSONObject.NULL).toString()
    val valid=priceValid&&NativeB6ProviderContract.serviceDraft(data,value)
    if(confirm){Text(l("Confirmer la publication de ce service ?","Confirm publication of this service?"));Button(onClick={onAction("providerPublish",value);confirm=false},enabled=valid,modifier=Modifier.heightIn(min=48.dp)){Text(l("Confirmer","Confirm"))};TextButton(onClick={confirm=false}){Text(l("Annuler","Cancel"))}}
    else Button(onClick={confirm=true},enabled=valid,modifier=Modifier.heightIn(min=48.dp)){Text(l("Publier le service","Publish service"))}
}
