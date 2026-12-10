package com.jobly.android

import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.URL
import javax.net.ssl.HttpsURLConnection

internal object NativeRecoveryContract {
    fun accepts(url: String, origin: String): Boolean {
        val u = Uri.parse(url)
        return u.scheme == "https" && u.userInfo == null &&
            u.scheme + "://" + u.encodedAuthority == origin &&
            u.encodedPath == "/auth/recovery" && u.encodedQuery == null && u.encodedFragment == null
    }
    fun code(value: String) = value.matches(Regex("[0-9]{6,10}"))
    fun password(value: String) = value.codePointCount(0, value.length) in 8..64 && value.toByteArray(Charsets.UTF_8).size <= 72
    fun proof(header: String): String? {
        val pair = header.substringBefore(';').trim()
        if (!pair.startsWith("jobly_recovery_v2=")) return null
        val value = pair.substringAfter('=')
        if (value.isEmpty() || header.split(';').any { it.trim().equals("Max-Age=0", true) }) return ""
        return value.takeIf { it.length <= 3900 && it.matches(Regex("[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+")) }
    }
}
internal data class NativeRecoveryReply(val status: Int, val body: JSONObject)
internal interface NativeRecoveryGateway {
    suspend fun request(payload: JSONObject): NativeRecoveryReply
    fun clear()
}

/** One recovery proof in memory, isolated from WebView cookies and all account sessions. */
internal class NativeRecoveryApi(private val origin: String) : NativeRecoveryGateway {
    @Volatile private var proof = ""
    @Volatile private var closed = false
    override fun clear() { closed = true; proof = "" }
    override suspend fun request(payload: JSONObject): NativeRecoveryReply = withContext(Dispatchers.IO) {
        check(!closed)
        val endpoint = origin + "/api/auth/recovery"
        val url = URL(endpoint)
        require(url.protocol == "https" && url.userInfo == null && url.path == "/api/auth/recovery")
        val c = url.openConnection() as HttpsURLConnection
        try {
            c.instanceFollowRedirects = false
            c.useCaches = false
            c.connectTimeout = 15000
            c.readTimeout = 20000
            c.requestMethod = "POST"
            c.setRequestProperty("Origin", origin)
            c.setRequestProperty("Content-Type", "application/json")
            c.setRequestProperty("Accept", "application/json")
            c.setRequestProperty("Cache-Control", "no-store")
            if (payload.optString("action") == "request") proof = ""
            if (proof.isNotEmpty()) c.setRequestProperty("Cookie", "jobly_recovery_v2=" + proof)
            c.doOutput = true
            c.outputStream.use { it.write(payload.toString().toByteArray(Charsets.UTF_8)) }
            val status = c.responseCode
            if (status in 300..399) throw IllegalStateException("Redirection refusée")
            if (!closed) c.headerFields.entries.filter { it.key?.equals("Set-Cookie", true) == true }
                .flatMap { it.value.orEmpty() }.forEach { NativeRecoveryContract.proof(it)?.let { value -> proof = value } }
            val stream = if (status in 200..299) c.inputStream else c.errorStream
            val body = stream?.bufferedReader(Charsets.UTF_8)?.use {
                val buffer = CharArray(1024)
                val result = StringBuilder()
                while (true) {
                    val count = it.read(buffer)
                    if (count < 0) break
                    require(result.length + count <= 8192) { "Réponse trop longue" }
                    result.append(buffer, 0, count)
                }
                result.toString().ifBlank { "{}" }
            } ?: "{}"
            if (closed) { proof = ""; throw IllegalStateException("Parcours fermé") }
            val parsed = JSONObject(body)
            if (status in 200..299 && payload.optString("action") == "request" && proof.isEmpty())
                throw IllegalStateException("Preuve de récupération absente")
            NativeRecoveryReply(status, parsed)
        } finally { c.disconnect() }
    }
}

