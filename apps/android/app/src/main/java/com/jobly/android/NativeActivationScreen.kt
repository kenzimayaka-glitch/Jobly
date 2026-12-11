package com.jobly.android

import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.URL
import java.text.Normalizer
import java.util.Locale
import javax.net.ssl.HttpsURLConnection

internal object NativeActivationContract {
    fun accepts(url: String, origin: String): Boolean {
        val u = Uri.parse(url)
        return u.scheme == "https" && u.userInfo == null && u.scheme + "://" + u.encodedAuthority == origin &&
            u.encodedPath == "/auth/activation" && u.encodedQuery == null && u.encodedFragment == null
    }
    fun canonical(value: String): String? {
        val normalized = Normalizer.normalize(value.trim(), Normalizer.Form.NFKC).uppercase(Locale.ROOT)
        return normalized.takeIf { it.length in 5..40 && it.matches(Regex("JB-[A-Z0-9]+(?:-[A-Z0-9]+)*")) }
    }
    fun temporaryCode(value: String) = value.matches(Regex("[0-9]{6}"))
    fun emailCode(value: String) = NativeRecoveryContract.code(value)
    fun password(value: String) = NativeRecoveryContract.password(value) && value.any { !it.isWhitespace() }
    fun grant(header: String): String? {
        val pair = header.substringBefore(';').trim()
        if (!pair.startsWith("jobly_activation_v2=")) return null
        val value = pair.substringAfter('=')
        if (value.isEmpty() || header.split(';').any { it.trim().equals("Max-Age=0", true) }) return ""
        return value.takeIf { it.matches(Regex("[-a-fA-F0-9]{36}\\.[a-f0-9]{64}")) }
    }
}
internal enum class ActivationAction(val path: String, val method: String) {
    VERIFY_TEMP("/api/auth/activation", "POST"),
    SETUP("/api/auth/activation", "PUT"),
    REQUEST_EMAIL("/api/auth/activation/contact", "POST"),
    VERIFY_EMAIL("/api/auth/activation/contact", "POST")
}
internal interface NativeActivationGateway {
    suspend fun request(action: ActivationAction, body: JSONObject): NativeRecoveryReply
    fun clear()
}
/** No native login token: only the short-lived activation grant, never written to disk. */
internal class NativeActivationApi(private val origin: String) : NativeActivationGateway {
    @Volatile private var grant = ""
    @Volatile private var closed = false
    override fun clear() { closed = true; grant = "" }
    override suspend fun request(action: ActivationAction, body: JSONObject): NativeRecoveryReply = withContext(Dispatchers.IO) {
        check(!closed)
        val url = URL(origin + action.path)
        require(url.protocol == "https" && url.userInfo == null && url.path == action.path)
        val c = url.openConnection() as HttpsURLConnection
        try {
            c.instanceFollowRedirects = false
            c.useCaches = false
            c.connectTimeout = 15000
            c.readTimeout = 20000
            c.requestMethod = action.method
            c.setRequestProperty("Origin", origin)
            c.setRequestProperty("Content-Type", "application/json")
            c.setRequestProperty("Accept", "application/json")
            c.setRequestProperty("Cache-Control", "no-store")
            if (action == ActivationAction.VERIFY_TEMP) grant = ""
            if (action == ActivationAction.SETUP) {
                check(grant.isNotEmpty()) { "Autorisation expirée" }
                c.setRequestProperty("Cookie", "jobly_activation_v2=" + grant)
            }
            c.doOutput = true
            c.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
            val status = c.responseCode
            if (status in 300..399) throw IllegalStateException("Redirection refusée")
            if (!closed && action in setOf(ActivationAction.VERIFY_TEMP, ActivationAction.SETUP)) {
                c.headerFields.entries.filter { it.key?.equals("Set-Cookie", true) == true }
                    .flatMap { it.value.orEmpty() }.forEach { NativeActivationContract.grant(it)?.let { value -> grant = value } }
            }
            val stream = if (status in 200..299) c.inputStream else c.errorStream
            val raw = stream?.bufferedReader(Charsets.UTF_8)?.use {
                val result = StringBuilder()
                val buffer = CharArray(1024)
                while (true) {
                    val count = it.read(buffer)
                    if (count < 0) break
                    require(result.length + count <= 8192)
                    result.append(buffer, 0, count)
                }
                result.toString().ifBlank { "{}" }
            } ?: "{}"
            if (closed) { grant = ""; throw IllegalStateException("Parcours fermé") }
            val result = JSONObject(raw)
            if (status in 200..299 && action == ActivationAction.VERIFY_TEMP && result.optBoolean("verified") && grant.isEmpty())
                throw IllegalStateException("Autorisation absente")
            if (action == ActivationAction.SETUP && result.optBoolean("configured")) grant = ""
            NativeRecoveryReply(status, result)
        } finally { c.disconnect() }
    }
}

