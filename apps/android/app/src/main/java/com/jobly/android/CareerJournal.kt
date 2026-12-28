package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.dp
import org.json.JSONObject
import java.util.UUID

/** One explicit decision per mutation. Always re-read via DeskContent's existing write path. */
internal suspend fun saveCareerEntry(session:JoblySession,journey:String,request:JSONObject){
    val stamp=session.photoTicket()
    val action=request.getString("action")
    check(action in setOf("CREATE_MISSION","ADD_EVIDENCE","CREATE_REVIEW","REVIEW_FREQUENCY","REASSESS"))
    val result=session.call("/career-journey","POST",request)
    check(session.photoTicket()==stamp && result.opt("ok")==true)
    when(action){
        "CREATE_MISSION"->with(result.getJSONObject("mission")){
            check(getString("journeyId")==journey && getString("title")==request.getString("title")
                && getString("objective")==request.getString("objective") && getString("id").isNotBlank())
        }
        "ADD_EVIDENCE"->with(result.getJSONObject("evidence")){
            check(getString("missionId")==request.getString("missionId") && getString("id")==request.getString("requestId"))
            check(getString("type")=="DECLARATION" && getString("provenance")=="DECLARED" &&
                opt("verified")==false && opt("acceptedByUser")==true && getString("title")==request.getString("title"))
        }
        "CREATE_REVIEW"->with(result.getJSONObject("review")){
            check(getString("journeyId")==journey && getString("frequency")==request.getString("expectedFrequency") &&
                getString("id").isNotBlank())
        }
        "REVIEW_FREQUENCY"->with(result.getJSONObject("journey")){
            check(getString("id")==journey && opt("consentFollowUp")==true && getString("reviewFrequency")==request.getString("reviewFrequency"))
        }
        "REASSESS"->check(result.getJSONObject("journey").getString("id")==journey && !result.isNull("assessment"))
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable internal fun CareerJournal(session:JoblySession,t:DeskLanguage,current:JSONObject,busy:Boolean,write:(suspend ()->Unit)->Unit){
    if(session.role!="talent" || session.institutionOnly || current.opt("ok")!=true)return
    val journey=current.optJSONObject("journey")?:return
    val id=journey.optString("id")
    if(!id.matches(Regex("[A-Za-z0-9_-]{1,160}")))return
    val consent=journey.opt("consentFollowUp")==true
    val rights=current.optJSONObject("entitlements")?:return
    val rhythm=journey.optString("reviewFrequency")
    val options=listOf("OFF","WEEKLY","MONTHLY")
    val reviews=current.optJSONArray("reviews")
    val missions=current.optJSONArray("missions")?:return
    val list=(0 until missions.length()).mapNotNull{missions.optJSONObject(it)?.takeIf{m->
        m.optString("id").matches(Regex("[A-Za-z0-9_-]{1,160}")) && !m.isNull("title") && !m.isNull("journeyId") && m.getString("journeyId")==id
    }}
    val unlimited=rights.optString("plan")=="PRO" && rights.has("maxActiveMissions") && rights.isNull("maxActiveMissions")
    val limit=rights.optInt("maxActiveMissions",-1)
    val active=list.count{it.optString("status") in setOf("PROPOSED","ACCEPTED","IN_PROGRESS","DEFERRED")}
    fun copy(fr:String,en:String,ar:String)=t.talentText(fr,en,ar)
    fun label(code:String)=when(code){
        "WEEKLY"->copy("Chaque semaine","Weekly","أسبوعيًا")
        "MONTHLY"->copy("Chaque mois","Monthly","شهريًا")
        else->copy("Désactivé","Off","متوقف")
    }
    var section by remember(current){mutableStateOf("")}
    var mission by remember(current){mutableStateOf("")}
    var title by remember(current,section,mission){mutableStateOf("")}
    var description by remember(current,section,mission){mutableStateOf("")}
    val evidenceId=remember(current,mission,title,description){UUID.randomUUID().toString()}
    fun submit(payload:JSONObject){write{saveCareerEntry(session,id,payload)}}
    Column(Modifier.fillMaxWidth(),verticalArrangement=Arrangement.spacedBy(8.dp)){
        Text(copy("Journal de progression","Progress journal","سجل التقدم"),Modifier.semantics{heading()},style=MaterialTheme.typography.titleLarge)
        if(limit>=0)Text(copy("Missions actives","Active missions","المهام النشطة")+" · "+active+"/"+limit)
        FlowRow(horizontalArrangement=Arrangement.spacedBy(8.dp)){
            for((code,caption) in listOf("mission" to copy("Nouvelle mission","New mission","مهمة جديدة"),
                "evidence" to copy("Documenter un résultat","Record a result","تسجيل نتيجة"),
                "review" to copy("Bilans","Reviews","المراجعات"))){
                FilterChip(selected=section==code,onClick={section=if(section==code)"" else code},
                    enabled=!busy && when(code){"mission"->unlimited || active<limit;"evidence"->list.isNotEmpty();else->true},
                    label={Text(caption)},modifier=Modifier.testTag("journal-"+code))
            }
        }
        if(section=="evidence"){
            Text(copy("Mission concernée","Related mission","المهمة المعنية"))
            list.forEach{m->
                val key=m.getString("id")
                FilterChip(selected=mission==key,onClick={mission=key},enabled=!busy,label={Text(m.getString("title"))})
            }
        }
        if(section=="mission" || (section=="evidence" && mission.isNotBlank())){
            val proof=section=="evidence"
            OutlinedTextField(title,{title=it.take(160)},Modifier.fillMaxWidth().testTag("entry-title"),
                label={Text(copy("Titre","Title","العنوان"))},enabled=!busy,singleLine=true)
            OutlinedTextField(description,{description=it.take(2000)},Modifier.fillMaxWidth().testTag("entry-notes"),
                label={Text(if(proof)copy("Résultat observé","Observed result","النتيجة") else copy("Objectif","Objective","الهدف"))},enabled=!busy,minLines=2,maxLines=6)
            ConfirmAction(t,if(proof)copy("Enregistrer ma déclaration","Save my statement","حفظ إقراري") else copy("Créer la mission","Create mission","إنشاء المهمة"),
                if(proof)copy("Ce résultat restera déclaré par vous et non vérifié.","This is your own unverified statement.","سيُسجّل كإقرار شخصي غير موثّق.") else title.trim(),
                busy || title.isBlank() || description.isBlank()){
                val payload=JSONObject().put("title",title.trim())
                if(proof)payload.put("action","ADD_EVIDENCE").put("requestId",evidenceId).put("missionId",mission)
                    .put("description",description.trim()).put("metric","").put("unit","").put("value",JSONObject.NULL).put("acceptedByUser",true)
                else payload.put("action","CREATE_MISSION").put("objective",description.trim())
                submit(payload)
            }
        }
        if(section=="review"){
            reviews?.optJSONObject(0)?.optString("summary")?.takeIf{it.isNotBlank()}?.let{Text(it)}
            if(consent && rhythm in options && rights.opt("canPeriodicReview")==true){
                Text(copy("Fréquence","Frequency","التكرار")+" · "+label(rhythm))
                options.filter{it!=rhythm}.forEach{value->
                    ConfirmAction(t,label(value),copy("Modifier le rythme de vos bilans ?","Change your review frequency?","تغيير وتيرة المراجعات؟")+" "+label(value),busy){
                        submit(JSONObject().put("action","REVIEW_FREQUENCY").put("expectedFrequency",rhythm).put("reviewFrequency",value))
                    }
                }
                if(rhythm!="OFF")ConfirmAction(t,copy("Créer un bilan","Create review","إنشاء مراجعة"),label(rhythm),busy){
                    submit(JSONObject().put("action","CREATE_REVIEW").put("expectedFrequency",rhythm))
                }
            }else Text(copy("Le suivi nécessite votre accord et une formule compatible.","Reviews require consent and an eligible plan.","تتطلب المتابعة موافقتك وخطة متوافقة."))
            if(consent && rights.opt("canReassess")==true)ConfirmAction(t,copy("Réévaluer mon parcours","Reassess my journey","إعادة تقييم مساري"),
                copy("Utiliser une évaluation de votre formule et actualiser les recommandations ?","Use one assessment from your plan to update recommendations?","استخدام تقييم من خطتك لتحديث التوصيات؟"),busy){
                submit(JSONObject().put("action","REASSESS"))
            }
        }
    }
}
