package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.SecureFlagPolicy
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp

/** B4 detail presentation contract. No network, matching engine, sharing or submission.
 * The future owner-bound adapter must supply already verified data from the existing detail. */
internal data class NativeJobDetailSection(val key:String,val title:String,val kind:String,val items:List<String>)
internal data class NativeJobCriterion(val id:String,val title:String,val status:String,val score:Int?=null,val required:Boolean=false)
internal data class NativeJobDetailData(val offer:NativeJobsOffer,val companyDescription:String?=null,val facts:List<String> = emptyList(),
    val sections:List<NativeJobDetailSection> = emptyList(),val criteria:List<NativeJobCriterion> = emptyList(),
    val confidence:Int?=null,val deadline:String?=null,val truncated:Boolean=false,val canApply:Boolean=false,val saved:Boolean?=null,val canShare:Boolean=false,val directState:String="",val directFile:String="",val directVersion:String="",val receipt:String="")
internal object NativeJobDetailContract {
    fun permits(data:NativeJobDetailData,action:String):Boolean=when(action){ "web","back"->true; "detailDirect"->data.directState=="READY"&&data.offer.source=="recruiter"&&data.offer.expired!=true; "detailRendered"->data.offer.source=="recruiter"&&data.offer.expired!=true; "detailApply"->data.canApply&&data.offer.expired!=true; "detailFavorite"->data.saved!=null; "detailShare"->data.canShare; else->false }
    fun valid(data:NativeJobDetailData)=NativeJobsContract.route(data.offer)!=null&&data.offer.title.isNotBlank()&&
        data.sections.size<=18&&data.criteria.size<=40&&data.facts.size<=8&&data.sections.all{it.kind in setOf("paragraph","bullets","steps")&&it.items.size<=12}&&
        data.criteria.all{it.status in setOf("MATCH","PARTIAL","MISMATCH","UNKNOWN")}
}
internal object NativeJobDetailCopy {
    private val languages=listOf("fr","en","ar","pt","es","sw")
    private val rows=mapOf(
        "detail" to listOf("Détail de l’offre","Listing details","تفاصيل الوظيفة","Detalhes da vaga","Detalles de la oferta","Maelezo ya kazi"),
        "company" to listOf("Entreprise","Company","الشركة","Empresa","Empresa","Kampuni"),
        "match" to listOf("Correspondance avec votre profil","Profile match","التوافق مع ملفك","Compatibilidade com o perfil","Compatibilidad con tu perfil","Ulinganifu na wasifu wako"),
        "confidence" to listOf("Confiance","Confidence","الثقة","Confiança","Confianza","Uhakika"),
        "deadline" to listOf("Date limite","Deadline","الموعد النهائي","Prazo","Fecha límite","Tarehe ya mwisho"),
        "MATCH" to listOf("Correspond","Matches","مطابق","Corresponde","Coincide","Inalingana"),
        "PARTIAL" to listOf("Partiel","Partial","جزئي","Parcial","Parcial","Kwa sehemu"),
        "MISMATCH" to listOf("À renforcer","Needs improvement","يحتاج إلى تحسين","A melhorar","Por mejorar","Inahitaji kuboreshwa"),
        "UNKNOWN" to listOf("Non renseigné","Not provided","غير محدد","Não indicado","No indicado","Haijatajwa"),
        "apply" to listOf("Postuler","Apply","قدّم طلبك","Candidatar-se","Postular","Omba kazi"),
        "save" to listOf("Ajouter aux favoris","Save listing","حفظ الوظيفة","Guardar vaga","Guardar oferta","Hifadhi kazi"),
        "unsave" to listOf("Retirer des favoris","Remove favorite","إزالة من المفضلة","Remover favorito","Quitar favorito","Ondoa kipendwa"),
        "share" to listOf("Partager","Share","مشاركة","Compartilhar","Compartir","Shiriki"),
        "safe" to listOf("Postuler est gratuit. Ne versez aucun frais de recrutement.","Applying is free. Never pay recruitment fees.","التقديم مجاني. لا تدفع رسوم التوظيف.","Candidatar-se é gratuito. Não pague taxas de recrutamento.","Postular es gratis. No pagues tasas de contratación.","Kuomba kazi ni bure. Usilipe ada za kuajiriwa."))
    fun text(key:String,lang:String)=rows[key]?.get(languages.indexOf(lang).coerceAtLeast(0))?:NativeJobsCopy.text(key,lang)
}
@Composable internal fun NativeJobDetailScreen(data:NativeJobDetailData,lang:String,onFull:()->Unit,onBack:()->Unit,modifier:Modifier=Modifier,onAction:(String)->Unit={}){
    LaunchedEffect(data.offer.id,data.offer.source) {
        if(data.offer.source=="recruiter" && data.offer.expired!=true){
            withFrameNanos { }
            withFrameNanos { }
            onAction("detailRendered")
        }
    }
    fun label(k:String)=NativeJobDetailCopy.text(k,lang)
    CompositionLocalProvider(LocalLayoutDirection provides if(lang=="ar") LayoutDirection.Rtl else LayoutDirection.Ltr){
        LazyColumn(modifier.fillMaxSize().testTag("native-job-detail").padding(horizontal=alphaContentGutter()),verticalArrangement=Arrangement.spacedBy(12.dp),contentPadding=PaddingValues(vertical=16.dp)){
            item{
                OutlinedButton(onClick=onBack,modifier=Modifier.heightIn(min=48.dp)){Text(NativeTalentCopy.text("Emplois",lang))}
                Text(label("detail"),style=MaterialTheme.typography.labelLarge)
                Text(data.offer.title,Modifier.semantics{heading()},style=MaterialTheme.typography.headlineMedium)
                data.offer.company?.let{Text(it,style=MaterialTheme.typography.titleMedium)}
                if(data.offer.expired==true)Text(label("expired"),color=MaterialTheme.colorScheme.error)
                val english = lang=="en"
                when(data.directState) {
                    "READY" -> {
                        Text("CV · "+data.directFile+" · "+data.directVersion.take(10))
                        Text(if(english)"This PDF will be sent to the recruiter for this position." else "Ce PDF sera transmis au recruteur de cette offre.")
                        Button(onClick={onAction("detailDirect")}, modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("direct-apply")){
                            Text(if(english)"Apply in one click" else "Postuler en un clic")
                        }
                    }
                    "SENDING" -> LinearProgressIndicator(Modifier.fillMaxWidth())
                    "RECEIVED" -> Text((if(english)"Application received · " else "Candidature reçue · ")+data.receipt)
                    "EXISTING" -> Text(if(english)"An application already exists. Check your applications." else "Un dossier existe déjà. Consultez vos candidatures.")
                    "QUOTA" -> Text(if(english)"Weekly application limit reached." else "Quota hebdomadaire atteint.")
                    "CV_REQUIRED" -> Text(if(english)"Add your PDF in My CVs." else "Ajoutez votre PDF dans Mes CV.")
                    "STALE","CLOSED" -> Text(if(english)"Reopen this job to check availability." else "Rouvrez cette offre pour vérifier sa disponibilité.")
                    "UNCONFIRMED" -> Text(if(english)"No confirmation. Check your applications before retrying." else "Envoi non confirmé. Vérifiez vos candidatures avant de réessayer.")
                }
                if(data.canApply && data.directState !in setOf("SENDING","RECEIVED"))Button(onClick={onAction("detailApply")},enabled=NativeJobDetailContract.permits(data,"detailApply"),modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-job-detail-apply")){Text(label("apply"))}
                if(data.saved!=null)OutlinedButton(onClick={onAction("detailFavorite")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-job-detail-favorite")){Text(label(if(data.saved) "unsave" else "save"))}
                if(data.canShare)OutlinedButton(onClick={onAction("detailShare")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-job-detail-share")){Text(label("share"))}
                OutlinedButton(onClick=onFull,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-job-detail-full")){Text(label("full"))}
            }
            if(data.facts.isNotEmpty())item{AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp)){data.facts.forEach{Text(it)}}}}
            item{AlphaImmersiveCard(Modifier.fillMaxWidth()){
                Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
                    Text(label("match"),Modifier.semantics{heading()},style=MaterialTheme.typography.titleMedium)
                    Text(NativeTalentHomeContract.percent(data.offer.match),style=MaterialTheme.typography.headlineLarge)
                    if(data.offer.match==null)Text(label("unknown"))
                    else AlphaMetricProgress(data.offer.match.coerceIn(0,100)/100f)
                    data.confidence?.let{Text(label("confidence")+" : "+NativeTalentHomeContract.percent(it))}
                    data.criteria.forEach{criterion->Text(criterion.title,style=MaterialTheme.typography.titleSmall);Text(label(criterion.status)+" · "+NativeTalentHomeContract.percent(criterion.score))}
                }
            }}
            if(!data.companyDescription.isNullOrBlank())item{AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp)){Text(label("company"),Modifier.semantics{heading()},style=MaterialTheme.typography.titleMedium);Text(data.companyDescription)}}}
            items(data.sections,key={it.key}){section->
                AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
                    Text(section.title,Modifier.semantics{heading()},style=MaterialTheme.typography.titleMedium)
                    section.items.forEachIndexed{i,line->Text(when(section.kind){"steps"->"${i+1}. $line";"bullets"->"• $line";else->line})}
                }}
            }
            data.deadline?.let{date->item{Text(label("deadline")+" : "+date)}}
            if(data.truncated)item{Text(label("partial"))}
            item{Text(label("safe"));OutlinedButton(onClick=onFull,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("full"))}}
        }
    }
}

