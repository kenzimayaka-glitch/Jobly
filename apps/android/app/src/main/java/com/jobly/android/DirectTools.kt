package com.jobly.android

import android.content.Intent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import org.json.JSONObject
import kotlinx.coroutines.delay

internal val towns=mapOf("YAOUNDE" to "Yaoundé","DOUALA" to "Douala","BAFOUSSAM" to "Bafoussam","BAMENDA" to "Bamenda","GAROUA" to "Garoua","MAROUA" to "Maroua","BUEA" to "Buea","BERTOUA" to "Bertoua","EBOLOWA" to "Ebolowa","NGAOUNDERE" to "Ngaoundéré")
private val domains=mapOf("EMPLOYMENT_RECRUITMENT" to "Emploi & Recrutement","EDUCATION_CAMPUS" to "Éducation & Campus","TECH_DIGITAL" to "Technologie & Numérique","AI" to "Intelligence artificielle","FINTECH" to "Finance & FinTech","TELECOM" to "Télécommunications","ENTREPRENEURSHIP" to "Entrepreneuriat & Startups","MOBILITY" to "Mobilité professionnelle & internationale","INSTITUTIONAL" to "Institutionnel & Développement","NGO_IMPACT" to "ONG & Impact social","INDUSTRY_ENGINEERING" to "Industrie & Ingénierie","HEALTH" to "Santé","AGRICULTURE" to "Agriculture & Agro-industrie","ENERGY_ENVIRONMENT" to "Énergie & Environnement","COMMERCE_MARKETING" to "Commerce & Marketing","CULTURE_CREATIVE" to "Culture & Industries créatives","SPORT_YOUTH" to "Sport & Jeunesse","RESEARCH_INNOVATION" to "Recherche & Innovation","OTHER" to "Autre")
private val englishDomains=mapOf("EMPLOYMENT_RECRUITMENT" to "Employment and recruitment","EDUCATION_CAMPUS" to "Education and campus","TECH_DIGITAL" to "Technology and digital","AI" to "Artificial intelligence","FINTECH" to "Finance and fintech","TELECOM" to "Telecommunications","ENTREPRENEURSHIP" to "Entrepreneurship and startups","MOBILITY" to "Professional and international mobility","INSTITUTIONAL" to "Institutions and development","NGO_IMPACT" to "NGOs and social impact","INDUSTRY_ENGINEERING" to "Industry and engineering","HEALTH" to "Health","AGRICULTURE" to "Agriculture and agribusiness","ENERGY_ENVIRONMENT" to "Energy and environment","COMMERCE_MARKETING" to "Commerce and marketing","CULTURE_CREATIVE" to "Culture and creative industries","SPORT_YOUTH" to "Sport and youth","RESEARCH_INNOVATION" to "Research and innovation","OTHER" to "Other")
private fun JSONObject.items(k:String)=if(optJSONArray(k)==null) emptyList() else rows(k)
private fun JSONObject.related(k:String)=optJSONObject(k)?:optJSONArray(k)?.optJSONObject(0)?:JSONObject()
private fun JSONObject.line(vararg keys:String)=keys.map{field(it)}.filter{it.isNotBlank()}.joinToString(" · ")

@Composable private fun Choice(label:String,values:Map<String,String>,selected:String,enabled:Boolean,set:(String)->Unit){
    var expanded by remember{mutableStateOf(false)}
    Box{
        OutlinedButton(enabled=enabled,onClick={expanded=true}){Text(label+" · "+values[selected].orEmpty())}
        DropdownMenu(expanded,{expanded=false},Modifier.heightIn(max=320.dp)){
            values.forEach{(k,v)->DropdownMenuItem(text={Text(v)},onClick={expanded=false;set(k)})}
        }
    }
}

