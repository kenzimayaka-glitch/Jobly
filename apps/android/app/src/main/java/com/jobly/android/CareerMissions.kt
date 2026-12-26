package com.jobly.android

import androidx.compose.material3.*
import androidx.compose.runtime.*
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import org.json.JSONObject

internal fun availableMissionActions(status:String):Map<String,String>{
    val actions=linkedMapOf<String,String>()
    if(status in setOf("PROPOSED","DEFERRED")){
        actions["ACCEPT"]="ACCEPTED"
        actions["REFUSE"]="ABANDONED"
    }
    if(status in setOf("ACCEPTED","IN_PROGRESS")){
        actions["COMPLETE"]="COMPLETED"
        actions["ABANDON"]="ABANDONED"
    }
    if(status in setOf("PROPOSED","ACCEPTED","IN_PROGRESS"))actions["DEFER"]="DEFERRED"
    return actions
}

@Composable internal fun MissionList(session:JoblySession,t:DeskLanguage,busy:Boolean,write:(suspend ()->Unit)->Unit,expired:()->Unit){
    val endpoint="/career-journey/missions"
    val scope=rememberCoroutineScope()
    var missions by remember(session){mutableStateOf<List<JSONObject>?>(null)}
    var error by remember{mutableStateOf("")}
    var loading by remember{mutableStateOf(false)}
    OutlinedButton(enabled=!busy && !loading,onClick={
        loading=true
        missions=null
        error=""
        scope.launch{
            try{
                check(session.role=="talent")
                val reply=session.call(endpoint)
                check(reply.getBoolean("ok"))
                missions=reply.rows("missions")
            }catch(e:CancellationException){throw e}
            catch(e:Exception){if(e is JoblyFailure && e.status==401)expired() else error=t.error(e)}
            finally{loading=false}
        }
    }){Text(t("Gérer mes missions","Manage my missions"))}
    if(loading)LinearProgressIndicator()
    if(error.isNotEmpty())Text(error)
    val current=missions?:return
    if(current.isEmpty())Text(t("Aucune mission pour le moment.","No missions yet."))
    val labels=mapOf("ACCEPT" to t("Accepter","Accept"),"REFUSE" to t("Refuser","Decline"),
        "DEFER" to t("Reporter","Defer"),"ABANDON" to t("Abandonner","Abandon"),"COMPLETE" to t("Terminer","Complete"))
    for(entry in current){
        val title=entry.field("title")
        val previous=entry.field("status")
        val id=entry.field("id")
        if(title.isBlank() || id.isBlank())continue
        key(id){
            HorizontalDivider()
            Text(title,style=MaterialTheme.typography.titleMedium)
            Text(entry.field("objective"))
            val percent=entry.field("progressPercent").toIntOrNull()?.takeIf{it in 0..100}
            Text(statusLabel(previous,t)+" · "+(percent?.let{"$it %"}?:t("Progression indisponible","Progress unavailable")))
            if(percent!=null)LinearProgressIndicator(progress={percent/100f})
            for((action,next) in availableMissionActions(previous)){
                ConfirmAction(t,labels.getValue(action),title+" · "+labels.getValue(action),busy){
                    write{
                        check(session.role=="talent")
                        val body=JSONObject().put("action","UPDATE").put("missionId",localId(id))
                            .put("missionAction",action).put("expectedStatus",previous)
                        val reply=session.call(endpoint,"POST",body)
                        val saved=reply.getJSONObject("mission")
                        check(reply.getBoolean("ok") && saved.field("id")==id && saved.field("status")==next)
                    }
                }
            }
        }
    }
}
