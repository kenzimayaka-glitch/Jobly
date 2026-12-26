package com.jobly.android

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import java.net.URI
import java.time.Instant
import org.json.JSONObject

@Composable
internal fun DeskGoalForm(session: JoblySession, t: DeskLanguage, saving: Boolean, write: (suspend () -> Unit) -> Unit, goal: JSONObject? = null) {
    var title by remember(session,goal) { mutableStateOf(goal?.field("title").orEmpty()) }
    var description by remember(session,goal) { mutableStateOf(goal?.field("description").orEmpty()) }
    var horizon by remember(session,goal) { mutableStateOf(goal?.field("horizonMonths").orEmpty()) }
    val months = horizon.toIntOrNull()
    val invalid = horizon.isNotEmpty() && (months == null || months !in 1..60)
    Text(if(goal==null)t("Nouvel objectif", "New goal") else t("Modifier l’objectif","Edit goal"), style = MaterialTheme.typography.titleLarge)
    OutlinedTextField(title, { title = it.take(160) }, Modifier.fillMaxWidth(), enabled = !saving,
        singleLine = true, label = { Text(t("Objectif", "Goal")) })
    OutlinedTextField(description, { description = it.take(2000) }, Modifier.fillMaxWidth(), enabled = !saving,
        label = { Text(t("Description facultative", "Optional description")) })
    OutlinedTextField(horizon, { horizon = it.filter { c -> c in '0'..'9' }.take(3) }, Modifier.fillMaxWidth(),
        enabled = !saving, singleLine = true, isError = invalid,
        label = { Text(t("Échéance en mois (1 à 60, facultatif)", "Months to goal (1 to 60, optional)")) })
    Button(enabled = !saving && !invalid && title.isNotBlank(), onClick = {
        val payload = JSONObject().put("action", "CREATE_GOAL").put("title", title.trim())
        if (description.isNotBlank()) payload.put("description", description.trim())
        if (months != null) payload.put("horizonMonths", months)
        if(goal!=null)payload.put("action","EDIT_GOAL").put("goalId",goal.field("id"))
            .put("expectedUpdatedAt",goal.field("updatedAt")).put("description",description.trim())
            .put("horizonMonths",months ?: JSONObject.NULL)
        write {
            val result = session.call("/career-journey", "POST", payload)
            check(result.getBoolean("ok") && result.getJSONObject("goal").getString("id").isNotBlank())
            if(goal!=null)check(result.getJSONObject("goal").field("id")==goal.field("id"))
        }
    }) { Text(t("Enregistrer l’objectif", "Save goal")) }
}

@Composable
internal fun DeskEventRegistration(event: JSONObject, t: DeskLanguage, session:JoblySession, expired:()->Unit) {
    val handler = LocalUriHandler.current
    var failed by remember(event) { mutableStateOf(false) }
    val mode = event.optString("registrationMode")
    val raw = event.optString("registrationUrl").trim()
    val url = runCatching { URI(raw) }.getOrNull()?.takeIf {
        it.scheme.equals("https", true) && !it.host.isNullOrBlank() && it.rawUserInfo == null
    }
    val cutoff = listOf("registrationDeadline", "endAt").mapNotNull {
        runCatching { Instant.parse(event.getString(it)) }.getOrNull()
    }.minOrNull()
    when {
        mode == "INTERNAL" -> DeskEventBooking(event,t,session,expired)
        mode == "NONE" -> Text(t("Sans inscription.", "No registration required."))
        cutoff != null && !Instant.now().isBefore(cutoff) -> Text(t("Inscriptions closes.", "Registration closed."))
        mode == "EXTERNAL" && url != null -> {
            Text(t("Le site de l’organisateur gère les places et les annulations.",
                "The organizer’s website handles availability and cancellations."))
            OutlinedButton(onClick = {
                failed = runCatching {
                    check(cutoff == null || Instant.now().isBefore(cutoff))
                    handler.openUri(url.toASCIIString())
                }.isFailure
            }) { Text(t("S’inscrire sur ", "Register at ") + url.host) }
            if (failed) Text(t("Ouverture impossible. Actualisez l’événement.", "Could not open. Refresh event details."))
        }
        else -> Text(t("Inscription indisponible dans l’application.", "Registration unavailable in the app."))
    }
}

@Composable
private fun DeskEventBooking(event:JSONObject,t:DeskLanguage,session:JoblySession,expired:()->Unit) {
    val id=event.field("id")
    val scope=rememberCoroutineScope()
    var state by remember(id){mutableStateOf<JSONObject?>(null)}
    var loading by remember(id){mutableStateOf(true)}
    var note by remember(id){mutableStateOf("")}
    suspend fun update(action:String?){
        state=null
        note=""
        try {
            val path="/events/"+localId(id)+"/registration"
            if(action!=null){
                val receipt=session.call(path,"POST",JSONObject().put("action",action))
                check(receipt.field("eventId")==id && receipt.getBoolean("registered")==(action=="REGISTER"))
            }
            val fresh=session.call(path)
            check(fresh.field("eventId")==id && fresh.has("registered") && fresh.has("open"))
            state=fresh
        } catch(e:CancellationException){throw e}
        catch(e:Exception){
            if(e is JoblyFailure && e.status==401)expired()
            else note=if(e is JoblyFailure && e.status==409)
                t("Inscription refusée. Vérifiez les places, les horaires et vos autres événements.",
                  "Registration declined. Check availability, dates and overlapping events.")
                else t("État non confirmé. Rechargez votre inscription.","Status unconfirmed. Reload your registration.")
        } finally {loading=false}
    }
    LaunchedEffect(id){update(null)}
    if(loading)LinearProgressIndicator()
    if(note.isNotBlank())Text(note)
    state?.let{current->
        val registered=current.getBoolean("registered")
        val open=current.getBoolean("open")
        val remaining=current.optInt("remaining",-1)
        if(remaining>=0)Text(t("Places restantes","Seats left")+" · "+remaining)
        if(registered)Text(t("Votre inscription est confirmée.","Your registration is confirmed."))
        if(registered || (open && remaining!=0)){
            val label=if(registered)t("Annuler mon inscription","Cancel registration") else t("M’inscrire","Register")
            ConfirmAction(t,label,label+" · "+event.field("title")+" · "+deskLocalDate(event.field("startAt"),t),loading){
                if(!loading){
                    loading=true
                    scope.launch{update(if(registered)"CANCEL" else "REGISTER")}
                }
            }
        } else Text(if(open)t("Complet","Full") else t("Inscriptions closes.","Registration closed."))
    }
    TextButton(enabled=!loading,onClick={loading=true;scope.launch{update(null)}}){Text(t("Actualiser l’inscription","Refresh registration"))}
}