@Composable internal fun DirectTools(page:Desk,data:JSONObject,t:DeskLanguage,session:JoblySession,open:(Desk)->Unit,expired:()->Unit){
    val context=LocalContext.current
    val scope=rememberCoroutineScope()
    var busy by remember{mutableStateOf(false)}
    var message by remember{mutableStateOf("")}
    var prompt by remember{mutableStateOf("")}
    var pending by remember{mutableStateOf<(suspend ()->String)?>(null)}
    fun runTask(task:suspend ()->String){
        if(busy)return
        busy=true
        message=""
        scope.launch{
            try{message=task()}
            catch(e:CancellationException){throw e}
            catch(e:Exception){
                if(e is JoblyFailure && e.status==401)expired()
                else message=t("Résultat non confirmé. Actualisez avant de réessayer. ","Unconfirmed. Refresh before retrying. ")+t.error(e)
            }finally{busy=false}
        }
    }
    fun confirm(label:String,task:suspend ()->String){if(!busy){prompt=label;pending=task}}
    pending?.let{action->
        AlertDialog(onDismissRequest={pending=null},title={Text(prompt)},confirmButton={
            Button(onClick={pending=null;runTask(action)}){Text(t("Confirmer","Confirm"))}
        },dismissButton={TextButton(onClick={pending=null}){Text(t("Annuler","Cancel"))}})
    }
    if(busy)LinearProgressIndicator()
    if(message.isNotBlank())Text(message)
    val empty=t("Aucun élément disponible.","No items available.")
    if(page in providerPages && data.optBoolean("providerDenied")){
        Text(t("Cette file exige un prestataire actif et vérifié de la catégorie concernée.","This queue requires an active, verified provider in the matching category."))
        return
    }
    when(page){
        Desk.SETUP,Desk.INDEX->{
            val setup=page==Desk.SETUP
            var offset by remember{mutableIntStateOf(0)}
            var complete by remember{mutableStateOf(false)}
            val label=if(setup)t("Activer le compte administrateur","Activate admin account") else t("Réindexer jusqu’à 10 offres à partir de ","Reindex up to 10 jobs from ")+offset
            if(if(setup)session.canBootstrap else session.role=="admin"){
                Button(enabled=!busy&&!complete,onClick={confirm(label){
                    if(setup){
                        val result=session.call("/admin/bootstrap","POST",JSONObject())
                        check(result.getBoolean("ok")&&result.field("mode")=="ADMIN")
                        complete=true
                        t("Activation confirmée. Reconnectez-vous.","Activated. Sign back in.")
                    }else{
                        val r=session.call("/jobs/ingest/sources?mode=reprocess-all&limit=10&offset="+offset,"POST",JSONObject())
                        check(r.getBoolean("ok") && r.field("mode")=="reprocess-all" && r.getInt("offset")==offset)
                        val next=r.getInt("nextOffset")
                        check(next in offset..offset+10 && (!r.getBoolean("hasMore")||next>offset))
                        offset=next
                        complete=!r.getBoolean("hasMore")
                        t("Traitées / mises à jour / ignorées / désactivées","Processed / updated / skipped / disabled")+"\n"+r.line("processed","updated","skipped","deactivated")
                    }
                }}){Text(label)}
            }else Text(t("Accès restreint","Restricted access"))
        }
        Desk.EXTENSION->{
            val link=BuildConfig.JOBLY_BASE_URL+"/api/jia/extension/download"
            Text(t("Transférez ce lien vers votre ordinateur pour télécharger l’extension.","Send the link to your desktop to download the extension."))
            SelectionContainer{Text(link)}
            OutlinedButton(onClick={
                val send=Intent(Intent.ACTION_SEND).apply{type="text/plain";putExtra(Intent.EXTRA_TEXT,link)}
                try{context.startActivity(Intent.createChooser(send,null))}catch(_:android.content.ActivityNotFoundException){message=empty}
            }){Text(t("Partager le lien","Share link"))}
        }
        Desk.PASS->{
            var fresh by remember(data){mutableStateOf(true)}
            LaunchedEffect(data){delay(30000);fresh=false}
            val pass=if(fresh)mobilityPass(data) else null
            if(pass==null)Text(if(!fresh)t("Actualisez pour vérifier votre pass.","Refresh to verify your pass.")
                else if(data.optJSONObject("pass")?.optInt("passUsages",-1)==0)t("Ce pass est épuisé.","This pass is exhausted.")
                else t("Aucun pass utilisable.","No usable pass."))
            else{
                Text(pass.first,style=MaterialTheme.typography.titleMedium)
                Text(t("Utilisations restantes","Uses remaining")+" · "+pass.second)
            }
            OutlinedButton(onClick={open(Desk.STATUS)}){Text(t.name(Desk.STATUS))}
            OutlinedButton(onClick={open(Desk.REQUEST)}){Text(t.name(Desk.REQUEST))}
        }
        Desk.REQUEST->{
            val id=data.optJSONObject("application")?.field("id").orEmpty()
            if(id.isBlank())Text(t("Une candidature acceptée est requise.","An accepted application is required.")) else{
                var from by remember{mutableStateOf("YAOUNDE")}
                var to by remember{mutableStateOf("DOUALA")}
                var type by remember{mutableStateOf("CHAMBRE")}
                var done by remember{mutableStateOf(false)}
                var total by remember(id,from,to,type){mutableStateOf<Int?>(null)}
                Choice(t("Départ","From"),towns,from,!busy&&!done){from=it}
                Choice(t("Arrivée","To"),towns,to,!busy&&!done){to=it}
                Choice(t("Logement","Housing"),mapOf("CHAMBRE" to t("Chambre","Room"),"STUDIO" to "Studio","APPART" to t("Appartement","Apartment")),type,!busy&&!done){type=it}
                OutlinedButton(enabled=!busy&&!done&&from!=to,onClick={runTask{
                    val estimate=session.call("/mobility/estimate?depart="+from+"&arrivee="+to+"&type="+type)
                    val amount=estimate.getInt("total")
                    check(amount>0 && amount==estimate.getInt("transportCost")+2*estimate.getInt("housingCost")+estimate.getInt("movingCost"))
                    total=amount
                    ""
                }}){Text(t("Estimer les frais","Estimate costs"))}
                total?.let{amount->
                    Text(t("Transport, deux mois de logement et installation","Travel, two months of housing and moving")+" · "+amount+" FCFA")
                    Button(enabled=!busy&&!done&&from!=to,onClick={confirm(t.name(page)+" · "+towns[from]+" → "+towns[to]+" · "+amount+" FCFA"){
                        val receipt=session.submitMobility(id,MobilityDraft(from,to,type))
                        done=true
                        t("Dossier vérifié","Request verified")+" · "+receipt
                    }}){Text(t("Déposer la demande","Submit request"))}
                }
            }
            OutlinedButton(onClick={open(Desk.STATUS)}){Text(t.name(Desk.STATUS))}
        }
        Desk.PUBLISH->PublishEvent(t,session,busy,::confirm,::runTask)
        Desk.INSTITUTE,Desk.INST_MOB->{
            val schools=data.items("institutions")
            if(schools.isEmpty())Text(empty)
            schools.forEach{Text(it.line("name","type","city"))}
            if(page==Desk.INSTITUTE)OutlinedButton(onClick={open(Desk.INST_MOB)}){Text(t.name(Desk.INST_MOB))}
            else{
                data.optJSONObject("kpis")?.let{
                    mapOf("programCount" to t("Programmes","Programs"),"requestCount" to t("Demandes","Requests"),
                        "eligibleCount" to t("Éligibles","Eligible"),"allocationCount" to t("Affectations","Allocations"),
                        "committedAmount" to t("Engagements","Committed")).forEach{(key,label)->
                        Text(label+" · "+it.field(key).ifBlank{t("Indisponible","Unavailable")})
                    }
                }
                listOf("programs","requests","allocations").forEach{k->data.items(k).forEach{Text(listOf(it.line("name","title","departCity","arriveeCity"),statusLabel(it.field("status"),t),it.line("amount","currency")).filter{v->v.isNotBlank()}.joinToString(" · "))}}
            }
        }
        Desk.PROVIDER->{
            data.optJSONObject("provider")?.let{provider->
                Text(provider.field("legalName"),style=MaterialTheme.typography.titleLarge)
                Text(when(val kind=provider.field("providerType")){
                    "FINANCE","FINANCING"->t("Financement","Financing")
                    "HOUSING"->t("Logement","Housing")
                    "TRANSPORT"->"Transport"
                    else->kind
                })
                for((key,label) in mapOf("status" to t("Compte","Account"),"kycStatus" to t("Identité","Identity")))
                    Text(label+" · "+statusLabel(provider.field(key),t).ifBlank{t("Indisponible","Unavailable")})
            }?:Text(empty)
            val permitted=providerTargets(data)
            if(permitted.isEmpty())Text(t("Les opérations exigent un dossier actif et vérifié.","Operations require a verified, active account."))
            val allowedType=data.optJSONObject("provider")?.field("providerType").let{if(it=="FINANCE")"FINANCING" else it}
            if(permitted.isNotEmpty()&&data.optJSONArray("services")!=null){
                val count=data.items("services").count{it.field("serviceType")==allowedType}
                Text(t("Services de votre catégorie","Services in your category")+" · "+count)
            }
            permitted.forEach{p->
                OutlinedButton(onClick={open(p)}){Text(t.name(p))}
            }
        }
        Desk.FUND,Desk.HOUSING,Desk.STATS->{
            val reports=page==Desk.STATS
            val entries=if(reports)data.items("rows") else data.items("services").filter{it.field("serviceType")==if(page==Desk.HOUSING)"HOUSING" else "FINANCING"}
            if(entries.isEmpty())Text(empty)
            if(reports)PartnerReports(session,t,expired,entries)
            else {
                var title by remember(data){mutableStateOf("")}
                var city by remember(data){mutableStateOf("")}
                var price by remember(data){mutableStateOf("")}
                val archived=remember(data){mutableStateListOf<String>()}
                Text(t("Nouveau service","New service"),style=MaterialTheme.typography.titleMedium)
                OutlinedTextField(title,{title=it.take(100)},enabled=!busy,label={Text(t("Titre","Title"))},singleLine=true)
                OutlinedTextField(city,{city=it.take(80)},enabled=!busy,label={Text(t("Ville","City"))},singleLine=true)
                OutlinedTextField(price,{price=it.filter(Char::isDigit).take(9)},enabled=!busy,label={Text(t("Prix en XAF","Price in XAF"))},singleLine=true)
                Button(enabled=!busy && title.isNotBlank() && city.isNotBlank() && price.toIntOrNull()!=null,onClick={
                    confirm(t("Publier","Publish")+" · "+title+" · "+city+" · "+price+" XAF"){
                        val body=JSONObject().put("title",title.trim()).put("city",city.trim()).put("priceAmount",price.toInt()).put("currency","XAF")
                        val item=session.call(page.api,"POST",body).getJSONObject("service")
                        check(item.field("serviceType")==data.field("verifiedService") && item.field("status")=="ACTIVE" && item.field("id").isNotBlank())
                        title="";city="";price=""
                        t("Service publié. Actualisez la liste.","Service published. Refresh the list.")
                    }
                }){Text(t("Publier","Publish"))}
                val changes=remember(data){mutableStateMapOf<String,JSONObject>()}
                entries.forEach{original->
                    val item=changes[original.field("id")]?:original
                    HorizontalDivider()
                    Text(item.line("title","city","description","priceAmount","currency","serviceCapacity"))
                    val id=item.field("id")
                    if(id in archived)Text(t("Archivé","Archived"))
                    else {
                        Text(statusLabel(item.field("status"),t))
                        if(page==Desk.HOUSING && id.isNotBlank())key(id){
                            HousingEditor(t,item,busy){payload->
                                confirm(t("Confirmer la modification","Confirm changes")+" · "+payload.field("title")){
                                    val saved=session.call(page.api,"PATCH",payload).getJSONObject("service")
                                    check(saved.field("id")==id && saved.field("serviceType")=="HOUSING" && saved.field("status")==payload.field("status"))
                                    changes[id]=saved
                                    t("Logement mis à jour.","Housing updated.")
                                }
                            }
                        }
                        if((item.field("status")=="ACTIVE" || (page==Desk.HOUSING && item.field("status")=="PAUSED")) && id.isNotBlank())OutlinedButton(enabled=!busy,onClick={
                            confirm(t("Archiver ce service","Archive service")+" · "+item.line("title","city")){
                                val result=session.call(page.api+"?id="+localId(id),"DELETE").getJSONObject("service")
                                check(result.field("id")==id && result.field("status")=="ARCHIVED")
                                archived.add(id)
                                t("Service archivé.","Service archived.")
                            }
                        }){Text(t("Archiver","Archive"))}
                    }
                }
            }
        }
        else->{
            var tracking by remember(data){mutableStateOf<String?>(null)}
            val entries=data.items("assignments").filter{
                val service=it.related("MobilityProviderService").field("serviceType")
                if(service!=data.field("verifiedService"))return@filter false
                val transport=service=="TRANSPORT"
                when(page){
                    Desk.CHECKS->transport&&it.field("status")=="IN_PROGRESS"
                    Desk.TRIPS->transport
                    else->true
                }
            }
            if(entries.isEmpty())Text(empty)
            entries.forEach{item->key(item.field("id")){
                val id=item.field("id")
                var state by remember(item){mutableStateOf(item.field("status"))}
                HorizontalDivider()
                Text(item.related("MobilityProviderService").line("title","city")+" · "+statusLabel(state,t))
                Text(item.related("MobilityRequest").line("departCity","arriveeCity","distanceKm"))
                Text(item.line("agreedAmount","currency"))
                if(page==Desk.FOLDERS){
                    val request=item.related("MobilityRequest")
                    Text(t("Référence","Reference")+" · "+item.field("mobilityRequestId"))
                    Text(t("État et coût du dossier","Request status and cost")+" · "+listOf(statusLabel(request.field("status"),t),request.field("costTotal")).filter{it.isNotBlank()}.joinToString(" · "))
                    Text(t("Affectation","Assignment")+" · "+listOf("createdAt","acceptedAt","completedAt").map{deskLocalDate(item.field(it),t)}.filter{it.isNotBlank()}.joinToString(" · "))
                    if(item.field("notes").isNotBlank())Text(item.field("notes"))
                    AssignmentFiles(session,t,id,state,expired)
                }
                if(page==Desk.TRIPS){
                    if(state=="IN_PROGRESS" && id.isNotBlank())TripGps(t,session.owner,id,tracking==id){tracking=it}
                    val destination=item.related("MobilityRequest").field("arriveeCity")
                    if(destination.isNotBlank())OutlinedButton(enabled=!busy,onClick={
                        val location=android.net.Uri.parse("geo:0,0?q="+android.net.Uri.encode(destination))
                        try{context.startActivity(Intent(Intent.ACTION_VIEW,location))}
                        catch(e:Exception){message=t("Aucune application de cartes disponible.","No map app available.")}
                    }){Text(t("Afficher la destination sur la carte","Show destination on map"))}
                }
                if(page==Desk.CHECKS){
                    var pass by remember{mutableStateOf("")}
                    OutlinedTextField(pass,{pass=it.trim().take(42)},enabled=!busy,label={Text(t("Code du pass","Pass code"))})
                    Button(enabled=!busy&&pass.matches(Regex("JOBLY-MOB-[a-f0-9]{32}")),onClick={confirm(t("Contrôler ce pass","Validate this pass")){
                        val usage=session.call(page.api,"POST",JSONObject().put("assignmentId",localId(id)).put("passCode",pass)).getJSONObject("usage")
                        pass=""
                        (if(usage.getBoolean("reused"))t("Déjà contrôlé","Already validated") else t("Pass validé","Validated"))+" · "+usage.field("remaining")
                    }}){Text(t("Vérifier","Check"))}
                }else{
                    val choices=when(state){
                        "PROPOSED"->mapOf("ACCEPTED" to t("Accepter","Accept"),"DECLINED" to t("Refuser","Decline"))
                        "ACCEPTED"->mapOf("IN_PROGRESS" to t("Démarrer","Start"))
                        "IN_PROGRESS"->mapOf("COMPLETED" to t("Terminer","Complete"))
                        else->emptyMap()
                    }
                    choices.forEach{(next,label)->OutlinedButton(enabled=!busy,onClick={confirm(label+" · "+item.related("MobilityProviderService").field("title")){
                        val answer=session.call(page.api,"PATCH",JSONObject().put("assignmentId",localId(id)).put("status",next)).getJSONObject("assignment")
                        check(answer.field("id")==id && answer.field("status")==next)
                        if(page==Desk.TRIPS && next=="COMPLETED"){
                            if(tracking==id)tracking=null
                            TripProgress(context,session.owner,id).clear()
                        }
                        state=next
                        t("Changement confirmé","Change confirmed")
                    }}){Text(label)}}
                }
            }}
        }
    }
}

