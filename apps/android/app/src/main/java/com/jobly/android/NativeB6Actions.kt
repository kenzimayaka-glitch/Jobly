package com.jobly.android

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.unit.dp
import org.json.JSONObject

internal object NativeB6SocialContract {
    val reasons=setOf("HARASSMENT","HATE","SPAM","SCAM","MISINFORMATION","ILLEGAL","PRIVACY","OTHER")
    fun permits(data:NativeB6Catalog,value:String):Boolean=runCatching{
        require(value.length<=5000)
        val o=JSONObject(value);require(o.keys().asSequence().all{it in setOf("id","kind","content","reason")})
        val id=o.getString("id");val kind=o.getString("kind");val row=data.rows.firstOrNull{it.id==id}?:return false
        require(data.allowed&&!data.providerWriteLocked&&!data.loading&&!data.loadFailure)
        val member=NativeB6CatalogContract.communityDetail(data.route)&&data.membership=="MEMBER"&&row.category=="POST"
        val deal=data.route=="/bons-plans"
        when(kind){
            "react"->member&&row.reacted!=null&&!o.has("content")&&!o.has("reason")
            "like"->deal&&row.reacted!=null&&!o.has("content")&&!o.has("reason")
            "save"->deal&&row.saved!=null&&!o.has("content")&&!o.has("reason")
            "comment"->(member||deal)&&!o.has("reason")&&o.getString("content").let{it.isNotBlank()&&it.length<=1000&&it.none{ch->ch.isISOControl()&&ch!='\n'&&ch!='\t'}}
            "report"->member&&!o.has("content")&&o.getString("reason") in reasons
            "apply"->data.route.endsWith("/talent/programs")&&row.category=="AVAILABLE"&&!o.has("content")&&!o.has("reason")
            else->false
        }
    }.getOrDefault(false)
}
@Composable internal fun NativeB6SocialActions(data:NativeB6Catalog,row:NativeB6Row,lang:String,onAction:(String,String)->Unit){
    val en=lang=="en";fun l(fr:String,english:String)=if(en)english else fr
    var mode by remember(row.id){mutableStateOf("")};var draft by remember(row.id){mutableStateOf("")};var reason by remember(row.id){mutableStateOf("")}
    val community=NativeB6CatalogContract.communityDetail(data.route)
    if(!data.allowed||data.providerWriteLocked||data.loading||data.loadFailure)return
    fun send(kind:String,content:String?=null,reason:String?=null){val o=JSONObject().put("id",row.id).put("kind",kind);content?.let{o.put("content",it)};reason?.let{o.put("reason",it)};onAction("social",o.toString())}
    if(row.reacted!=null)OutlinedButton(onClick={mode=if(community)"react" else "like"}){Text(if(row.reacted)l("Retirer la réaction","Remove like")else l("J’aime","Like"))}
    if(row.saved!=null)OutlinedButton(onClick={mode="save"}){Text(if(row.saved)l("Retirer des favoris","Remove saved")else l("Enregistrer","Save"))}
    OutlinedButton(onClick={mode="comment"}){Text(l("Commenter","Comment"))}
    if(community)OutlinedButton(onClick={mode="report"}){Text(l("Signaler","Report"))}
    if(mode=="comment"){OutlinedTextField(value=draft,onValueChange={draft=it.take(1000)},label={Text(l("Commentaire","Comment"))},modifier=Modifier.fillMaxWidth());Button(onClick={send("comment",draft.trim())},enabled=draft.isNotBlank()){Text(l("Confirmer le commentaire","Confirm comment"))}}
    else if(mode=="report"){NativeB6SocialContract.reasons.sorted().forEach{r->FilterChip(selected=reason==r,onClick={reason=r},label={Text(r)})};Button(onClick={send("report",reason=reason)},enabled=reason.isNotEmpty()){Text(l("Confirmer le signalement","Confirm report"))}}
    else if(mode.isNotEmpty())Button(onClick={send(mode)}){Text(l("Confirmer","Confirm"))}
    if(mode.isNotEmpty())TextButton(onClick={mode="";draft="";reason=""}){Text(l("Annuler","Cancel"))}
}
@Composable internal fun NativeB6ThreadComposer(data:NativeB6Catalog,lang:String,onAction:(String,String)->Unit){
    val thread=data.commentThread?:return
    val row=data.rows.singleOrNull{it.id==thread.id}?:return
    val en=lang=="en";fun l(fr:String,e:String)=if(en)e else fr
    var draft by remember(data.route,thread.id){mutableStateOf("")}
    var confirm by remember(data.route,thread.id){mutableStateOf(false)}
    var submitted by remember(data.route,thread.id){mutableStateOf(false)}
    fun payload(content:String)=JSONObject().put("id",row.id).put("kind","comment").put("content",content.trim()).toString()
    if(!NativeB6CatalogContract.permits(data,"social",payload("test")))return
    val value=payload(draft)
    val valid=NativeB6CatalogContract.permits(data,"social",value)
    AlphaImmersiveCard(Modifier.fillMaxWidth()){
        Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Text(l("Ajouter un commentaire","Add a comment"),style=MaterialTheme.typography.titleMedium)
            OutlinedTextField(value=draft,onValueChange={draft=it.take(1000);confirm=false},enabled=!submitted,label={Text(l("Votre commentaire","Your comment"))},modifier=Modifier.fillMaxWidth(),supportingText={Text("${draft.length}/1000")})
            if(submitted)Text(l("Envoi demandé. Attendez la confirmation de JOBLY.","Submission requested. Wait for JOBLY confirmation."))
            else if(confirm){
                Text(l("Publier ce commentaire dans cette discussion ?","Publish this comment in this discussion?"))
                AlphaImmersiveButton(onClick={if(valid&&!submitted){submitted=true;onAction("social",value)}},enabled=valid,modifier=Modifier.fillMaxWidth()){Text(l("Confirmer","Confirm"))}
                TextButton(onClick={confirm=false}){Text(l("Annuler","Cancel"))}
            }else AlphaImmersiveButton(onClick={confirm=true},enabled=valid,modifier=Modifier.fillMaxWidth()){Text(l("Vérifier le commentaire","Review comment"))}
        }
    }
}
internal object NativeB6EventDraft {
    fun valid(value:String):Boolean=runCatching{
        require(value.length<=24000);val o=JSONObject(value)
        require(o.keys().asSequence().all{it in setOf("domain","title","description","mode","city","organizerName","registrationUrl")})
        fun field(k:String,max:Int)=o.getString(k).also{require(it.length<=max)}
        require(field("domain",100).matches(Regex("[A-Z_]+")))
        require(field("title",180).trim().length>=4&&field("description",12000).trim().length>=20)
        require(field("mode",20) in setOf("PHYSICAL","ONLINE","HYBRID"))
        field("city",120);field("organizerName",180);field("registrationUrl",2000);true
    }.getOrDefault(false)
}
@Composable internal fun NativeB6EventDraftForm(data:NativeB6Catalog,onAction:(String,String)->Unit,lang:String){
    val en=lang=="en";fun l(fr:String,english:String)=if(en)english else fr
    var domain by remember{mutableStateOf("")};var title by remember{mutableStateOf("")};var description by remember{mutableStateOf("")};var mode by remember{mutableStateOf("PHYSICAL")};var city by remember{mutableStateOf("")};var organizer by remember{mutableStateOf("")};var url by remember{mutableStateOf("")}
    Text(l("Domaine","Domain"));data.rows.forEach{row->FilterChip(selected=domain==row.id,onClick={domain=row.id},label={Text(row.title)})}
    OutlinedTextField(value=title,onValueChange={title=it.take(180)},label={Text(l("Titre","Title"))},modifier=Modifier.fillMaxWidth())
    OutlinedTextField(value=description,onValueChange={description=it.take(12000)},label={Text(l("Description","Description"))},modifier=Modifier.fillMaxWidth())
    listOf("PHYSICAL","ONLINE","HYBRID").forEach{m->FilterChip(selected=mode==m,onClick={mode=m},label={Text(m)})}
    OutlinedTextField(value=city,onValueChange={city=it.take(120)},label={Text(l("Ville","City"))},modifier=Modifier.fillMaxWidth())
    OutlinedTextField(value=organizer,onValueChange={organizer=it.take(180)},label={Text(l("Organisateur","Organizer"))},modifier=Modifier.fillMaxWidth())
    OutlinedTextField(value=url,onValueChange={url=it.take(2000)},label={Text(l("Lien d'inscription","Registration link"))},modifier=Modifier.fillMaxWidth())
    Text(l("Les dates, médias, tarifs et consentements restent à confirmer dans le formulaire complet. Aucune publication à cette étape.","Dates, media, pricing and consent must be confirmed in the full form. Nothing is published at this step."))
    val value=JSONObject().put("domain",domain).put("title",title).put("description",description).put("mode",mode).put("city",city).put("organizerName",organizer).put("registrationUrl",url).toString()
    Button(onClick={onAction("eventDraft",value)},enabled=NativeB6EventDraft.valid(value)&&data.rows.any{it.id==domain}){Text(l("Continuer vers le formulaire complet","Continue to full form"))}
}
@Composable internal fun NativeB6Qr(matrix:List<String>){
    Canvas(Modifier.fillMaxWidth().aspectRatio(1f).padding(16.dp)){
        val n=matrix.size+8;val unit=minOf(size.width,size.height)/n
        val x=(size.width-unit*n)/2;val y=(size.height-unit*n)/2
        drawRect(Color.White,Offset(x,y),Size(unit*n,unit*n))
        matrix.forEachIndexed{r,line->line.forEachIndexed{c,bit->if(bit=='1')drawRect(Color.Black,Offset(x+(c+4)*unit,y+(r+4)*unit),Size(unit,unit))}}
    }
}