/** Review overview only: letter, CV content, recipient address and final submission remain in Web. */
internal data class NativeApplicationReviewData(val id:String,val title:String,val company:String?,val status:String,val channel:String,val hasLetter:Boolean,val hasCv:Boolean,val hasRecipient:Boolean)
internal object NativeApplicationReviewContract {
    fun route(id:String):String?=if(id.matches(Regex("[A-Za-z0-9_-]{1,160}")))"/applications/review/"+id else null
    fun parse(o:org.json.JSONObject):NativeApplicationReviewData?=runCatching{
        require(o.keys().asSequence().all{it in setOf("id","title","company","status","channel","hasLetter","hasCv","hasRecipient")})
        fun text(k:String,max:Int):String{val v=o.get(k);require(v is String&&v.length<=max&&v.none{it.isISOControl()});return v}
        fun flag(k:String):Boolean{val v=o.get(k);require(v is Boolean);return v}
        val id=text("id",160);require(route(id)!=null)
        val status=text("status",32);require(status.matches(Regex("[A-Z_]{1,32}")))
        NativeApplicationReviewData(id,text("title",240).also{require(it.isNotBlank())},if(o.isNull("company"))null else text("company",180),status,text("channel",32),flag("hasLetter"),flag("hasCv"),flag("hasRecipient"))
    }.getOrNull()
}
@Composable internal fun NativeApplicationReviewScreen(data:NativeApplicationReviewData,lang:String,onFull:()->Unit,modifier:Modifier=Modifier){
    val en=lang=="en"
    fun label(fr:String,english:String)=if(en)english else fr
    LazyColumn(modifier.fillMaxSize().testTag("native-application-review").padding(16.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
        item{Text(label("Revue de candidature","Application review"),Modifier.semantics{heading()},style=MaterialTheme.typography.headlineMedium)}
        item{Text(data.title,style=MaterialTheme.typography.titleLarge);data.company?.let{Text(it)}}
        item{AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Text(when(data.status){"PREPARED","USER_REVIEW"->label("À relire avant envoi","Review before sending");"SUBMITTING"->label("En cours de traitement","Processing");"SUBMITTED"->label("Envoi confirmé","Submission confirmed");else->label("Statut à consulter","Check status")},style=MaterialTheme.typography.titleMedium)
            listOf(label("Lettre","Letter") to data.hasLetter,label("CV","CV") to data.hasCv,label("Destinataire","Recipient") to data.hasRecipient).forEach{(name,present)->Text(name+" · "+if(present)label("Disponible","Available") else label("À vérifier","Check required"))}
        }}}
        item{Text(label("Relisez les documents et confirmez vous-même dans la revue complète. Aucun envoi depuis cet aperçu.","Read the documents and confirm in the full review. This preview never submits."))}
        item{Button(onClick=onFull,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-review-full")){Text(label("Ouvrir la revue complète","Open full review"))}}
    }
}

/** Recorded milestones only; no invented historical stages or mutation actions. */
internal data class NativeApplicationTimelineData(val id:String,val title:String,val company:String?,val status:String,val createdAt:String?,val submittedAt:String?,val viewedAt:String?,val interviewAt:String?,val statusSource:String?=null,val catalog:NativeApplicationCatalog?=null)
internal object NativeApplicationTimelineContract {
    fun parseDate(value:String):java.util.Date {
        require(Regex("[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{3}Z").matches(value))
        val parser=java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",java.util.Locale.ROOT).apply{isLenient=false;timeZone=java.util.TimeZone.getTimeZone("UTC")}
        return requireNotNull(parser.parse(value))
    }
    fun parse(o:org.json.JSONObject):NativeApplicationTimelineData?=runCatching{
        if(o.optString("kind")=="catalog")return@runCatching NativeApplicationTimelineData("catalog","",null,"",null,null,null,null,catalog=requireNotNull(NativeApplicationCatalogContract.parse(o)))
        require(o.keys().asSequence().all{it in setOf("id","title","company","status","createdAt","submittedAt","viewedAt","interviewAt","statusSource")})
        fun text(k:String,max:Int):String?{val v=o.opt(k);if(v==null||v==org.json.JSONObject.NULL)return null;require(v is String&&v.length<=max&&v.none{it.isISOControl()});return v}
        fun date(k:String):String?=text(k,40)?.also{parseDate(it)}
        val id=requireNotNull(text("id",160));require(NativeApplicationReviewContract.route(id)!=null)
        val status=requireNotNull(text("status",32));require(status.matches(Regex("[A-Z_]{1,32}")))
        NativeApplicationTimelineData(id,requireNotNull(text("title",240)).also{require(it.isNotBlank())},text("company",180),status,date("createdAt"),date("submittedAt"),date("viewedAt"),date("interviewAt"),text("statusSource",32)?.also{require(it in setOf("CANDIDATE","RECRUITER"))})
    }.getOrNull()
    fun permits(data:NativeApplicationTimelineData,action:String,value:String):Boolean {
        if(data.statusSource!="CANDIDATE")return false
        return when(action){
            "timelineProof"->data.status=="DISCOVERED"&&value.length in 1..2048&&runCatching{val u=java.net.URI(value);u.scheme in setOf("https","http")&&u.host!=null&&u.userInfo==null}.getOrDefault(false)
            "timelineInterview"->data.status in setOf("SUBMITTED","ACKNOWLEDGED")&&runCatching{parseDate(value);true}.getOrDefault(false)
            "timelineDecision"->data.status in setOf("SUBMITTED","ACKNOWLEDGED","INTERVIEW")&&value in setOf("OFFER","REJECTED")
            else->false
        }
    }
    fun milestones(data:NativeApplicationTimelineData)=listOf("created" to data.createdAt,"submitted" to data.submittedAt,"viewed" to data.viewedAt).mapNotNull{(key,value)->value?.let{key to parseDate(it)}}.sortedBy{it.second}
}
@Composable internal fun NativeApplicationTimelineScreen(data:NativeApplicationTimelineData,lang:String,onFull:()->Unit,modifier:Modifier=Modifier,onReview:()->Unit={},onAction:(String,String)->Unit={_,_->}){
    val en=lang=="en"
    fun label(fr:String,english:String)=if(en)english else fr
    fun format(value:java.util.Date)=java.text.DateFormat.getDateTimeInstance(java.text.DateFormat.MEDIUM,java.text.DateFormat.SHORT,if(en)java.util.Locale.UK else java.util.Locale.FRANCE).format(value)
    data.catalog?.let{NativeApplicationCatalogScreen(it,lang,onAction);return}
    val events=NativeApplicationTimelineContract.milestones(data)
    var action by remember(data.id){mutableStateOf<String?>(null)}
    var input by remember(data.id){mutableStateOf("")}
    var confirmed by remember(data.id){mutableStateOf(false)}
    fun select(next:String){action=next;input="";confirmed=false}
    val candidate=data.statusSource=="CANDIDATE"
    if(action!=null)Dialog(onDismissRequest={action=null;input="";confirmed=false},properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn,dismissOnClickOutside=false)){
        Surface(shape=MaterialTheme.shapes.large,color=MaterialTheme.colorScheme.surface){Column(Modifier.padding(20.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
            Text(label("Confirmer la mise à jour","Confirm update"),style=MaterialTheme.typography.titleLarge)
            when(action){
                "timelineProof"->OutlinedTextField(input,{input=it.take(2048);confirmed=false},label={Text(label("Lien de preuve","Proof URL"))},singleLine=true)
                "timelineInterview"->OutlinedTextField(input,{input=it.take(10);confirmed=false},label={Text("AAAA-MM-JJ / YYYY-MM-DD")},singleLine=true)
                "timelineDecision"->{Row{RadioButton(input=="OFFER",{input="OFFER";confirmed=false});Text(label("Acceptée","Accepted"))};Row{RadioButton(input=="REJECTED",{input="REJECTED";confirmed=false});Text(label("Refusée","Rejected"))}}
            }
            val value=if(action=="timelineInterview")input+"T00:00:00.000Z" else input.trim()
            Row(verticalAlignment=androidx.compose.ui.Alignment.CenterVertically){Checkbox(confirmed,{confirmed=it});Text(label("Je confirme cette déclaration.","I confirm this declaration."))}
            Button(onClick={val selected=action?:return@Button;if(confirmed&&NativeApplicationTimelineContract.permits(data,selected,value)){action=null;onAction(selected,value);input=""}},enabled=confirmed&&NativeApplicationTimelineContract.permits(data,action.orEmpty(),value),modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("Enregistrer","Save"))}
            TextButton(onClick={action=null;input="";confirmed=false},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("Annuler","Cancel"))}
        }}
    }
    LazyColumn(modifier.fillMaxSize().testTag("native-application-timeline").padding(horizontal=alphaContentGutter()),verticalArrangement=Arrangement.spacedBy(12.dp),contentPadding=PaddingValues(vertical=16.dp)){
        item{Text(label("Suivi de candidature","Application tracking"),Modifier.semantics{heading()},style=MaterialTheme.typography.headlineMedium);Text(data.title,style=MaterialTheme.typography.titleLarge);data.company?.let{Text(it)}}
        item{AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Text(label("Statut actuel enregistré","Current recorded status"),style=MaterialTheme.typography.titleMedium)
            Text(when(data.status){"DISCOVERED"->label("Brouillon","Draft");"PREPARED"->label("Préparée","Prepared");"USER_REVIEW"->label("À relire","To review");"SUBMITTING"->label("En cours d’envoi","Sending");"SUBMITTED"->label("Envoyée","Submitted");"ACKNOWLEDGED"->label("Consultée","Viewed");"INTERVIEW"->label("Entretien","Interview");"OFFER"->label("Acceptée","Accepted");"REJECTED"->label("Refusée","Rejected");else->label("Statut à consulter","Check status")})
        }}}
        item{Text(label("Jalons enregistrés","Recorded milestones"),Modifier.semantics{heading()},style=MaterialTheme.typography.titleMedium)}
        if(events.isEmpty())item{Text(label("Aucune date enregistrée","No recorded dates"))}
        items(events,key={it.first}){event->AlphaImmersiveCard(Modifier.fillMaxWidth()){Row(Modifier.padding(16.dp),horizontalArrangement=Arrangement.spacedBy(12.dp)){Text("•",color=MaterialTheme.colorScheme.primary);Column{Text(when(event.first){"created"->label("Créée","Created");"submitted"->label("Envoyée","Submitted");else->label("Consultée","Viewed")},style=MaterialTheme.typography.titleSmall);Text(format(event.second))}}}}
        data.interviewAt?.let{value->item{AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp)){Text(label("Entretien planifié","Scheduled interview"),style=MaterialTheme.typography.titleMedium);Text(format(NativeApplicationTimelineContract.parseDate(value)))}}}}
        if(candidate&&data.status in setOf("DISCOVERED","SUBMITTED","ACKNOWLEDGED","INTERVIEW"))item{AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            if(data.status=="DISCOVERED")OutlinedButton(onClick={select("timelineProof")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("Joindre une preuve","Attach proof"))}
            if(data.status in setOf("SUBMITTED","ACKNOWLEDGED"))OutlinedButton(onClick={select("timelineInterview")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("Déclarer un entretien","Record interview"))}
            if(data.status in setOf("SUBMITTED","ACKNOWLEDGED","INTERVIEW"))OutlinedButton(onClick={select("timelineDecision")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("Déclarer un résultat","Record result"))}
        }}}
        item{if(data.status in setOf("PREPARED","USER_REVIEW"))OutlinedButton(onClick=onReview,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-timeline-review")){Text(label("Relire la candidature","Review application"))};Text(label("Les dates manquantes ne sont pas estimées.","Missing dates are not inferred."));Button(onClick=onFull,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-timeline-full")){Text(label("Retour au suivi complet","Back to full tracking"))}}
    }
}

