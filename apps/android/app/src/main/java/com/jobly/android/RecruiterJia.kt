package com.jobly.android

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import org.json.JSONObject

/** Scoped to the existing employer home. Never enter the Talent route or dispatch actions. */
@Composable internal fun RecruiterJia(session:JoblySession,t:DeskLanguage,close:()->Unit,expired:()->Unit){
    if(session.role!="recruiter" || session.institutionOnly)return
    BackHandler(onBack=close)
    val lang=if(t.arabic)"ar" else if(t.english)"en" else "fr"
    val scope=rememberCoroutineScope()
    val owner=session.owner
    var question by remember(owner){mutableStateOf("")}
    var answer by remember(owner){mutableStateOf("")}
    var error by remember(owner){mutableStateOf("")}
    var attempt by remember{mutableIntStateOf(0)}
    var allowed by remember(owner){mutableStateOf(false)}
    var busy by remember(owner){mutableStateOf(false)}
    fun current()=session.owner==owner && session.role=="recruiter" && !session.institutionOnly
    fun fail(e:Exception){
        if(e is CancellationException)throw e
        answer=""
        if((e as? JoblyFailure)?.status==401){expired();return}
        if((e as? JoblyFailure)?.status==403)allowed=false
        error=t.error(e)
    }
    LaunchedEffect(attempt,owner){
        error="";allowed=false
        try{
            val data=session.call("/jia/conversations?ecosystem=RECRUITER")
            val conversation=data.optJSONObject("conversation")
            check(data.optJSONArray("messages")!=null &&
                (conversation==null || conversation.optString("ecosystem")=="RECRUITER"))
            allowed=current()
        }catch(e:Exception){fail(e)}
    }
    Column(Modifier.fillMaxSize().imePadding().verticalScroll(rememberScrollState()).padding(18.dp)
        .testTag("recruiter-jia-panel"),verticalArrangement=Arrangement.spacedBy(12.dp)){
        TextButton(onClick=close){Text(t.talentText("Retour au recrutement","Back to recruiting","العودة إلى التوظيف"))}
        Text(t.talentText("J’IA · Recrutement","J’IA · Recruiting","J’IA · التوظيف"),style=MaterialTheme.typography.headlineSmall,modifier=Modifier.semantics{heading()})
        if(error.isNotBlank())Text(error,color=MaterialTheme.colorScheme.error,modifier=Modifier.semantics{liveRegion=LiveRegionMode.Polite})
        if(!allowed){
            if(error.isBlank())LinearProgressIndicator(Modifier.fillMaxWidth())
            else TextButton(onClick={attempt++}){Text(t.talentText("Réessayer","Retry","إعادة المحاولة"))}
        }else{
            var attentive by remember(owner){mutableStateOf(false)}
            CompositionLocalProvider(LocalJiaAttention provides attentive){JiaPresence(session,t,busy,answer,expired)}
            JiaQuestion(question,{question=it.take(1200)},t.talentText("Question de recrutement","Recruiting question","سؤال التوظيف"),
                busy,"recruiter-question",recruiting=true){attentive=it}
            JiaSend(t,t.talentText("Demander à J’IA","Ask J’IA","اسأل J’IA"),
                t.talentText("Envoyer cette question à J’IA dans l’espace Recruteur ?","Send this question to J’IA in your recruiting space?","إرسال السؤال إلى J’IA في مساحة التوظيف؟"),
                busy || question.isBlank(),recruiting=true){
                if(!busy && current() && allowed && question.isNotBlank()){
                    busy=true;answer="";error=""
                    val prompt=question.trim()
                    scope.launch{
                        try{
                            val r=session.call("/jia/brain","POST",JSONObject().put("ecosystem","RECRUITER")
                                .put("message",prompt).put("path","/recruiter").put("lang",lang))
                            check(current() && r.optBoolean("ok") && r.optString("message").isNotBlank())
                            answer=r.getString("message")
                        }catch(e:Exception){fail(e)}finally{busy=false}
                    }
                }
            }
            if(busy)LinearProgressIndicator(Modifier.fillMaxWidth())
            if(answer.isNotBlank())androidx.compose.foundation.text.selection.SelectionContainer{JiaReply(answer,t)}
        }
    }
}