@Composable internal fun NativeRecoveryScreen(gateway: NativeRecoveryGateway, motion: Boolean, onClose: () -> Unit, onLogin: () -> Unit) {
    var stage by remember { mutableStateOf("request") }
    var mode by remember { mutableStateOf("password") }
    var email by remember { mutableStateOf("") }
    var identifier by remember { mutableStateOf("") }
    var code by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var confirmation by remember { mutableStateOf("") }
    var recovered by remember { mutableStateOf("") }
    var message by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    DisposableEffect(gateway) { onDispose { gateway.clear() } }
    BackHandler { if (!busy) onClose() }
    fun submit(action: String) {
        if (busy) return
        val payload = JSONObject().put("action", action)
        when (action) {
            "request" -> {
                if (!android.util.Patterns.EMAIL_ADDRESS.matcher(email.trim()).matches() || email.length > 254) {
                    message = "Renseignez une adresse e-mail valide."; return
                }
                payload.put("email", email.trim()).put("identifier", if (mode == "password") identifier.trim() else "").put("mode", mode)
            }
            "verify" -> {
                if (!NativeRecoveryContract.code(code)) { message = "Saisissez les 6 à 10 chiffres du code."; return }
                payload.put("code", code)
            }
            "reset" -> {
                if (!NativeRecoveryContract.password(password) || password != confirmation) {
                    message = "Vérifiez le mot de passe (8 caractères minimum) et sa confirmation."; return
                }
                payload.put("password", password).put("confirmation", confirmation)
            }
            else -> return
        }
        busy = true; message = ""
        scope.launch {
            try {
                val result = gateway.request(payload)
                val body = result.body
                if (result.status !in 200..299) {
                    message = body.optString("message").take(300).ifBlank { "Service indisponible. Réessayez." }
                    if (action == "reset" && result.status in listOf(401, 409)) { stage = "request"; password = ""; confirmation = "" }
                } else when (action) {
                    "request" -> if (body.optString("message").isNotBlank()) {
                        code = ""; stage = "verify"; message = "Si les informations correspondent à un compte, vous recevrez un e-mail de récupération."
                    } else message = "Demande non confirmée."
                    "verify" -> {
                        if (mode == "identifier" && body.optString("identifier").isNotBlank()) {
                            recovered = body.optString("identifier").take(40); code = ""; stage = "done"; gateway.clear()
                        } else if (mode == "password" && body.optBoolean("verified")) { code = ""; stage = "reset" }
                        else message = "Vérification non confirmée."
                    }
                    "reset" -> if (body.optBoolean("changed")) {
                        password = ""; confirmation = ""; stage = "done"; gateway.clear()
                        message = if (body.optBoolean("revocationConfirmed")) "Mot de passe réinitialisé. Reconnectez-vous."
                            else "Mot de passe modifié. La révocation complète des anciennes sessions n’a pas été confirmée ; contactez l’assistance."
                    } else message = "Modification non confirmée."
                }
            } catch (e: kotlinx.coroutines.CancellationException) { throw e }
            catch (_: Exception) { message = "Connexion indisponible. Réessayez." }
            finally { busy = false }
        }
    }
    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        Column(Modifier.fillMaxSize().safeDrawingPadding().imePadding()) {
            BoxWithConstraints(Modifier.weight(1f).fillMaxWidth()) {
            val compact = maxHeight < 420.dp
            Column(Modifier.fillMaxSize()) {
            NativeAuthHero(motion, compact = compact)
            Column(Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(when(stage) { "verify" -> "Vérifiez votre identité"; "reset" -> "Nouveau mot de passe"; "done" -> "Récupération terminée"; else -> "Retrouvez votre accès" }, style = MaterialTheme.typography.headlineSmall)
                when(stage) {
                    "request" -> {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            RadioButton(mode == "password", { mode = "password" }, enabled = !busy)
                            Text("Mot de passe oublié")
                        }
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            RadioButton(mode == "identifier", { mode = "identifier"; identifier = "" }, enabled = !busy)
                            Text("Identifiant oublié")
                        }
                        if (mode == "password") OutlinedTextField(identifier, { identifier = it.take(40) }, Modifier.fillMaxWidth(), enabled = !busy, label = { Text("Identifiant (facultatif)") }, singleLine = true)
                        OutlinedTextField(email, { email = it.take(254) }, Modifier.fillMaxWidth(), enabled = !busy, label = { Text("Adresse e-mail") }, singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email))
                    }
                    "verify" -> {
                        OutlinedTextField(code, { code = it.filter { ch -> ch in '0'..'9' }.take(10) }, Modifier.fillMaxWidth(), enabled = !busy, label = { Text("Code reçu par e-mail (6 à 10 chiffres)") }, singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
                        TextButton(onClick = { submit("request") }, enabled = !busy) { Text("Renvoyer le code") }
                    }
                    "reset" -> {
                        OutlinedTextField(password, { password = it }, Modifier.fillMaxWidth(), enabled = !busy, label = { Text("Nouveau mot de passe") }, singleLine = true, visualTransformation = PasswordVisualTransformation(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password))
                        OutlinedTextField(confirmation, { confirmation = it }, Modifier.fillMaxWidth(), enabled = !busy, label = { Text("Confirmer le mot de passe") }, singleLine = true, visualTransformation = PasswordVisualTransformation(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password))
                    }
                    "done" -> if (recovered.isNotBlank()) Text("Votre identifiant : " + recovered)
                }
                if (message.isNotBlank()) Text(message, Modifier.semantics { liveRegion = LiveRegionMode.Polite })
                if (stage != "done") Button(onClick = { submit(stage) }, enabled = !busy, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) {
                    Text(if (busy) "Veuillez patienter…" else when (stage) { "verify" -> "Vérifier"; "reset" -> "Enregistrer"; else -> "Recevoir le code" })
                }
                TextButton(onClick = onLogin, enabled = !busy, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text("Retour à la connexion") }
                if (stage != "done") TextButton(onClick = onClose, enabled = !busy, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text("Autres options de récupération") }
            }
            }
            }
            Text("© ${java.util.Calendar.getInstance().get(java.util.Calendar.YEAR)} NAXA", Modifier.align(Alignment.CenterHorizontally).padding(8.dp), style = MaterialTheme.typography.bodySmall)
        }
    }
}
