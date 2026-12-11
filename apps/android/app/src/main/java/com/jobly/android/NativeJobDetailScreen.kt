package com.jobly.android

import androidx.compose.foundation.layout.*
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
    val confidence:Int?=null,val deadline:String?=null,val truncated:Boolean=false)
internal object NativeJobDetailContract {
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
        "safe" to listOf("Postuler est gratuit. Ne versez aucun frais de recrutement.","Applying is free. Never pay recruitment fees.","التقديم مجاني. لا تدفع رسوم التوظيف.","Candidatar-se é gratuito. Não pague taxas de recrutamento.","Postular es gratis. No pagues tasas de contratación.","Kuomba kazi ni bure. Usilipe ada za kuajiriwa."))
    fun text(key:String,lang:String)=rows[key]?.get(languages.indexOf(lang).coerceAtLeast(0))?:NativeJobsCopy.text(key,lang)
}
@Composable internal fun NativeJobDetailScreen(data:NativeJobDetailData,lang:String,onFull:()->Unit,onBack:()->Unit,modifier:Modifier=Modifier){
    fun label(k:String)=NativeJobDetailCopy.text(k,lang)
    CompositionLocalProvider(LocalLayoutDirection provides if(lang=="ar") LayoutDirection.Rtl else LayoutDirection.Ltr){
        LazyColumn(modifier.fillMaxSize().testTag("native-job-detail").padding(horizontal=16.dp),verticalArrangement=Arrangement.spacedBy(12.dp),contentPadding=PaddingValues(vertical=16.dp)){
            item{
                OutlinedButton(onClick=onBack,modifier=Modifier.heightIn(min=48.dp)){Text(NativeTalentCopy.text("Emplois",lang))}
                Text(label("detail"),style=MaterialTheme.typography.labelLarge)
                Text(data.offer.title,Modifier.semantics{heading()},style=MaterialTheme.typography.headlineMedium)
                data.offer.company?.let{Text(it,style=MaterialTheme.typography.titleMedium)}
                if(data.offer.expired==true)Text(label("expired"),color=MaterialTheme.colorScheme.error)
                OutlinedButton(onClick=onFull,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-job-detail-full")){Text(label("full"))}
            }
            if(data.facts.isNotEmpty())item{Card(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp)){data.facts.forEach{Text(it)}}}}
            item{Card(Modifier.fillMaxWidth()){
                Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
                    Text(label("match"),Modifier.semantics{heading()},style=MaterialTheme.typography.titleMedium)
                    Text(NativeTalentHomeContract.percent(data.offer.match),style=MaterialTheme.typography.headlineLarge)
                    if(data.offer.match==null)Text(label("unknown"))
                    else LinearProgressIndicator(progress={data.offer.match.coerceIn(0,100)/100f},modifier=Modifier.fillMaxWidth())
                    data.confidence?.let{Text(label("confidence")+" : "+NativeTalentHomeContract.percent(it))}
                    data.criteria.forEach{criterion->Text(criterion.title,style=MaterialTheme.typography.titleSmall);Text(label(criterion.status)+" · "+NativeTalentHomeContract.percent(criterion.score))}
                }
            }}
            if(!data.companyDescription.isNullOrBlank())item{Card(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp)){Text(label("company"),Modifier.semantics{heading()},style=MaterialTheme.typography.titleMedium);Text(data.companyDescription)}}}
            items(data.sections,key={it.key}){section->
                Card(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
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
        item{Card(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Text(when(data.status){"PREPARED","USER_REVIEW"->label("À relire avant envoi","Review before sending");"SUBMITTING"->label("En cours de traitement","Processing");"SUBMITTED"->label("Envoi confirmé","Submission confirmed");else->label("Statut à consulter","Check status")},style=MaterialTheme.typography.titleMedium)
            listOf(label("Lettre","Letter") to data.hasLetter,label("CV","CV") to data.hasCv,label("Destinataire","Recipient") to data.hasRecipient).forEach{(name,present)->Text(name+" · "+if(present)label("Disponible","Available") else label("À vérifier","Check required"))}
        }}}
        item{Text(label("Relisez les documents et confirmez vous-même dans la revue complète. Aucun envoi depuis cet aperçu.","Read the documents and confirm in the full review. This preview never submits."))}
        item{Button(onClick=onFull,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-review-full")){Text(label("Ouvrir la revue complète","Open full review"))}}
    }
}

/** Recorded milestones only; no invented historical stages or mutation actions. */
internal data class NativeApplicationTimelineData(val id:String,val title:String,val company:String?,val status:String,val createdAt:String?,val submittedAt:String?,val viewedAt:String?,val interviewAt:String?,val statusSource:String?=null)
internal object NativeApplicationTimelineContract {
    fun parseDate(value:String):java.util.Date {
        require(Regex("[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{3}Z").matches(value))
        val parser=java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",java.util.Locale.ROOT).apply{isLenient=false;timeZone=java.util.TimeZone.getTimeZone("UTC")}
        return requireNotNull(parser.parse(value))
    }
    fun parse(o:org.json.JSONObject):NativeApplicationTimelineData?=runCatching{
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
    LazyColumn(modifier.fillMaxSize().testTag("native-application-timeline").padding(horizontal=16.dp),verticalArrangement=Arrangement.spacedBy(12.dp),contentPadding=PaddingValues(vertical=16.dp)){
        item{Text(label("Suivi de candidature","Application tracking"),Modifier.semantics{heading()},style=MaterialTheme.typography.headlineMedium);Text(data.title,style=MaterialTheme.typography.titleLarge);data.company?.let{Text(it)}}
        item{Card(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Text(label("Statut actuel enregistré","Current recorded status"),style=MaterialTheme.typography.titleMedium)
            Text(when(data.status){"DISCOVERED"->label("Brouillon","Draft");"PREPARED"->label("Préparée","Prepared");"USER_REVIEW"->label("À relire","To review");"SUBMITTING"->label("En cours d’envoi","Sending");"SUBMITTED"->label("Envoyée","Submitted");"ACKNOWLEDGED"->label("Consultée","Viewed");"INTERVIEW"->label("Entretien","Interview");"OFFER"->label("Acceptée","Accepted");"REJECTED"->label("Refusée","Rejected");else->label("Statut à consulter","Check status")})
        }}}
        item{Text(label("Jalons enregistrés","Recorded milestones"),Modifier.semantics{heading()},style=MaterialTheme.typography.titleMedium)}
        if(events.isEmpty())item{Text(label("Aucune date enregistrée","No recorded dates"))}
        items(events,key={it.first}){event->Card(Modifier.fillMaxWidth()){Row(Modifier.padding(16.dp),horizontalArrangement=Arrangement.spacedBy(12.dp)){Text("•",color=MaterialTheme.colorScheme.primary);Column{Text(when(event.first){"created"->label("Créée","Created");"submitted"->label("Envoyée","Submitted");else->label("Consultée","Viewed")},style=MaterialTheme.typography.titleSmall);Text(format(event.second))}}}}
        data.interviewAt?.let{value->item{Card(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp)){Text(label("Entretien planifié","Scheduled interview"),style=MaterialTheme.typography.titleMedium);Text(format(NativeApplicationTimelineContract.parseDate(value)))}}}}
        if(candidate&&data.status in setOf("DISCOVERED","SUBMITTED","ACKNOWLEDGED","INTERVIEW"))item{Card(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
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
    val actions=setOf("web","cvStudio","cvOriginal")
    fun valid(snapshot:org.json.JSONObject)=snapshot.length()==0
}
@Composable internal fun NativeCvHubScreen(lang:String,onAction:(String)->Unit,modifier:Modifier=Modifier){
    val en=lang=="en"
    fun label(fr:String,english:String)=if(en)english else fr
    LazyColumn(modifier.fillMaxSize().testTag("native-cv-hub").padding(horizontal=16.dp),verticalArrangement=Arrangement.spacedBy(12.dp),contentPadding=PaddingValues(vertical=16.dp)){
        item{Text(label("CV et documents","CV and documents"),Modifier.semantics{heading()},style=MaterialTheme.typography.headlineMedium)}
        item{Card(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Text(label("Mon espace CV","My CV workspace"),style=MaterialTheme.typography.titleLarge)
            Text(label("Importer, modifier, prévisualiser et exporter avec les droits de votre compte.","Import, edit, preview and export using your account permissions."))
            Button(onClick={onAction("web")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-cv-workspace")){Text(label("Ouvrir mes CV","Open my CVs"))}
        }}}
        item{Card(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Text(label("Atelier CV","CV studio"),style=MaterialTheme.typography.titleLarge)
            Text(label("Versions professionnelle et ATS.","Professional and ATS versions."))
            OutlinedButton(onClick={onAction("cvStudio")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("Ouvrir l’atelier","Open studio"))}
        }}}
        item{Card(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Text(label("Document original","Original document"),style=MaterialTheme.typography.titleLarge)
            Text(label("Consulter le PDF original s’il est disponible.","View the original PDF if available."))
            OutlinedButton(onClick={onAction("cvOriginal")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-cv-original")){Text(label("Consulter le document original","View original document"))}
        }}}
    }
}

/** Owner-bound Career Journey summary: projection of the existing server response, no new scoring. */
internal data class NativeCareerJourneyData(val readiness:Int?,val gaps:Int?,val missions:Int?,val goals:Int?,val followUp:Boolean?,val nextAction:String?)
internal object NativeCareerJourneyContract {
    val actions=setOf("web","careerOs","careerGps","careerGap","careerReadiness","careerRadar")
    fun parse(o:org.json.JSONObject):NativeCareerJourneyData?=runCatching{
        require(o.keys().asSequence().all{it in setOf("readiness","gaps","missions","goals","followUp","nextAction")})
        fun count(key:String,max:Int):Int?{val v=o.opt(key);if(v==null||v==org.json.JSONObject.NULL)return null;require(v is Number&&v.toDouble()==v.toInt().toDouble()&&v.toInt() in 0..max);return v.toInt()}
        val follow=o.opt("followUp");require(follow==null||follow==org.json.JSONObject.NULL||follow is Boolean)
        val next=o.opt("nextAction");require(next==null||next==org.json.JSONObject.NULL||next is String&&next.length<=1000&&next.none{it.isISOControl()})
        NativeCareerJourneyData(count("readiness",100),count("gaps",10000),count("missions",10000),count("goals",10000),follow as? Boolean,next as? String)
    }.getOrNull()
}
@Composable internal fun NativeCareerJourneyScreen(data:NativeCareerJourneyData,lang:String,onAction:(String)->Unit){
    val en=lang=="en"
    fun label(fr:String,english:String)=if(en)english else fr
    Dialog(onDismissRequest={onAction("web")},properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn,usePlatformDefaultWidth=false,dismissOnClickOutside=false)){
        Surface(Modifier.fillMaxSize(),color=MaterialTheme.colorScheme.background){
            LazyColumn(Modifier.fillMaxSize().safeDrawingPadding().testTag("native-career-journey").padding(horizontal=16.dp),verticalArrangement=Arrangement.spacedBy(12.dp),contentPadding=PaddingValues(vertical=16.dp)){
                item{Text("Career Journey 360°",Modifier.semantics{heading()},style=MaterialTheme.typography.headlineMedium);Text(label("Votre progression enregistrée","Your recorded progress"))}
                item{Card(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
                    Text(label("Préparation","Readiness"),style=MaterialTheme.typography.titleMedium)
                    Text(data.readiness?.let{"$it %"}?:"—",style=MaterialTheme.typography.headlineLarge)
                    data.readiness?.let{LinearProgressIndicator(progress={it/100f},modifier=Modifier.fillMaxWidth())}
                    Text(label("Écarts","Gaps")+" : "+(data.gaps?.toString()?:"—"))
                    Text(label("Missions","Missions")+" : "+(data.missions?.toString()?:"—"))
                    Text(label("Objectifs","Goals")+" : "+(data.goals?.toString()?:"—"))
                    Text(label("Suivi","Follow-up")+" : "+when(data.followUp){true->label("Activé","Enabled");false->label("Désactivé","Disabled");null->"—"})
                }}}
                item{Card(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp)){Text(label("Prochaine priorité","Next priority"),style=MaterialTheme.typography.titleMedium);Text(data.nextAction?.takeIf{it.isNotBlank()}?:label("Aucune priorité enregistrée","No recorded priority"))}}}
                item{Button(onClick={onAction("web")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-career-full")){Text(label("Ouvrir le parcours complet","Open full journey"))}}
                items(listOf("careerOs" to "Career OS","careerGps" to "Career GPS","careerGap" to "Career Gap","careerReadiness" to "Career Readiness","careerRadar" to "Opportunity Radar"),key={it.first}){(action,title)->OutlinedButton(onClick={onAction(action)},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(title)}}
            }
        }
    }
}