/** Explicit, separate private editor. Memory only; never persisted or sent by native code. */
internal data class NativeApplicationEditorData(val review:NativeApplicationReviewData,val letter:String,val cv:String,val recipient:String,val subject:String,val eligible:Boolean)
internal object NativeApplicationEditorContract {
    fun validLetter(value:String)=value.length in 1..30000&&value.isNotBlank()&&value.none{it.isISOControl()&&it!='\n'&&it!='\r'&&it!='\t'}
    fun parse(o:org.json.JSONObject):NativeApplicationEditorData?=runCatching{
        require(o.keys().asSequence().all{it in setOf("review","letter","cv","recipient","subject","eligible")})
        val review=requireNotNull(NativeApplicationReviewContract.parse(o.getJSONObject("review")))
        fun privateText(k:String,max:Int):String{val v=o.get(k);require(v is String&&v.length<=max&&v.none{it.isISOControl()&&it!='\n'&&it!='\r'&&it!='\t'});return v}
        val eligible=o.get("eligible");require(eligible is Boolean)
        NativeApplicationEditorData(review,privateText("letter",30000),privateText("cv",120000),privateText("recipient",254),privateText("subject",1000),eligible)
    }.getOrNull()
    fun canConfirm(data:NativeApplicationEditorData,letter:String)=data.eligible&&data.review.status in setOf("PREPARED","USER_REVIEW")&&data.review.channel=="EMAIL"&&data.review.hasCv&&data.review.hasRecipient&&data.cv.isNotBlank()&&data.cv.trim()!="CV non disponible."&&data.recipient.isNotBlank()&&validLetter(letter)
}
@Composable internal fun NativeApplicationEditorScreen(data:NativeApplicationEditorData,lang:String,onAction:(String,String)->Unit){
    val en=lang=="en"
    fun label(fr:String,english:String)=if(en)english else fr
    var letter by remember(data.review.id){mutableStateOf(data.letter)}
    var checked by remember(data.review.id){mutableStateOf(false)}
    var showCv by remember(data.review.id){mutableStateOf(false)}
    var busy by remember(data.review.id){mutableStateOf(false)}
    val editable=data.review.status in setOf("PREPARED","USER_REVIEW")
    Dialog(onDismissRequest={if(!busy)onAction("web","")},properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn,usePlatformDefaultWidth=false,dismissOnClickOutside=false)){
        Surface(Modifier.fillMaxSize(),color=MaterialTheme.colorScheme.background){
            LazyColumn(Modifier.fillMaxSize().testTag("native-review-editor").padding(16.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
                item{Text(label("Relire ma candidature","Review my application"),Modifier.semantics{heading()},style=MaterialTheme.typography.headlineMedium);Text(data.review.title);data.review.company?.let{Text(it)}}
                item{Text(label("Destinataire","Recipient"),style=MaterialTheme.typography.titleSmall);Text(data.recipient.ifBlank{label("Non disponible","Unavailable")});Text(label("Objet","Subject"),style=MaterialTheme.typography.titleSmall);Text(data.subject)}
                item{OutlinedTextField(value=letter,onValueChange={if(it.length<=30000){letter=it;checked=false}},modifier=Modifier.fillMaxWidth().testTag("native-review-letter"),label={Text(label("Lettre de candidature","Application letter"))},enabled=editable&&!busy,minLines=5)}
                item{OutlinedButton(onClick={showCv=!showCv;checked=false},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(if(showCv)label("Masquer le CV","Hide CV")else label("Relire le CV","Read CV"))}}
                if(showCv)item{Text(data.cv.ifBlank{label("CV non disponible","CV unavailable")})}
                item{Row(Modifier.fillMaxWidth(),verticalAlignment=androidx.compose.ui.Alignment.CenterVertically){Checkbox(checked=checked,onCheckedChange={checked=it},enabled=editable&&!busy,modifier=Modifier.testTag("native-review-consent"));Text(label("J’ai relu la lettre, le CV et le destinataire.","I have reviewed the letter, CV and recipient."))}}
                item{Button(onClick={if(checked&&NativeApplicationEditorContract.canConfirm(data,letter)&&!busy){busy=true;onAction("reviewConfirm",letter)}},enabled=checked&&NativeApplicationEditorContract.canConfirm(data,letter)&&!busy,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-review-confirm")){Text(label("Confirmer et envoyer","Confirm and send"))}}
                item{OutlinedButton(onClick={if(!busy){busy=true;onAction("reviewDraft",letter)}},enabled=editable&&!busy&&(letter.isEmpty()||NativeApplicationEditorContract.validLetter(letter)),modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("Reprendre la lettre dans la revue complète","Continue editing in full review"))}}
                item{TextButton(onClick={if(!busy)onAction("web","")},enabled=!busy,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("Fermer sans conserver les modifications","Close without keeping edits"))}}
            }
        }
    }
}