@Composable internal fun NativeActivationScreen(gateway: NativeActivationGateway, motion: Boolean, onClose: () -> Unit, onLogin: () -> Unit) {
    var stage by remember { mutableStateOf("code") }
    var identifier by remember { mutableStateOf("") }
    var code by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var confirmation by remember { mutableStateOf("") }
    var visible by remember { mutableStateOf(false) }
    var requested by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val focus = LocalFocusManager.current
    val scroll = remember(stage) { ScrollState(0) }
    LaunchedEffect(stage) { focus.clearFocus(force = true) }
    DisposableEffect(gateway) { onDispose { gateway.clear() } }
    BackHandler { if (!busy) onClose() }
    fun submit(action: ActivationAction) {
        if (busy) return
        val id = NativeActivationContract.canonical(identifier)
        if (id == null) { message = "Vérifiez votre identifiant JOBLY."; return }
        val payload = JSONObject().put("identifier", id)
        when(action) {
            ActivationAction.VERIFY_TEMP -> {
                if (!NativeActivationContract.temporaryCode(code)) { message = "Saisissez les six chiffres du code."; return }
                payload.put("code", code)
            }
            ActivationAction.SETUP -> {
                if (!NativeActivationContract.password(password) || password != confirmation) {
                    message = "Vérifiez le nouveau mot de passe et sa confirmation (8 caractères minimum)."; return
                }
                payload.put("password", password).put("confirmation", confirmation)
            }
            ActivationAction.REQUEST_EMAIL -> payload.put("action", "request")
            ActivationAction.VERIFY_EMAIL -> {
                if (!NativeActivationContract.emailCode(code)) { message = "Saisissez les 6 à 10 chiffres reçus par e-mail."; return }
                payload.put("action", "verify").put("code", code)
            }
        }
        busy = true; message = ""
        scope.launch {
            try {
                val response = gateway.request(action, payload)
                val body = response.body
                if (response.status !in 200..299) {
                    message = body.optString("message").take(300).ifBlank { "Opération indisponible. Réessayez." }
                    if (action == ActivationAction.SETUP && response.status == 401) {
                        password = ""; confirmation = ""; code = ""; stage = "code"
                    }
                } else when(action) {
                    ActivationAction.VERIFY_TEMP -> {
                        val returned = NativeActivationContract.canonical(body.optString("identifier"))
                        if (body.optBoolean("verified") && returned != null) { identifier = returned; code = ""; stage = "setup" }
                        else message = "Vérification non confirmée."
                    }
                    ActivationAction.SETUP -> {
                        val returned = NativeActivationContract.canonical(body.optString("identifier"))
                        if (body.optBoolean("configured") && body.optBoolean("emailVerificationRequired") && returned != null) {
                            identifier = returned; password = ""; confirmation = ""; code = ""; visible = false; requested = false; stage = "contact"
                            message = "Confirmez votre adresse e-mail pour ouvrir votre accès."
                        } else message = "Activation non confirmée."
                    }
                    ActivationAction.REQUEST_EMAIL -> if (body.optString("message").isNotBlank()) {
                        requested = true; code = ""; message = "Si votre accès est configuré, un code sera envoyé à l’adresse associée."
                    } else message = "Demande non confirmée."
                    ActivationAction.VERIFY_EMAIL -> if (body.optBoolean("activated")) {
                        code = ""; stage = "done"; gateway.clear(); message = "Compte activé. Reconnectez-vous."
                    } else message = "Activation non confirmée."
                }
            } catch (e: kotlinx.coroutines.CancellationException) { throw e }
            catch (_: Exception) { message = "Service indisponible. Réessayez ou contactez l’assistance." }
            finally { busy = false }
        }
    }
    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        Column(Modifier.fillMaxSize().safeDrawingPadding().imePadding()) {
            BoxWithConstraints(Modifier.weight(1f).fillMaxWidth()) {
                val compact = maxHeight < 420.dp
                Column(Modifier.fillMaxSize()) {
                    NativeAuthHero(motion, compact = compact)
                    Column(Modifier.weight(1f).fillMaxWidth().verticalScroll(scroll).padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(when(stage) { "setup" -> "Activez votre accès"; "contact" -> "Confirmez votre e-mail"; "done" -> "Compte activé"; else -> "Première connexion" }, style = MaterialTheme.typography.headlineSmall)
                        if (stage != "done") {
                            if (stage == "setup") {
                                OutlinedTextField(identifier.removePrefix("JB-"), { identifier = "JB-" + it.take(37) }, Modifier.fillMaxWidth(),
                                    enabled = !busy, label = { Text("Nouvel identifiant") }, prefix = { Text("JB-") }, singleLine = true)
                                val transformation = if (visible) VisualTransformation.None else PasswordVisualTransformation()
                                OutlinedTextField(password, { password = it }, Modifier.fillMaxWidth().testTag("activation-new-password"), enabled = !busy,
                                    label = { Text("Nouveau mot de passe") }, visualTransformation = transformation, singleLine = true,
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password))
                                OutlinedTextField(confirmation, { confirmation = it }, Modifier.fillMaxWidth().testTag("activation-confirm-password"), enabled = !busy,
                                    label = { Text("Confirmer le mot de passe") }, visualTransformation = transformation, singleLine = true,
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password))
                                TextButton(onClick = { visible = !visible }, enabled = !busy) { Text(if (visible) "Masquer les mots de passe" else "Afficher les mots de passe") }
                                Text("8 caractères minimum. Le préfixe JB- est conservé.", style = MaterialTheme.typography.bodySmall)
                            } else {
                                OutlinedTextField(identifier, { identifier = it.take(40); if (stage == "contact") { requested = false; code = "" } }, Modifier.fillMaxWidth(),
                                    enabled = !busy, label = { Text("Identifiant") }, singleLine = true)
                                if (stage == "code" || requested) OutlinedTextField(code, { code = it.filter { ch -> ch in '0'..'9' }.take(if (stage == "code") 6 else 10) }, Modifier.fillMaxWidth(),
                                    enabled = !busy, label = { Text(if (stage == "code") "Code temporaire (6 chiffres)" else "Code reçu par e-mail (6 à 10 chiffres)") },
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), singleLine = true)
                            }
                            if (message.isNotBlank()) Text(message, Modifier.semantics { liveRegion = LiveRegionMode.Polite })
                            Button(onClick = { submit(when(stage) { "setup" -> ActivationAction.SETUP; "contact" -> if (requested) ActivationAction.VERIFY_EMAIL else ActivationAction.REQUEST_EMAIL; else -> ActivationAction.VERIFY_TEMP }) },
                                modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp), enabled = !busy) {
                                Text(if (busy) "Veuillez patienter…" else when(stage) { "setup" -> "Configurer mon compte"; "contact" -> if (requested) "Confirmer" else "Recevoir le code"; else -> "Continuer" })
                            }
                            if (stage == "code") TextButton(onClick = { stage = "contact"; code = ""; requested = false; message = "" }, enabled = !busy) { Text("J’ai déjà configuré mon compte : confirmer mon e-mail") }
                            if (stage == "contact" && requested) TextButton(onClick = { submit(ActivationAction.REQUEST_EMAIL) }, enabled = !busy) { Text("Renvoyer le code") }
                            TextButton(onClick = onClose, enabled = !busy, modifier = Modifier.heightIn(min = 48.dp)) { Text("Autres options d’activation") }
                        } else Text(message, Modifier.semantics { liveRegion = LiveRegionMode.Polite })
                        TextButton(onClick = onLogin, enabled = !busy, modifier = Modifier.heightIn(min = 48.dp)) { Text("Retour à la connexion") }
                    }
                }
            }
            NativeKycFooter(enabled = !busy)
        }
    }
}
