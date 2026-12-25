package com.jobly.android

import androidx.compose.material3.*
import androidx.compose.runtime.*
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable internal fun DeferredReadPanel(session:JoblySession,t:DeskLanguage,expired:()->Unit,id:String?=null){
    val scope=rememberCoroutineScope()
    var pending by remember(session,id){mutableStateOf(session.queuedReads())}
    var working by remember{mutableStateOf(false)}
    var message by remember{mutableStateOf("")}
    fun perform(task:suspend ()->Unit){
        if(working)return
        working=true
        message=""
        scope.launch{
            try{
                task()
                if(id==null)message=t("Lectures encore en attente","Reads still pending")+" · "+session.queuedReads().size
            }catch(e:CancellationException){throw e}
            catch(e:Exception){
                if(e is JoblyFailure && e.status==401)expired()
                else message=t("Synchronisation non confirmée. Vérifiez la file avant de réessayer.","Sync unconfirmed. Check pending reads before retrying.")
            }finally{pending=session.queuedReads();working=false}
        }
    }
    if(id!=null){
        val present=id in pending
        TextButton(enabled=!working,onClick={perform{session.deferRead(id,!present)}}){
            Text(if(present)t("Annuler la lecture différée","Cancel queued read") else t("Hors ligne · différer la lecture","Offline · queue as read"))
        }
        if(present)Text(t("En attente. Synchronisez dans Hors connexion.","Pending. Sync from Offline."))
    }else if(pending.isNotEmpty()){
        Text(t("Notifications à marquer comme lues","Notifications queued as read")+" · "+pending.size)
        Button(enabled=!working,onClick={perform{session.reconcileReads()}}){Text(t("Synchroniser les lectures","Sync read receipts"))}
        ConfirmAction(t,t("Effacer la file","Clear queue"),t("Aucune notification ne sera modifiée.","No notifications will be changed."),working){
            perform{for(key in pending)session.deferRead(key,false)}
        }
    }
    if(message.isNotBlank())Text(message)
}