/** CV navigation hub: never transfers private documents, storage paths, payment IDs or scores. */
internal object NativeCvHubContract {
    val actions=setOf("web","cvStudio","cvOriginal","cvEditSave","cvEditPreview")
    val limits=linkedMapOf("fullName" to 200,"headline" to 250,"email" to 254,"phone" to 40,"summary" to 5000,"skills" to 5000,"experience" to 12000,"education" to 8000)
    fun draft(raw:org.json.JSONObject):Map<String,String>?=runCatching{
        require(raw.keys().asSequence().toSet()==limits.keys)
        limits.mapValues{(key,max)->(raw.get(key) as String).also{v->require(v.length<=max&&v.none{it.isISOControl()&&it !in listOf('\n','\r','\t')})}}
    }.getOrNull()
    fun valid(snapshot:org.json.JSONObject)=snapshot.length()==0||snapshot.keys().asSequence().toSet()==setOf("draft")&&snapshot.optJSONObject("draft")?.let{draft(it)!=null}==true
    fun permits(action:String,value:String,current:Map<String,String>?):Boolean=when(action){
        "cvImportBegin","cvImportChunk","cvImportSubmit"->current!=null&&NativeCvImportContract.valid(action,value)
        "cvEditSave","cvEditPreview"->current!=null&&value.length<=120000&&runCatching{draft(org.json.JSONObject(value))!=null}.getOrDefault(false)
        else->action in actions&&value.isEmpty()
    }
}
@Composable internal fun NativeCvHubScreen(lang:String,onAction:(String)->Unit,modifier:Modifier=Modifier,draft:Map<String,String>?=null,onEdit:(String,String)->Unit={_,_->}){
    val en=lang=="en"
    fun label(fr:String,english:String)=if(en)english else fr
    val edited=remember(draft){mutableStateMapOf<String,String>().apply{draft?.let{putAll(it)}}}
    var confirm by remember(draft){mutableStateOf(false)}
    var localPreview by remember(draft){mutableStateOf<Map<String,String>?>(null)}
    localPreview?.let{NativeCvLocalPreview(it,lang){localPreview=null}}
    fun send(action:String){val json=org.json.JSONObject(edited.toMap()).toString();if(NativeCvHubContract.permits(action,json,draft))onEdit(action,json)}
    val labels=mapOf("fullName" to label("Nom complet","Full name"),"headline" to label("Titre professionnel","Professional headline"),"email" to "Email","phone" to label("Téléphone","Phone"),"summary" to label("Résumé professionnel","Professional summary"),"skills" to label("Compétences","Skills"),"experience" to label("Expériences professionnelles","Work experience"),"education" to label("Formation / certifications","Education / certifications"))
    LazyColumn(modifier.fillMaxSize().testTag("native-cv-hub").padding(horizontal=alphaContentGutter()),verticalArrangement=Arrangement.spacedBy(12.dp),contentPadding=PaddingValues(vertical=16.dp)){
        item{Text(label("CV et documents","CV and documents"),Modifier.semantics{heading()},style=MaterialTheme.typography.headlineMedium)}
        if(draft!=null){
            item{NativeCvImportCard(lang,onEdit)}
            items(NativeCvHubContract.limits.keys.toList(),key={it}){key->OutlinedTextField(edited[key].orEmpty(),{edited[key]=it.take(NativeCvHubContract.limits.getValue(key));confirm=false},label={Text(labels.getValue(key))},modifier=Modifier.fillMaxWidth().testTag("native-cv-field-"+key),singleLine=key in setOf("fullName","headline","email","phone"),minLines=if(key in setOf("summary","skills","experience","education"))3 else 1)}
            item{Text(label("Les champs édités restent dans cette session. Le profil et les compétences sont synchronisés à l’enregistrement.","Edited fields stay in this session. Profile and skills are synchronized when saved."));Row(verticalAlignment=androidx.compose.ui.Alignment.CenterVertically){Checkbox(confirm,{confirm=it});Text(label("Je confirme les modifications.","I confirm the changes."))};Button(onClick={send("cvEditSave")},enabled=confirm,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-cv-save")){Text(label("Enregistrer","Save"))};OutlinedButton(onClick={localPreview=NativeCvHubContract.draft(org.json.JSONObject(edited.toMap()))},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-cv-local-preview")){Text(label("Aperçu natif du brouillon","Native draft preview"))};OutlinedButton(onClick={send("cvEditPreview")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("Voir le CV officiel","Preview official CV"))}}
        }
        item{AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Text(label("Mon espace CV","My CV workspace"),style=MaterialTheme.typography.titleLarge)
            Text(label("Importer, modifier, prévisualiser et exporter avec les droits de votre compte.","Import, edit, preview and export using your account permissions."))
            Button(onClick={onAction("web")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-cv-workspace")){Text(label("Ouvrir mes CV","Open my CVs"))}
        }}}
        item{AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Text(label("Atelier CV","CV studio"),style=MaterialTheme.typography.titleLarge)
            Text(label("Versions professionnelle et ATS.","Professional and ATS versions."))
            OutlinedButton(onClick={onAction("cvStudio")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("Ouvrir l’atelier","Open studio"))}
        }}}
        item{AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Text(label("Document original","Original document"),style=MaterialTheme.typography.titleLarge)
            Text(label("Consulter le PDF original s’il est disponible.","View the original PDF if available."))
            OutlinedButton(onClick={onAction("cvOriginal")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-cv-original")){Text(label("Consulter le document original","View original document"))}
        }}}
    }
}

