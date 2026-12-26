package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.dp
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import kotlinx.coroutines.CancellationException
import org.json.JSONArray
import org.json.JSONObject

@Composable internal fun AdminCounts(session: JoblySession, t: DeskLanguage) {
    if(session.role!="admin") return
    var rows by remember(session){mutableStateOf<JSONArray?>(null)}
    var failed by remember(session){mutableStateOf(false)}
    var attempt by remember(session){mutableIntStateOf(0)}
    Text(t("Comptes par rôle","Accounts by role"),Modifier.semantics{heading()},style=MaterialTheme.typography.titleMedium)
    if(attempt==0) {
        TextButton(onClick={attempt++;failed=false}){Text(t("Charger les indicateurs","Load metrics"))}
    }
    if(attempt==0)return
    LaunchedEffect(session,attempt){
        try {rows=session.call("/admin/analytics").getJSONObject("current").getJSONArray("roleCounts")}
        catch(e:CancellationException){throw e}
        catch(e:Exception){failed=true}
    }
    val data=rows
    if(failed)Text(t("Indicateurs indisponibles","Metrics unavailable"),Modifier.semantics{liveRegion=LiveRegionMode.Polite},color=MaterialTheme.colorScheme.error)
    else if(data==null)LinearProgressIndicator(Modifier.fillMaxWidth())
    else if(data.length()==0)Text(t("Aucun indicateur transmis.","No metrics returned."))
    else for(i in 0 until data.length()){
        val row=data.optJSONObject(i)?:continue
        val label=when(row.field("role")){
            "TALENT"->"Talents"
            "RECRUITER"->t("Recruteurs","Recruiters")
            "PARTNER"->t("Partenaires","Partners")
            "ADMIN"->t("Administrateurs","Administrators")
            "INSTITUTION"->t("Établissements","Institutions")
            "MOBILITY"->t("Mobilité","Mobility")
            "PROVIDER"->t("Prestataires","Providers")
            else->row.field("role").replace('_',' ').lowercase().replaceFirstChar{it.uppercase()}.ifBlank{t("Rôle inconnu","Unknown role")}
        }
        val value=if(row.optBoolean("available"))row.field("count") else ""
        Text(label+" · "+value.ifBlank{t("Indisponible","Unavailable")},
            Modifier.fillMaxWidth().padding(vertical=4.dp),style=MaterialTheme.typography.bodyLarge)
    }
    if(failed||data!=null)TextButton(onClick={failed=false;rows=null;attempt++}){Text(t("Actualiser","Refresh"))}
}

@Composable internal fun AdminActions(session:JoblySession,t:DeskLanguage,page:Desk,row:JSONObject,busy:Boolean,write:(suspend ()->Unit)->Unit){
    if(session.role!="admin"||row.field("id").isBlank())return
    val id=row.field("id")
    val status=row.field("status")
    when(page){
        Desk.CASES->{
            Text(row.field("description"))
            if(status=="CLOSED")return
            val path="/admin/support/tickets/"
            var draft by remember(id){mutableStateOf("")}
            if(row.field("assignedToUserId").isBlank()){
                OutlinedButton(enabled=!busy,onClick={write{
                    session.validateOperation(page,id)
                    val ticket=session.call(path+id,"PATCH",JSONObject().put("assignToMe",true)).getJSONObject("ticket")
                    check(ticket.field("id")==id && ticket.field("assignedToUserId").isNotBlank())
                }}){Text(t("Me l’attribuer","Assign to me"))}
            }
            OutlinedTextField(draft,{draft=it.take(5000)},Modifier.fillMaxWidth(),enabled=!busy,minLines=3,label={Text(t("Réponse visible par le demandeur","Reply visible to requester"))})
            val message=draft.trim()
            ConfirmAction(t,t("Répondre","Reply"),message,busy||message.length<2){
                write{
                    session.validateOperation(page,id)
                    val res=session.call(path+id+"/messages","POST",JSONObject().put("body",message).put("isInternal",false))
                    check(res.getJSONObject("message").field("ticketId")==id && res.field("ticketStatus")=="WAITING_USER")
                }
            }
            ConfirmAction(t,t("Clôturer","Close ticket"),row.field("subject"),busy||draft.isNotBlank()){
                write{
                    session.validateOperation(page,id)
                    val ticket=session.call(path+id,"PATCH",JSONObject().put("status","CLOSED")).getJSONObject("ticket")
                    check(ticket.field("id")==id && ticket.field("status")=="CLOSED")
                }
            }
        }
        Desk.MODERATION->{
            val post=row.optJSONObject("post")
            val body=post?.field("content").orEmpty()
            Text(body.ifBlank{t("Publication indisponible","Post unavailable")})
            if(status in setOf("DISMISSED","RESOLVED"))return
            val choices=linkedMapOf("DISMISS" to t("Classer sans retrait","Dismiss without removal"))
            if(body.isNotBlank()){
                if(post?.field("status")=="HIDDEN")choices["RESTORE_POST"]=t("Restaurer la publication","Restore post")
                else choices["HIDE_POST"]=t("Masquer la publication","Hide post")
            }
            for((action,label) in choices){
                ConfirmAction(t,label,body.take(200).ifBlank{row.field("description")},busy){
                    write{
                        session.validateOperation(page,id)
                        val report=session.call(page.api+"/"+id,"PATCH",JSONObject().put("action",action)).getJSONObject("report")
                        val expected=if(action=="DISMISS")"DISMISSED" else "RESOLVED"
                        check(report.field("id")==id && report.field("status")==expected)
                    }
                }
            }
        }
        Desk.CODES->{
            if(row.optBoolean("active")){
                ConfirmAction(t,t("Révoquer le code","Revoke code"),row.field("code"),busy){
                    write{
                        session.validateOperation(page,id)
                        val code=session.call(page.api,"PATCH",JSONObject().put("id",id).put("active",false)).getJSONObject("promoCode")
                        check(code.field("id")==id && !code.getBoolean("active"))
                    }
                }
            }else Text(t("Code inactif","Inactive code"))
        }
        else->Unit
    }
}

