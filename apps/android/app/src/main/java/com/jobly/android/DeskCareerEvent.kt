package com.jobly.android

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import java.net.URI
import java.time.Instant
import org.json.JSONObject

@Composable
internal fun DeskGoalForm(session: JoblySession, t: DeskLanguage, saving: Boolean, write: (suspend () -> Unit) -> Unit) {
    var title by remember(session) { mutableStateOf("") }
    var description by remember(session) { mutableStateOf("") }
    var horizon by remember(session) { mutableStateOf("") }
    val months = horizon.toIntOrNull()
    val invalid = horizon.isNotEmpty() && (months == null || months !in 1..60)
    Text(t("Nouvel objectif", "New goal"), style = MaterialTheme.typography.titleLarge)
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
        write {
            val result = session.call("/career-journey", "POST", payload)
            check(result.getBoolean("ok") && result.getJSONObject("goal").getString("id").isNotBlank())
        }
    }) { Text(t("Enregistrer l’objectif", "Save goal")) }
}

@Composable
internal fun DeskEventRegistration(event: JSONObject, t: DeskLanguage) {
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