internal fun eventTime(value:String):Long?{
    if(!Regex("[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}").matches(value))return null
    val format=java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm",java.util.Locale.ROOT)
    format.isLenient=false
    format.timeZone=java.util.TimeZone.getTimeZone("UTC")
    return try{format.parse(value)?.time}catch(_:java.text.ParseException){null}
}

@Composable private fun PublishEvent(t:DeskLanguage,session:JoblySession,busy:Boolean,confirm:(String,suspend ()->String)->Unit,runTask:(suspend ()->String)->Unit){
    val owner=session.owner
    val focus=androidx.compose.ui.platform.LocalFocusManager.current
    val restored=remember(owner){runCatching{JSONObject(session.eventDraft.orEmpty())}.getOrNull()}
    val form=remember(owner){mutableStateMapOf<String,String>().apply{
        for(k in listOf("title","description","city","venue","startAt","endAt")){
            restored?.optJSONObject("fields")?.optString(k)?.takeIf{it.isNotEmpty()}?.let{put(k,it)}
        }
    }}
    var domain by remember(owner){mutableStateOf(restored?.field("domain")?.takeIf{it in domains}?:"EMPLOYMENT_RECRUITMENT")}
    var internalRegistration by remember(owner){mutableStateOf(restored?.optBoolean("internal")==true)}
    var capacity by remember(owner){mutableStateOf(restored?.field("capacity").orEmpty())}
    var retained by remember(owner){mutableStateOf(restored?.optBoolean("saved")==true)}
    var uncertain by remember(owner){mutableStateOf(restored?.optBoolean("pending")==true)}
    fun snapshot(saved:Boolean,pending:Boolean)=JSONObject().put("fields",JSONObject(form.toMap()))
        .put("domain",domain).put("internal",internalRegistration).put("capacity",capacity)
        .put("saved",saved).put("pending",pending).toString()
    var rights by remember{mutableStateOf(false)}
    var safety by remember{mutableStateOf(false)}
    var receipt by remember{mutableStateOf<JSONObject?>(null)}
    val ack=receipt
    if(ack!=null){
        Text(listOf(ack.field("eventId"),statusLabel(ack.field("status"),t)).filter{it.isNotBlank()}.joinToString(" · "))
        ack.optJSONObject("payment")?.let{payment->
            Text(payment.line("amount","currency"))
            OutlinedButton(enabled=!busy,onClick={runTask{
                val id=localId(payment.getString("id"))
                val result=session.call("/events/payments/"+id+"/manual").getJSONObject("payment")
                check(result.field("id")==id)
                listOf(result.line("amount","currency"),statusLabel(result.field("status"),t)).filter{it.isNotBlank()}.joinToString(" · ")
            }}){Text(t("Consulter le paiement","Check payment status"))}
        }
        return
    }
    val draft=snapshot(retained,uncertain)
    SideEffect{
        if(session.owner==owner && owner.isNotBlank() && (form.isNotEmpty() || capacity.isNotEmpty() || retained || internalRegistration || uncertain || domain!="EMPLOYMENT_RECRUITMENT"))
            session.eventDraft=draft
    }
    var reopen by remember{mutableStateOf(false)}
    var reference by remember{mutableStateOf("")}
    var payment by remember{mutableStateOf<JSONObject?>(null)}
    TextButton(enabled=!busy,onClick={focus.clearFocus(force=true);reopen=!reopen;reference="";payment=null}){
        Text(if(reopen)t("Revenir au formulaire","Back to form") else t("Retrouver un paiement","Find a payment"))
    }
    if(reopen){
        OutlinedTextField(reference,{reference=it.trim().take(160);payment=null},modifier=Modifier.fillMaxWidth().keepFieldVisible(),
            enabled=!busy,label={Text(t("Référence du paiement","Payment reference"))},singleLine=true)
        Button(enabled=!busy && reference.matches(Regex("[a-zA-Z0-9_-]{1,160}")),onClick={focus.clearFocus(force=true);runTask{
            payment=null
            val id=localId(reference)
            val result=session.call("/events/payments/"+id+"/manual").getJSONObject("payment")
            check(result.field("id")==id && result.field("status").isNotBlank() && result.field("amount").isNotBlank() && result.field("currency").isNotBlank())
            payment=result
            ""
        }}){Text(t("Consulter","View"))}
        payment?.let{
            Text(it.line("amount","currency"),style=MaterialTheme.typography.headlineSmall)
            Text(statusLabel(it.field("status"),t))
            Text(deskLocalDate(it.field("createdAt"),t,showTime=false))
        }
        return
    }
    if(uncertain && busy){
        Text(t("Envoi en cours…","Submitting…"))
    }else if(uncertain){
        Text(t("Envoi non confirmé. Vérifiez les événements et les paiements avant de réutiliser ce brouillon.",
            "Submission unconfirmed. Check events and payments before reusing this draft."))
        OutlinedButton(enabled=!busy,onClick={confirm(t("Avez-vous vérifié qu’aucun événement n’a été créé ?",
            "Have you checked that no event was created?")){
            if(retained)session.storeEventDraft(snapshot(true,false))
            uncertain=false
            rights=false
            safety=false
            t("Brouillon déverrouillé.","Draft unlocked.")
        }}){Text(t("J’ai vérifié","I have checked"))}
    }
    if(session.hasEventStore() && !uncertain){
        OutlinedButton(enabled=!busy && form.values.any{it.isNotBlank()},onClick={runTask{
            session.storeEventDraft(snapshot(true,false))
            retained=true
            t("Brouillon chiffré sur cet appareil.","Draft encrypted on this device.")
        }}){Text(t("Enregistrer le brouillon","Save draft"))}
    }
    if(form.isNotEmpty() || retained || uncertain || capacity.isNotEmpty() || internalRegistration || domain!="EMPLOYMENT_RECRUITMENT"){
        TextButton(enabled=!busy,onClick={confirm(t("Effacer ce brouillon sur cet appareil ?","Delete this draft on this device?")){
            if(retained)session.storeEventDraft(null)
            session.eventDraft=null
            form.clear()
            domain="EMPLOYMENT_RECRUITMENT"
            capacity=""
            internalRegistration=false
            retained=false
            uncertain=false
            rights=false
            safety=false
            t("Brouillon effacé.","Draft deleted.")
        }}){Text(t("Effacer le brouillon","Delete draft"))}
    }
    Choice(t("Domaine","Field"),if(t.english)englishDomains else domains,domain,!busy){domain=it}
    mapOf("title" to t("Titre","Title"),"description" to "Description","city" to t("Ville","City"),"venue" to t("Lieu","Venue"),
        "startAt" to t("Début UTC","Start UTC"),"endAt" to t("Fin UTC","End UTC")).forEach{(key,label)->
        OutlinedTextField(form[key].orEmpty(),{form[key]=it.take(if(key=="description")12000 else 180)},enabled=!busy,
            modifier=Modifier.fillMaxWidth().keepFieldVisible(),label={Text(label+if(key.endsWith("At"))" · 2027-01-30T14:30" else "")})
    }
    Row{Checkbox(internalRegistration,{internalRegistration=it},enabled=!busy);Text(t("Inscriptions dans Jobly","Registration in Jobly"))}
    val seats=capacity.toIntOrNull()
    val invalidSeats=internalRegistration && capacity.isNotEmpty() && (seats==null || seats !in 1..1000000)
    if(internalRegistration)OutlinedTextField(capacity,{capacity=it.filter{c->c in '0'..'9'}.take(7)},enabled=!busy,
        modifier=Modifier.fillMaxWidth().keepFieldVisible(),isError=invalidSeats,singleLine=true,
        label={Text(t("Places (vide si illimité)","Seats (blank if unlimited)"))})
    val start=eventTime(form["startAt"].orEmpty())
    val end=eventTime(form["endAt"].orEmpty())
    val passed=session.deadlineClosed(start,t)
    val valid=start!=null&&end!=null&&!passed&&end-start in 1L..7776000000L
    if(!valid)Text(t("Dates futures en UTC, durée maximale de 90 jours.","Use future UTC dates, up to 90 days."))
    Row{Checkbox(rights,{rights=it},enabled=!busy);Text(t("Je détiens les droits sur le contenu.","I own the content rights."))}
    Row{Checkbox(safety,{safety=it},enabled=!busy);Text(t("J’accepte les règles de publication.","I accept the publication rules."))}
    Button(enabled=!busy&&!uncertain&&valid&&!invalidSeats&&rights&&safety&&form["title"].orEmpty().trim().length>=4&&form["description"].orEmpty().trim().length>=20&&
        !form["venue"].isNullOrBlank()&&!form["city"].isNullOrBlank(),onClick={
        val body=JSONObject()
        form.forEach{(key,value)->body.put(key,if(key.endsWith("At"))value+":00Z" else value.trim())}
        body.put("country","CM").put("mode","PHYSICAL").put("domain",domain).put("registrationMode",if(internalRegistration)"INTERNAL" else "NONE").put("rightsAccepted",rights).put("safetyAccepted",safety)
        if(internalRegistration && seats!=null)body.put("registrationCapacity",seats)
        confirm(t("Créer cet événement au Cameroun avec publication immédiate si gratuite ?","Create this event in Cameroon and publish now if free?")){
            check(!uncertain && owner==session.owner && start!=null && session.serverTime.before(start))
            val sending=snapshot(retained,true)
            if(retained)session.storeEventDraft(sending)
            session.eventDraft=sending
            check(session.serverTime.before(start))
            uncertain=true
            val response=session.call("/events","POST",body)
            check(response.field("eventId").isNotBlank()&&response.field("status") in setOf("PUBLISHED","PENDING_PAYMENT"))
            receipt=response
            session.eventDraft=null
            val cleared=if(retained)runCatching{session.storeEventDraft(null)}.isSuccess else true
            if(cleared)t("Création confirmée","Creation confirmed")
            else t("Création confirmée. Effacez le brouillon résiduel avant toute nouvelle création.","Event created. Delete the remaining draft before creating another event.")
        }
    }){Text(t("Créer","Create"))}
}