@Composable internal fun AdminPromo(session:JoblySession,t:DeskLanguage,busy:Boolean,write:(suspend ()->Unit)->Unit){
    if(session.role!="admin")return
    var code by remember{mutableStateOf("")}
    var days by remember{mutableStateOf("30")}
    var count by remember{mutableStateOf("1")}
    Text(t("Accès PRO pour les talents","PRO access for talents"),Modifier.semantics{heading()},style=MaterialTheme.typography.titleLarge)
    OutlinedTextField(code,{code=it.uppercase().filter{c->c in 'A'..'Z'||c in '0'..'9'||c=='-'}.take(48)},modifier=Modifier.fillMaxWidth().keepFieldVisible(),enabled=!busy,label={Text(t("Code promotionnel","Promo code"))},singleLine=true)
    OutlinedTextField(days,{days=it.filter(Char::isDigit).take(4)},modifier=Modifier.fillMaxWidth().keepFieldVisible(),keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Number),enabled=!busy,label={Text(t("Durée en jours","Duration in days"))},singleLine=true)
    OutlinedTextField(count,{count=it.filter(Char::isDigit).take(6)},modifier=Modifier.fillMaxWidth().keepFieldVisible(),keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Number),enabled=!busy,label={Text(t("Utilisations maximum","Maximum redemptions"))},singleLine=true)
    val duration=days.toIntOrNull()?:0
    val limit=count.toIntOrNull()?:0
    val invalid=when {
        code.isNotEmpty() && code.length<4->t("Saisissez au moins 4 caractères.","Enter at least 4 characters.")
        duration !in 1..3650->t("Choisissez une durée de 1 à 3 650 jours.","Choose 1 to 3,650 days.")
        limit<1->t("Autorisez au moins une utilisation.","Allow at least one redemption.")
        else->""
    }
    if(invalid.isNotBlank())Text(invalid,Modifier.semantics{liveRegion=LiveRegionMode.Polite},color=MaterialTheme.colorScheme.error)
    ConfirmAction(t,t("Créer le code","Create code"),code+" · "+days+t(" jours · "," days · ")+count+t(" utilisations"," redemptions"),busy||duration !in 1..3650||limit<1||code.length<4){
        write{
            check(session.role=="admin")
            val body=JSONObject().put("scope","TALENT").put("code",code).put("durationDays",duration).put("maxRedemptions",limit)
            val result=session.call(Desk.CODES.api,"POST",body)
            check(result.field("generatedCode")==code && result.getJSONObject("promoCode").field("id").isNotBlank())
        }
    }
}