/** Owner-bound Career Journey summary: projection of the existing server response, no new scoring. */
internal data class NativeJourneyMission(val id:String,val title:String,val objective:String?,val status:String,val progress:Int?)
internal data class NativeJourneyGoal(val id:String,val title:String,val description:String?)
internal data class NativeJourneyRecommendation(val id:String,val title:String,val rationale:String?,val type:String?,val alternatives:List<String>)
internal data class NativeJourneyReview(val id:String,val summary:String,val frequency:String?,val periodStart:String?,val periodEnd:String?,val completed:Int?,val pending:Int?)
internal data class NativeCareerJourneyData(val readiness:Int?,val gaps:Int?,val missions:Int?,val goals:Int?,val followUp:Boolean?,val nextAction:String?,val missionRows:List<NativeJourneyMission> = emptyList(),val goalRows:List<NativeJourneyGoal> = emptyList(),val partial:Boolean=false,val recommendationRows:List<NativeJourneyRecommendation> = emptyList(),val reviewRows:List<NativeJourneyReview> = emptyList(),val reviewFrequency:String?=null,val canPeriodicReview:Boolean?=null,val evidenceRows:List<NativeJourneyEvidence> = emptyList(),val scenarioRows:List<NativeJourneyScenario> = emptyList(),val missingData:List<String> = emptyList(),val screenState:String="ready",val recoveryState:String?=null,val canRetryEvidence:Boolean=false)
internal object NativeCareerJourneyContract {
    val actions=setOf("web","careerOs","careerGps","careerGap","careerReadiness","careerRadar","refresh","journeyRecoveryDismiss","journeyRecoveryRetry")
    fun empty(state:String)=NativeCareerJourneyData(null,null,null,null,null,null,screenState=state)
    fun canDismissRecovery(data:NativeCareerJourneyData)=data.screenState=="recovery"&&data.recoveryState in setOf("rejected","uncertain")
    fun permitsAction(data:NativeCareerJourneyData,action:String)=when(data.screenState){"ready"->action in actions&&action !in setOf("journeyRecoveryDismiss","journeyRecoveryRetry");"recovery"->when(action){
            "web","refresh"->true
            "journeyRecoveryDismiss"->canDismissRecovery(data)
            "journeyRecoveryRetry"->canDismissRecovery(data)&&data.canRetryEvidence
            else->false
        }; "loading"->action=="web";else->action in setOf("web","refresh")}
    val transitions=mapOf("ACCEPT" to setOf("PROPOSED","DEFERRED"),"REFUSE" to setOf("PROPOSED","DEFERRED"),"DEFER" to setOf("PROPOSED","ACCEPTED","IN_PROGRESS"),"COMPLETE" to setOf("IN_PROGRESS","ACCEPTED"),"ABANDON" to setOf("ACCEPTED","IN_PROGRESS","DEFERRED"))
    fun allowed(status:String)=transitions.filterValues{status in it}.keys
    fun validText(v:String,max:Int)=v.isNotBlank()&&v.length<=max&&v.none{it.isISOControl()&&it!='\n'&&it!='\r'&&it!='\t'}
    fun parse(o:org.json.JSONObject):NativeCareerJourneyData?=runCatching{
        if(o.has("state")){
            val state=o.get("state") as String;require(state in setOf("loading","error","recovery"))
            if(state!="recovery"){require(o.keys().asSequence().toSet()==setOf("state"));return@runCatching empty(state)}
            require(o.keys().asSequence().toSet()==setOf("state","recoveryState","canRetryEvidence"))
            val recovery=o.get("recoveryState") as String;require(recovery in setOf("pending","rejected","uncertain"));val retry=o.get("canRetryEvidence") as Boolean
            return@runCatching empty(state).copy(recoveryState=recovery,canRetryEvidence=retry&&recovery!="pending")
        }
        require(o.keys().asSequence().all{it in setOf("readiness","gaps","missions","goals","followUp","nextAction","missionRows","goalRows","partial","recommendationRows","reviewRows","reviewFrequency","canPeriodicReview","evidenceRows","scenarioRows","missingData")})
        fun count(key:String,max:Int):Int?{val v=o.opt(key);if(v==null||v==org.json.JSONObject.NULL)return null;require(v is Number&&v.toDouble()==v.toInt().toDouble()&&v.toInt() in 0..max);return v.toInt()}
        val follow=o.opt("followUp");require(follow==null||follow==org.json.JSONObject.NULL||follow is Boolean)
        val next=o.opt("nextAction");require(next==null||next==org.json.JSONObject.NULL||next is String&&next.length<=1000&&next.none{it.isISOControl()})
        fun rows(k:String):List<org.json.JSONObject>{val a=o.optJSONArray(k)?:return emptyList();require(a.length()<=20);return (0 until a.length()).map{a.getJSONObject(it)}}
        fun txt(row:org.json.JSONObject,k:String,max:Int):String?{val v=row.opt(k);if(v==null||v==org.json.JSONObject.NULL)return null;require(v is String&&v.length<=max&&v.none{it.isISOControl()});return v}
        fun id(row:org.json.JSONObject)=requireNotNull(txt(row,"id",160)).also{require(it.matches(Regex("[A-Za-z0-9_-]{1,160}")))}
        val missions=rows("missionRows").map{row->
            require(row.keys().asSequence().all{it in setOf("id","title","objective","status","progress")})
            val title=requireNotNull(txt(row,"title",240));require(title.isNotBlank())
            val status=requireNotNull(txt(row,"status",32));require(status.matches(Regex("[A-Z_]{1,32}")))
            val p=row.opt("progress");val progress=if(p==null||p==org.json.JSONObject.NULL)null else {require(p is Number&&p.toDouble()==p.toInt().toDouble()&&p.toInt() in 0..100);p.toInt()}
            NativeJourneyMission(id(row),title,txt(row,"objective",600),status,progress)
        }
        val goals=rows("goalRows").map{row->
            require(row.keys().asSequence().all{it in setOf("id","title","description")})
            val title=requireNotNull(txt(row,"title",240));require(title.isNotBlank());NativeJourneyGoal(id(row),title,txt(row,"description",600))
        }
        require(missions.map{it.id}.distinct().size==missions.size&&goals.map{it.id}.distinct().size==goals.size)
        val recommendations=rows("recommendationRows").also{require(it.size<=10)}.map{row->
            require(row.keys().asSequence().all{it in setOf("id","title","rationale","type","alternatives")})
            val title=requireNotNull(txt(row,"title",240));require(title.isNotBlank())
            val a=row.getJSONArray("alternatives");require(a.length()<=3)
            val alternatives=(0 until a.length()).map{i->a.get(i).let{require(it is String&&it.isNotBlank()&&it.length<=240&&it.none{ch->ch.isISOControl()});it}}
            NativeJourneyRecommendation(id(row),title,txt(row,"rationale",1000),txt(row,"type",40),alternatives)
        }
        fun reviewCount(row:org.json.JSONObject,k:String):Int?{val v=row.opt(k);if(v==null||v==org.json.JSONObject.NULL)return null;require(v is Number&&v.toDouble()==v.toInt().toDouble()&&v.toInt() in 0..10000);return v.toInt()}
        val frequencies=setOf("OFF","WEEKLY","MONTHLY")
        val reviews=rows("reviewRows").also{require(it.size<=5)}.map{row->
            require(row.keys().asSequence().all{it in setOf("id","summary","frequency","periodStart","periodEnd","completed","pending")})
            val summary=requireNotNull(txt(row,"summary",1000));require(summary.isNotBlank())
            fun day(k:String)=txt(row,k,10)?.also{require(it.matches(Regex("[0-9]{4}-[0-9]{2}-[0-9]{2}")));NativeApplicationTimelineContract.parseDate(it+"T00:00:00.000Z")}
            NativeJourneyReview(id(row),summary,txt(row,"frequency",16)?.also{require(it in frequencies)},day("periodStart"),day("periodEnd"),reviewCount(row,"completed"),reviewCount(row,"pending"))
        }
        require(recommendations.map{it.id}.distinct().size==recommendations.size&&reviews.map{it.id}.distinct().size==reviews.size)
        val canReview=o.opt("canPeriodicReview");require(canReview==null||canReview==org.json.JSONObject.NULL||canReview is Boolean)
        val frequency=txt(o,"reviewFrequency",16)?.also{require(it in frequencies)}
        val extra=NativeJourneyDetailsContract.parse(o)
        NativeCareerJourneyData(count("readiness",100),count("gaps",10000),count("missions",10000),count("goals",10000),follow as? Boolean,next as? String,missions,goals,o.optBoolean("partial",false),recommendations,reviews,frequency,canReview as? Boolean,extra.evidence,extra.scenarios,extra.missing)
    }.getOrNull()
    fun permits(data:NativeCareerJourneyData,raw:String):Boolean=runCatching{
        require(data.screenState=="ready"&&raw.length<=6000);val o=org.json.JSONObject(raw);val action=o.getString("action")
        when(action){
            "CREATE_GOAL"->o.keys().asSequence().all{it in setOf("action","title","description")}&&validText(o.getString("title"),240)&&o.optString("description").length<=2000
            "CREATE_MISSION"->o.keys().asSequence().all{it in setOf("action","title","objective")}&&validText(o.getString("title"),240)&&validText(o.getString("objective"),2000)
            "UPDATE_MISSION"->o.keys().asSequence().all{it in setOf("action","missionId","missionAction","expectedStatus")}&&data.missionRows.any{it.id==o.getString("missionId")&&it.status==o.getString("expectedStatus")&&o.getString("missionAction") in allowed(it.status)}
            "ADD_EVIDENCE"->o.keys().asSequence().all{it in setOf("action","missionId","title","description","metric","value","unit")}&&data.missionRows.any{it.id==o.getString("missionId")}&&validText(o.getString("title"),240)&&listOf("description" to 2000,"metric" to 200,"unit" to 30).all{(key,max)->val v=o.getString(key);v.isEmpty()||validText(v,max)}&&run{val v=o.opt("value");(v==org.json.JSONObject.NULL||v is Number&&v.toDouble().isFinite()&&kotlin.math.abs(v.toDouble())<=1e12)&&((v==org.json.JSONObject.NULL&&o.getString("unit").isBlank())||o.getString("metric").isNotBlank())}
            "REASSESS","RECOMMEND"->o.length()==1
            "CREATE_REVIEW"->o.length()==1&&data.canPeriodicReview==true&&data.followUp==true&&data.reviewFrequency in setOf("WEEKLY","MONTHLY")
            "REVIEW_FREQUENCY"->o.length()==2&&data.canPeriodicReview==true&&data.followUp==true&&data.reviewFrequency!=null&&o.getString("reviewFrequency") in setOf("OFF","WEEKLY","MONTHLY")&&o.getString("reviewFrequency")!=data.reviewFrequency
            "FOLLOW_UP"->o.length()==2&&data.followUp!=null&&o.get("consentFollowUp") is Boolean&&o.getBoolean("consentFollowUp")!=data.followUp
            else->false
        }
    }.getOrDefault(false)
}
@Composable internal fun NativeCareerJourneyScreen(data:NativeCareerJourneyData,lang:String,onAction:(String)->Unit,onMutation:(String)->Unit={},onBack:()->Unit={onAction("web")},motion:Boolean=true){
    NativeCareerJourneyContent(data,lang,onAction,onMutation,onBack,motion){dismiss,content->
        NativeCareerBackWindow(motion,dismiss,content)
    }
}
@Composable internal fun NativeCareerJourneyContent(data:NativeCareerJourneyData,lang:String,onAction:(String)->Unit,onMutation:(String)->Unit,onBack:()->Unit={onAction("web")},motion:Boolean=true,container:@Composable (onDismiss:()->Unit,content:@Composable ()->Unit)->Unit){
    val en=lang=="en"
    fun label(fr:String,english:String)=if(en)english else fr
    if(data.screenState!="ready"){NativeJourneyRecoveryScreen(data,lang,onAction,onBack,motion);return}
    var pending by remember { mutableStateOf<org.json.JSONObject?>(null) }
    var pendingDraftForm by remember { mutableStateOf<String?>(null) }
    var form by remember { mutableStateOf<String?>(null) }
    var title by remember { mutableStateOf("") }
    var detail by remember { mutableStateOf("") }
    var evidenceMission by remember { mutableStateOf<String?>(null) }
    var metric by remember { mutableStateOf("") }
    var metricValue by remember { mutableStateOf("") }
    var unit by remember { mutableStateOf("") }
    fun prepare(o:org.json.JSONObject,draftForm:String?=null){pending=o;pendingDraftForm=draftForm}
    fun returnToDraft(){val draft=pendingDraftForm;pending=null;pendingDraftForm=null;if(draft!=null)form=draft}
    fun actionLabel(action:String)=when(action){"ACCEPT"->label("Accepter","Accept");"REFUSE"->label("Refuser","Refuse");"DEFER"->label("Reporter","Defer");"COMPLETE"->label("Terminer","Complete");"ABANDON"->label("Abandonner","Abandon");else->action}
    container({if(pending!=null)returnToDraft() else if(form!=null)form=null else onBack()}){
        Surface(Modifier.fillMaxSize(),color=MaterialTheme.colorScheme.background){
            LazyColumn(Modifier.fillMaxSize().safeDrawingPadding().imePadding().testTag("native-career-journey").padding(horizontal=alphaContentGutter()),verticalArrangement=Arrangement.spacedBy(12.dp),contentPadding=PaddingValues(vertical=16.dp)){
                item{Text("Career Journey 360°",Modifier.semantics{heading()},style=MaterialTheme.typography.headlineMedium);Text(label("Votre progression enregistrée","Your recorded progress"))}
                item{AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
                    Text(label("Préparation","Readiness"),style=MaterialTheme.typography.titleMedium)
                    Text(data.readiness?.let{"$it %"}?:"—",style=MaterialTheme.typography.headlineLarge)
                    data.readiness?.let{AlphaMetricProgress(it/100f)}
                    Text(label("Écarts","Gaps")+" : "+(data.gaps?.toString()?:"—"))
                    Text(label("Missions","Missions")+" : "+(data.missions?.toString()?:"—"))
                    Text(label("Objectifs","Goals")+" : "+(data.goals?.toString()?:"—"))
                    Text(label("Suivi","Follow-up")+" : "+when(data.followUp){true->label("Activé","Enabled");false->label("Désactivé","Disabled");null->"—"})
                }}}
                item{AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp)){Text(label("Prochaine priorité","Next priority"),style=MaterialTheme.typography.titleMedium);Text(data.nextAction?.takeIf{it.isNotBlank()}?:label("Aucune priorité enregistrée","No recorded priority"));if(data.missingData.isNotEmpty()){Text(label("Informations manquantes","Missing information"),style=MaterialTheme.typography.titleSmall);data.missingData.forEach{Text(it)}}}}}
                item{Button(onClick={onAction("web")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-career-full")){Text(label("Ouvrir le parcours complet","Open full journey"))}}
                item{Text(label("Mes objectifs","My goals"),Modifier.semantics{heading()},style=MaterialTheme.typography.titleLarge)}
                items(data.goalRows,key={"goal:"+it.id}){goal->AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp)){Text(goal.title,style=MaterialTheme.typography.titleMedium);goal.description?.let{Text(it)}}}}
                item{OutlinedButton(onClick={form="CREATE_GOAL";title="";detail=""},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-journey-new-goal")){Text(label("Créer un objectif","Create goal"))}}
                item{Text(label("Mes missions","My missions"),Modifier.semantics{heading()},style=MaterialTheme.typography.titleLarge)}
                items(data.missionRows,key={"mission:"+it.id}){mission->AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
                    Text(mission.title,style=MaterialTheme.typography.titleMedium);mission.objective?.let{Text(it)}
                    Text(when(mission.status){"PROPOSED"->label("Proposée","Proposed");"ACCEPTED"->label("Acceptée","Accepted");"IN_PROGRESS"->label("En cours","In progress");"DEFERRED"->label("Reportée","Deferred");"COMPLETED"->label("Terminée","Completed");"ABANDONED"->label("Abandonnée","Abandoned");else->label("Statut inconnu","Unknown status")})
                    Text(mission.progress?.let{"$it %"}?:"—");mission.progress?.let{AlphaMetricProgress(it/100f)}
                    OutlinedButton(onClick={evidenceMission=mission.id;title="";detail="";metric="";metricValue="";unit="";form="ADD_EVIDENCE"},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-journey-evidence-"+mission.id)){Text(label("Déclarer une preuve de terrain","Record field evidence"))}
                    NativeCareerJourneyContract.allowed(mission.status).forEach{action->OutlinedButton(onClick={prepare(org.json.JSONObject().put("action","UPDATE_MISSION").put("missionId",mission.id).put("missionAction",action).put("expectedStatus",mission.status))},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-journey-"+action+"-"+mission.id)){Text(actionLabel(action))}}
                }}}
                item{OutlinedButton(onClick={form="CREATE_MISSION";title="";detail=""},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-journey-new-mission")){Text(label("Créer une mission","Create mission"))}}
                item{Text(label("Recommandations professionnelles","Career recommendations"),Modifier.semantics{heading()},style=MaterialTheme.typography.titleLarge)}
                if(data.recommendationRows.isEmpty())item{Text(label("Aucune recommandation affichée","No recommendations displayed"))}
                items(data.recommendationRows,key={"recommendation:"+it.id}){row->AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
                    Text(row.title,style=MaterialTheme.typography.titleMedium)
                    row.rationale?.let{Text(it)}
                    row.type?.let{Text(it,style=MaterialTheme.typography.labelMedium)}
                    row.alternatives.forEach{Text("• "+it)}
                }}}
                item{OutlinedButton(onClick={prepare(org.json.JSONObject().put("action","RECOMMEND"))},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-journey-recommend")){Text(label("Actualiser les recommandations","Refresh recommendations"))}}
                item{Text(label("Revues périodiques","Periodic reviews"),Modifier.semantics{heading()},style=MaterialTheme.typography.titleLarge)}
                item{AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
                    Text(label("Fréquence enregistrée","Recorded frequency")+" : "+when(data.reviewFrequency){"WEEKLY"->label("Hebdomadaire","Weekly");"MONTHLY"->label("Mensuelle","Monthly");"OFF"->label("Désactivée","Off");else->"—"})
                    if(data.canPeriodicReview!=true)Text(label("Vérifiez les droits de votre formule dans le parcours complet.","Check your plan permissions in the full journey."))
                    else if(data.followUp!=true)Text(label("Le consentement de suivi est nécessaire.","Follow-up consent is required."))
                    else if(data.reviewFrequency!=null){
                        listOf("OFF","WEEKLY","MONTHLY").filter{it!=data.reviewFrequency}.forEach{frequency->OutlinedButton(onClick={prepare(org.json.JSONObject().put("action","REVIEW_FREQUENCY").put("reviewFrequency",frequency))},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(when(frequency){"WEEKLY"->label("Chaque semaine","Weekly");"MONTHLY"->label("Chaque mois","Monthly");else->label("Désactiver les revues","Disable reviews")})}}
                        if(data.reviewFrequency in setOf("WEEKLY","MONTHLY"))Button(onClick={prepare(org.json.JSONObject().put("action","CREATE_REVIEW"))},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-journey-review")){Text(label("Créer une revue maintenant","Create review now"))}
                    }
                }}}
                items(data.reviewRows,key={"review:"+it.id}){row->AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
                    if(row.periodStart!=null&&row.periodEnd!=null)Text(row.periodStart+" — "+row.periodEnd,style=MaterialTheme.typography.labelMedium)
                    Text(row.summary)
                    Text(label("Terminées","Completed")+" : "+(row.completed?.toString()?:"—"))
                    Text(label("En attente","Pending")+" : "+(row.pending?.toString()?:"—"))
                }}}
                item{Text(label("Preuves de terrain","Field evidence"),Modifier.semantics{heading()},style=MaterialTheme.typography.titleLarge)}
                if(data.evidenceRows.isEmpty())item{Text(label("Aucune preuve enregistrée","No recorded evidence"))}
                items(data.evidenceRows,key={"evidence:"+it.id}){row->NativeJourneyEvidenceCard(row,lang)}
                item{Text(label("Parcours alternatifs","Alternative pathways"),Modifier.semantics{heading()},style=MaterialTheme.typography.titleLarge)}
                if(data.scenarioRows.isEmpty())item{Text(label("Aucun scénario enregistré","No recorded scenarios"))}
                items(data.scenarioRows,key={"scenario:"+it.id}){row->AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp)){Text(row.title,style=MaterialTheme.typography.titleMedium);row.targetRole?.let{Text(it)};Text(label("Scénario exploratoire","Exploratory scenario"),style=MaterialTheme.typography.labelMedium)}}}
                item{OutlinedButton(onClick={onAction("refresh")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("Actualiser le parcours","Refresh journey"))}}
                if(data.partial)item{Text(label("Liste partielle : voir le parcours complet.","Partial list: see full journey."))}
                item{OutlinedButton(onClick={prepare(org.json.JSONObject().put("action","REASSESS"))},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("Réévaluer avec J’IA","Reassess with J’IA"))}}
                if(data.followUp!=null)item{OutlinedButton(onClick={prepare(org.json.JSONObject().put("action","FOLLOW_UP").put("consentFollowUp",!data.followUp))},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(if(data.followUp)label("Désactiver le suivi","Disable follow-up")else label("Activer le suivi","Enable follow-up"))}}
                items(listOf("careerOs" to "Career OS","careerGps" to "Career GPS","careerGap" to "Career Gap","careerReadiness" to "Career Readiness","careerRadar" to "Opportunity Radar"),key={it.first}){(action,title)->OutlinedButton(onClick={onAction(action)},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(title)}}
            }
        }
    }
    if(form!=null&&form!="ADD_EVIDENCE")AlertDialog(onDismissRequest={form=null;title="";detail=""},properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn),title={Text(if(form=="CREATE_GOAL")label("Nouvel objectif","New goal")else label("Nouvelle mission","New mission"))},text={Column(verticalArrangement=Arrangement.spacedBy(8.dp)){OutlinedTextField(value=title,onValueChange={title=it.take(240)},label={Text(label("Titre","Title"))},modifier=Modifier.testTag("native-journey-title"));OutlinedTextField(value=detail,onValueChange={detail=it.take(2000)},label={Text(if(form=="CREATE_GOAL")label("Description facultative","Optional description")else label("Objectif","Objective"))},modifier=Modifier.testTag("native-journey-detail"))}},confirmButton={TextButton(enabled=NativeCareerJourneyContract.validText(title,240)&&(form=="CREATE_GOAL"||NativeCareerJourneyContract.validText(detail,2000)),onClick={val kind=form?:return@TextButton;prepare(org.json.JSONObject().put("action",kind).put("title",title.trim()).put(if(kind=="CREATE_GOAL")"description" else "objective",detail.trim()),kind);form=null}){Text(label("Continuer","Continue"))}},dismissButton={TextButton(onClick={form=null;title="";detail=""}){Text(label("Annuler","Cancel"))}})
    if(form=="ADD_EVIDENCE"){
        val numeric=metricValue.trim().replace(',','.').toDoubleOrNull()?.takeIf{it.isFinite()&&kotlin.math.abs(it)<=1e12}
        val payload=org.json.JSONObject().put("action","ADD_EVIDENCE").put("missionId",evidenceMission).put("title",title.trim()).put("description",detail.trim()).put("metric",metric.trim()).put("value",if(metricValue.isBlank())org.json.JSONObject.NULL else numeric?:org.json.JSONObject.NULL).put("unit",unit.trim())
        AlertDialog(onDismissRequest={form=null;evidenceMission=null},properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn),title={Text(label("Déclaration de terrain","Field declaration"))},text={Column(Modifier.heightIn(max=400.dp).verticalScroll(rememberScrollState()),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Text(label("Déclaration personnelle, non vérifiée. Aucun fichier n’est joint.","Personal, unverified declaration. No file attached."))
            OutlinedTextField(title,{title=it.take(240)},label={Text(label("Titre","Title"))},modifier=Modifier.testTag("native-evidence-title"))
            OutlinedTextField(detail,{detail=it.take(2000)},label={Text(label("Description facultative","Optional description"))})
            OutlinedTextField(metric,{metric=it.take(200)},label={Text(label("Métrique facultative","Optional metric"))})
            OutlinedTextField(metricValue,{metricValue=it.take(32)},label={Text(label("Valeur facultative","Optional value"))})
            OutlinedTextField(unit,{unit=it.take(30)},label={Text(label("Unité facultative","Optional unit"))})
        }},confirmButton={TextButton(enabled=(metricValue.isBlank()||numeric!=null&&numeric.isFinite())&&NativeCareerJourneyContract.permits(data,payload.toString()),onClick={prepare(payload,"ADD_EVIDENCE");form=null}){Text(label("Continuer","Continue"))}},dismissButton={TextButton(onClick={form=null;evidenceMission=null;title="";detail="";metric="";metricValue="";unit=""}){Text(label("Annuler","Cancel"))}})
    }
    pending?.let{o->AlertDialog(onDismissRequest={returnToDraft()},properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn),title={Text(label("Confirmer cette action","Confirm this action"))},text={Text(when(o.optString("action")){"UPDATE_MISSION"->actionLabel(o.optString("missionAction"))+" : "+(data.missionRows.find{it.id==o.optString("missionId")}?.title?:"");"CREATE_GOAL","CREATE_MISSION"->o.optString("title");"ADD_EVIDENCE"->label("Enregistrer cette déclaration non vérifiée : ","Record this unverified declaration: ")+o.optString("title");"FOLLOW_UP"->if(o.optBoolean("consentFollowUp"))label("Activer le suivi","Enable follow-up")else label("Désactiver le suivi","Disable follow-up");"RECOMMEND"->label("Actualiser les recommandations selon votre parcours","Refresh recommendations based on your journey");"CREATE_REVIEW"->label("Créer une revue de la période actuelle","Create a review of the current period");"REVIEW_FREQUENCY"->when(o.optString("reviewFrequency")){"WEEKLY"->label("Choisir une fréquence hebdomadaire","Choose weekly frequency");"MONTHLY"->label("Choisir une fréquence mensuelle","Choose monthly frequency");else->label("Désactiver les revues","Disable reviews")};else->label("Réévaluer votre parcours","Reassess your journey")})},confirmButton={TextButton(enabled=NativeCareerJourneyContract.permits(data,o.toString()),onClick={val raw=o.toString();pending=null;pendingDraftForm=null;title="";detail="";onMutation(raw)},modifier=Modifier.testTag("native-journey-confirm")){Text(label("Confirmer","Confirm"))}},dismissButton={TextButton(onClick={returnToDraft()},modifier=Modifier.testTag("native-journey-confirm-cancel")){Text(label("Annuler","Cancel"))}})}
}
