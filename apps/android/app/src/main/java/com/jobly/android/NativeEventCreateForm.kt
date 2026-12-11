package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import org.json.JSONObject
import org.json.JSONArray
import java.text.SimpleDateFormat
import java.text.ParsePosition
import java.util.Locale
import java.util.TimeZone
import java.net.URI

internal object NativeEventCreateContract {
    private const val DAY=86400000L
    fun parseLocal(raw:String):Long?{
        if(!Regex("[0-9]{4}-[0-9]{2}-[0-9]{2} [0-9]{2}:[0-9]{2}").matches(raw))return null
        val f=SimpleDateFormat("yyyy-MM-dd HH:mm",Locale.ROOT).apply{isLenient=false}
        val p=ParsePosition(0);val date=f.parse(raw,p)?:return null
        return date.time.takeIf{p.index==raw.length}
    }
    fun utc(ms:Long)=SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",Locale.ROOT).apply{timeZone=TimeZone.getTimeZone("UTC")}.format(java.util.Date(ms))
    fun days(start:Long,end:Long):Long=if(end<=start)0 else (end-start+DAY-1)/DAY
    fun price(days:Long)=days*when{days>=60->800;days>=30->1000;days>=10->1500;else->2000}
    fun subdomains(row:NativeB6Row):List<String> = runCatching{
        val a=JSONArray(row.detail);require(a.length()<=12)
        (0 until a.length()).map{a.getString(it).also{s->require(s.isNotBlank()&&s.length<=100&&s.none{ch->ch.isISOControl()})}}.distinct()
    }.getOrDefault(emptyList())
    private fun url(v:String)=v.isEmpty()||runCatching{val u=URI(v);u.scheme in setOf("https","http")&&u.host!=null&&u.userInfo==null}.getOrDefault(false)
    fun valid(data:NativeB6Catalog,raw:String,now:Long=System.currentTimeMillis()):Boolean=runCatching{
        require(data.route=="/events/create"&&data.allowed&&!data.loading&&!data.loadFailure&&!data.providerWriteLocked&&raw.length<=24000)
        val o=JSONObject(raw)
        require(o.keys().asSequence().toSet()==setOf("domain","subdomains","title","description","startAt","endAt","mode","city","venue","country","organizerName","registrationMode","registrationUrl","mediaUrl","rightsAccepted","safetyAccepted"))
        fun field(k:String,max:Int)= (o.get(k) as String).also{require(it.length<=max&&it.none{ch->ch.isISOControl()&&!(k=="description"&&ch in "\n\t")})}
        val domain=field("domain",100);val row=data.rows.single{it.category=="DOMAIN"&&it.id==domain}
        val subs=o.getJSONArray("subdomains");require(subs.length()<=3)
        val chosen=(0 until subs.length()).map{subs.get(it) as String}
        require(chosen.distinct().size==chosen.size&&chosen.all{it in subdomains(row)})
        require(field("title",180).trim().length>=4&&field("description",12000).trim().length>=20)
        fun date(k:String):Long{val v=field(k,24);require(Regex("[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\\.[0-9]{3}Z").matches(v));val f=SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",Locale.ROOT).apply{isLenient=false;timeZone=TimeZone.getTimeZone("UTC")};return requireNotNull(f.parse(v)).time}
        val start=date("startAt");val end=date("endAt");require(end>now&&days(start,end) in 1L..90L)
        require(field("mode",20) in setOf("PHYSICAL","ONLINE","HYBRID"))
        field("city",120);field("venue",300);field("organizerName",180)
        require(Regex("[A-Z]{2}").matches(field("country",2)))
        require(field("registrationMode",20) in setOf("EXTERNAL","INTERNAL","NONE"))
        require(url(field("registrationUrl",2000))&&url(field("mediaUrl",2000)))
        o.get("rightsAccepted")==true&&o.get("safetyAccepted")==true
    }.getOrDefault(false)
}

@Composable internal fun NativeEventCreateForm(data:NativeB6Catalog,lang:String,onAction:(String,String)->Unit){
    if(!data.allowed||data.providerWriteLocked)return
    val en=lang=="en";fun l(fr:String,e:String)=if(en)e else fr
    var domain by remember{mutableStateOf("")};val subs=remember{mutableStateListOf<String>()}
    var title by remember{mutableStateOf("")};var description by remember{mutableStateOf("")}
    var start by remember{mutableStateOf("")};var end by remember{mutableStateOf("")}
    var mode by remember{mutableStateOf("PHYSICAL")};var city by remember{mutableStateOf("")}
    var venue by remember{mutableStateOf("")};var country by remember{mutableStateOf("CM")}
    var organizer by remember{mutableStateOf("")};var registration by remember{mutableStateOf("EXTERNAL")}
    var registrationUrl by remember{mutableStateOf("")};var mediaUrl by remember{mutableStateOf("")}
    var rights by remember{mutableStateOf(false)};var safety by remember{mutableStateOf(false)}
    var confirm by remember{mutableStateOf(false)};var submitted by remember{mutableStateOf(false)}
    val startMs=NativeEventCreateContract.parseLocal(start);val endMs=NativeEventCreateContract.parseLocal(end)
    val days=if(startMs!=null&&endMs!=null)NativeEventCreateContract.days(startMs,endMs)else 0L
    val raw=JSONObject().put("domain",domain).put("subdomains",JSONArray(subs.toList())).put("title",title.trim()).put("description",description.trim())
        .put("startAt",startMs?.let{NativeEventCreateContract.utc(it)}?:"").put("endAt",endMs?.let{NativeEventCreateContract.utc(it)}?:"")
        .put("mode",mode).put("city",city.trim()).put("venue",venue.trim()).put("country",country.uppercase(Locale.ROOT))
        .put("organizerName",organizer.trim()).put("registrationMode",registration).put("registrationUrl",registrationUrl.trim()).put("mediaUrl",mediaUrl.trim())
        .put("rightsAccepted",rights).put("safetyAccepted",safety).toString()
    val valid=NativeEventCreateContract.valid(data,raw)
    val editable=!confirm&&!submitted
    AlphaImmersiveCard(Modifier.fillMaxWidth()){
        Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Text(l("Domaine","Domain"),style=MaterialTheme.typography.titleLarge)
            data.rows.filter{it.category=="DOMAIN"}.forEach{row->FilterChip(selected=domain==row.id,onClick={domain=row.id;subs.clear()},enabled=editable,label={Text(row.title)})}
            data.rows.firstOrNull{it.id==domain}?.let{row->Text(l("Sous-domaines (3 maximum)","Subdomains (max 3)"));NativeEventCreateContract.subdomains(row).forEach{s->FilterChip(selected=s in subs,onClick={if(s in subs)subs.remove(s)else if(subs.size<3)subs.add(s)},enabled=editable,label={Text(s)})}}
            OutlinedTextField(title,{title=it.take(180)},enabled=editable,label={Text(l("Titre","Title"))},modifier=Modifier.fillMaxWidth())
            OutlinedTextField(description,{description=it.take(12000)},enabled=editable,label={Text(l("Description","Description"))},modifier=Modifier.fillMaxWidth(),minLines=3)
            Text(l("Dates et heures locales de cet appareil : AAAA-MM-JJ HH:mm","Device local dates and times: YYYY-MM-DD HH:mm"))
            OutlinedTextField(start,{start=it.take(16)},enabled=editable,label={Text(l("Début","Start"))},modifier=Modifier.fillMaxWidth(),singleLine=true)
            OutlinedTextField(end,{end=it.take(16)},enabled=editable,label={Text(l("Fin","End"))},modifier=Modifier.fillMaxWidth(),singleLine=true)
            listOf("PHYSICAL","ONLINE","HYBRID").forEach{m->FilterChip(selected=mode==m,onClick={mode=m},enabled=editable,label={Text(when(m){"PHYSICAL"->l("Présentiel","In person");"ONLINE"->l("En ligne","Online");else->l("Hybride","Hybrid")})})}
            OutlinedTextField(city,{city=it.take(120)},enabled=editable,label={Text(l("Ville","City"))},modifier=Modifier.fillMaxWidth())
            OutlinedTextField(venue,{venue=it.take(300)},enabled=editable,label={Text(l("Lieu","Venue"))},modifier=Modifier.fillMaxWidth())
            OutlinedTextField(country,{country=it.take(2)},enabled=editable,label={Text(l("Code pays","Country code"))},modifier=Modifier.fillMaxWidth(),singleLine=true)
            OutlinedTextField(organizer,{organizer=it.take(180)},enabled=editable,label={Text(l("Organisateur","Organizer"))},modifier=Modifier.fillMaxWidth())
            Text(l("Inscription","Registration"))
            listOf("EXTERNAL","INTERNAL","NONE").forEach{m->FilterChip(selected=registration==m,onClick={registration=m},enabled=editable,label={Text(when(m){"EXTERNAL"->l("Externe","External");"INTERNAL"->l("Interne","Internal");else->l("Sans inscription","No registration")})})}
            OutlinedTextField(registrationUrl,{registrationUrl=it.take(2000)},enabled=editable,label={Text(l("Lien d'inscription (facultatif)","Registration link (optional)"))},modifier=Modifier.fillMaxWidth())
            OutlinedTextField(mediaUrl,{mediaUrl=it.take(2000)},enabled=editable,label={Text(l("URL média (facultative)","Media URL (optional)"))},modifier=Modifier.fillMaxWidth())
            Text(l("Pour importer un fichier local, utilisez la vue complète en attendant son raccordement natif.","Local file import remains available in the full view until native integration."))
            if(days in 1L..90L)Text(l("Tarif standard estimé : ","Estimated standard fee: ")+NativeEventCreateContract.price(days)+" XAF · "+days+l(" jour(s)"," day(s)"),style=MaterialTheme.typography.titleMedium)
            Text(l("Les droits de publication et le tarif final sont vérifiés par JOBLY.","Publication rights and the final price are verified by JOBLY."))
            Row(verticalAlignment=Alignment.CenterVertically){Checkbox(rights,{rights=it},enabled=editable);Text(l("Je dispose des droits sur le contenu.","I own the necessary content rights."))}
            Row(verticalAlignment=Alignment.CenterVertically){Checkbox(safety,{safety=it},enabled=editable);Text(l("J’accepte les règles de publication et de retrait JOBLY.","I accept JOBLY publication and removal rules."))}
            if(submitted)Text(l("Transmission demandée. Attendez la vérification de JOBLY.","Submission requested. Await JOBLY verification."))
            else if(confirm){
                Text(l("Confirmer la création ? Si votre droit est gratuit, l’événement pourra être publié immédiatement ; sinon un paiement manuel sera préparé. Aucun transfert d'argent n'est lancé ici.","Confirm creation? Free entitlements may publish immediately; otherwise a manual payment will be prepared. No money transfer is initiated here."))
                AlphaImmersiveButton(onClick={if(!submitted&&NativeEventCreateContract.valid(data,raw)){submitted=true;onAction("eventCreateSubmit",raw)}},enabled=valid,modifier=Modifier.fillMaxWidth()){Text(l("Confirmer la création","Confirm creation"))}
                TextButton(onClick={confirm=false}){Text(l("Modifier","Edit"))}
            }else AlphaImmersiveButton(onClick={confirm=true},enabled=valid,modifier=Modifier.fillMaxWidth()){Text(l("Vérifier mon événement","Review event"))}
        }
    }
}