@Composable internal fun ReviewFile(t:DeskLanguage,session:JoblySession,id:String,expired:()->Unit){
    var review by remember(id){mutableStateOf<JSONObject?>(null)}
    var letter by remember(id){mutableStateOf("")}
    var result by remember(id){mutableStateOf("")}
    var busy by remember(id){mutableStateOf(false)}
    var confirm by remember(id){mutableStateOf(false)}
    val scope=rememberCoroutineScope()
    var readFailed by remember(id){mutableStateOf(false)}
    fun request(send:Boolean){
        if(busy)return
        busy=true
        result=""
        readFailed=false
        scope.launch{
            try{
                val path="/applications/"+localId(id)+"/submit"
                if(send){
                    val recipient=review?.field("recipient")
                    review=null
                    val r=session.call(path,"POST",JSONObject().put("letterText",letter).put("expectedRecipient",recipient))
                    val proof=r.getJSONObject("proof")
                    check(r.getBoolean("submitted")&&r.getJSONObject("application").field("id")==id&&proof.field("provider")=="GMAIL"&&proof.field("to")==recipient&&proof.field("messageId").isNotBlank())
                    result=t("Envoi confirmé · ","Sent · ")+proof.field("messageId")
                }else{
                    val r=session.call(path)
                    val a=r.getJSONObject("application")
                    check(a.field("id")==id && a.field("status") in setOf("PREPARED","USER_REVIEW"))
                    letter=a.field("letterText")
                    review=r
                }
            }catch(e:CancellationException){throw e}
            catch(e:Exception){if(e is JoblyFailure && e.status==401)expired() else {readFailed=!send;result=if(send)t("Vérifiez le dossier et les envois Gmail avant toute nouvelle tentative.","Check the file and Gmail sent folder before retrying.") else t.error(e)}}
            finally{busy=false}
        }
    }
    if(result.isNotBlank())Text(result)
    if(busy)LinearProgressIndicator(Modifier.fillMaxWidth())
    if(review==null && (result.isEmpty() || readFailed))OutlinedButton(enabled=!busy,onClick={request(false)}){Text(t("Relire le dossier","Review application"))}
    review?.let{r->
        Text(r.line("subject","recipient","channel"))
        Text(r.related("application").field("tailoredCvText"))
        OutlinedTextField(letter,{letter=it.take(30000)},enabled=!busy,label={Text(t("Lettre","Cover letter"))})
        Button(enabled=!busy&&letter.isNotBlank()&&r.field("recipient").isNotBlank(),onClick={confirm=true}){Text(t("Envoyer par Gmail","Send via Gmail"))}
        if(confirm)AlertDialog(onDismissRequest={confirm=false},title={Text(t("Confirmer l’envoi à ","Confirm delivery to ")+r.field("recipient"))},
            confirmButton={Button(onClick={confirm=false;request(true)}){Text(t("Envoyer","Send"))}},
            dismissButton={TextButton(onClick={confirm=false}){Text(t("Annuler","Cancel"))}})
    }
}
