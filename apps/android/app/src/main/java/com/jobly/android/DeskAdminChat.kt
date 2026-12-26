package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import org.json.JSONObject

internal data class DeskAdminAnswer(val conversation:String,val id:String,val text:String,val sources:List<String>)

// JiaCEOConversation and the ADMIN ecosystem history use different server tables.
internal suspend fun JoblySession.askAdmin(question:String,conversation:String?):DeskAdminAnswer{
    require(role=="admin" && !institutionOnly)
    val message=question.trim()
    require(message.length in 1..4000)
    val payload=JSONObject().put("message",message)
    if(conversation!=null)payload.put("conversationId",localId(conversation))
    val data=call("/admin/jia/chat","POST",payload)
    val id=localId(data.getString("conversationId"))
    require(conversation==null || id==conversation)
    val answer=data.getJSONObject("message")
    require(answer.field("role")=="assistant")
    val text=(answer.opt("content") as? String)?.trim().orEmpty()
    require(text.isNotEmpty())
    val rows=answer.optJSONObject("metadata")?.optJSONArray("sources")
    val sources=(0 until minOf(rows?.length()?:0,10)).mapNotNull{i->
        rows?.optJSONObject(i)?.field("title")?.take(240)?.takeIf{it.isNotBlank()}
    }.distinct()
    return DeskAdminAnswer(id,localId(answer.getString("id")),text,sources)
}

@Composable internal fun DeskAdminChat(session:JoblySession,t:DeskLanguage,expired:()->Unit){
    if(session.role!="admin" || session.institutionOnly)return
    val scope=rememberCoroutineScope()
    var thread by remember(session,session.owner){mutableStateOf<List<Pair<String,DeskAdminAnswer>>>(emptyList())}
    var prompt by remember(session,session.owner){mutableStateOf("")}
    var error by remember{mutableStateOf("")}
    var busy by remember{mutableStateOf(false)}
    var show by remember{mutableStateOf(false)}
    Text("J’IA · "+t("Direction","Management"),style=MaterialTheme.typography.titleLarge,modifier=Modifier.semantics{heading()})
    Text(t("Vos échanges de direction sont enregistrés séparément. Les recommandations restent à votre appréciation.",
        "Management conversations are recorded separately. You decide whether to act on recommendations."))
    OutlinedTextField(value=prompt,onValueChange={prompt=it.take(4000);error=""},enabled=!busy,minLines=2,maxLines=5,
        modifier=Modifier.fillMaxWidth().testTag("admin-question"),label={Text(t("Question sur Jobly","Question about Jobly"))})
    Button(onClick={
        if(!busy && prompt.isNotBlank()){
            busy=true
            error=""
            val question=prompt.trim()
            scope.launch{
                try{
                    val reply=session.askAdmin(question,thread.lastOrNull()?.second?.conversation)
                    check(thread.none{it.second.id==reply.id})
                    thread=(thread+(question to reply)).takeLast(20)
                    prompt=""
                }catch(e:CancellationException){throw e}
                catch(e:Exception){
                    if(e is JoblyFailure && e.status==401)expired()
                    else error=t("Réponse non confirmée. Le message a pu être enregistré. ","Unconfirmed reply. Your message may have been saved. ")+t.error(e)
                }finally{busy=false}
            }
        }
    },enabled=!busy && prompt.isNotBlank(),modifier=Modifier.testTag("admin-send")){Text(t("Envoyer à J’IA","Send to J’IA"))}
    if(busy)LinearProgressIndicator(Modifier.fillMaxWidth())
    if(error.isNotBlank())Text(error,color=MaterialTheme.colorScheme.error,modifier=Modifier.semantics{liveRegion=LiveRegionMode.Polite})
    if(thread.isNotEmpty()){
        TextButton(enabled=!busy,onClick={thread=emptyList();show=false;error="";prompt=""}){
            Text(t("Nouvelle discussion","New conversation"))
        }
        if(thread.size>1)TextButton(onClick={show=!show}){
            Text(if(show)t("Dernière réponse","Latest reply") else t("Voir les échanges récents","Show recent exchanges"))
        }
        (if(show)thread.asReversed() else thread.takeLast(1)).forEach{(question,answer)->
            HorizontalDivider()
            Column(Modifier.fillMaxWidth().padding(vertical=12.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
                Text(question,Modifier.semantics{heading()},style=MaterialTheme.typography.titleMedium)
                Text(answer.text,modifier=Modifier.semantics{liveRegion=LiveRegionMode.Polite})
                answer.sources.forEach{Text("Source · "+it,style=MaterialTheme.typography.bodySmall)}
            }
        }
    }
    HorizontalDivider()
}
