package com.jobly.android

import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.heading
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

internal data class NativeIdentityPresentation(val language:String="fr",val enabled:Boolean=true) {
    companion object {
        fun parse(raw:String?):NativeIdentityPresentation? {
            if(raw=="open")return NativeIdentityPresentation()
            val parts=raw?.split(":")?:return null
            if(parts.size!=3||parts[0]!="open"||parts[1] !in setOf("fr","en")||parts[2] !in setOf("enabled","disabled"))return null
            return NativeIdentityPresentation(parts[1],parts[2]=="enabled")
        }
    }
}

@Composable internal fun NativeIdentityLanguageControl(language:String,onChange:(String)->Unit,enabled:Boolean){
    Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.End){
        for(lang in listOf("fr","en","ar")) FilterChip(selected=language==lang,onClick={onChange(lang)},enabled=enabled,label={Text(lang.uppercase(java.util.Locale.ROOT))})
    }
}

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

@Composable internal fun NativeActivationScreen(gateway: NativeActivationGateway, motion: Boolean, onClose: () -> Unit, onLogin: () -> Unit, presentation:NativeIdentityPresentation=NativeIdentityPresentation(), onLanguage:(String)->Unit={}) {
    var language by remember(gateway){mutableStateOf(presentation.language)}
    fun t(fr:String,en:String)=if(language=="ar")arabicIdentity(fr) else if(language=="en")en else fr
    val changeLanguage:(String)->Unit={next->if(next in setOf("fr","en","ar")){language=next;onLanguage(next)}}
    var stage by remember { mutableStateOf("code") }
    var identifier by remember { mutableStateOf("") }
    var code by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var confirmation by remember { mutableStateOf("") }
    var visible by remember { mutableStateOf(false) }
    var requested by remember { mutableStateOf(false) }
    RemaskWhenPaused { visible=false }
    var isProblem by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val focus = LocalFocusManager.current
    val keyboard = LocalSoftwareKeyboardController.current
    val scroll = remember(stage) { ScrollState(0) }
    LaunchedEffect(stage) { focus.clearFocus(force = true) }
    DisposableEffect(gateway) { onDispose { gateway.clear() } }
    BackHandler { if (!busy) onClose() }
    fun submit(action: ActivationAction) {
        if (busy || !presentation.enabled) return
        visible=false
        isProblem=true
        val id = NativeActivationContract.canonical(identifier)
        if (id == null) { message = t("Vérifiez votre identifiant JOBLY.","Check your JOBLY identifier."); return }
        val payload = JSONObject().put("identifier", id)
        when(action) {
            ActivationAction.VERIFY_TEMP -> {
                if (!NativeActivationContract.temporaryCode(code)) { message = t("Saisissez les six chiffres du code.","Enter the six-digit code."); return }
                payload.put("code", code)
            }
            ActivationAction.SETUP -> {
                if (!NativeActivationContract.password(password) || password != confirmation) {
                    message = t("Vérifiez le nouveau mot de passe et sa confirmation (8 caractères minimum).","Check the new password and confirmation (at least 8 characters)."); return
                }
                payload.put("password", password).put("confirmation", confirmation)
            }
            ActivationAction.REQUEST_EMAIL -> payload.put("action", "request")
            ActivationAction.VERIFY_EMAIL -> {
                if (!NativeActivationContract.emailCode(code)) { message = t("Saisissez les 6 à 10 chiffres reçus par e-mail.","Enter the 6–10 digit email code."); return }
                payload.put("action", "verify").put("code", code)
            }
        }
        focus.clearFocus(force = true); keyboard?.hide()
        busy = true; message = ""
        scope.launch {
            try {
                val response = gateway.request(action, payload)
                val body = response.body
                if (response.status !in 200..299) {
                    message = if(language=="ar")"تعذّر إكمال العملية. تحقق من البيانات وأعد المحاولة." else if(language=="en") "Activation failed. Check your details or try again." else body.optString("message").take(300).ifBlank { "Opération indisponible. Réessayez." }
                    if (action == ActivationAction.SETUP && response.status == 401) {
                        password = ""; confirmation = ""; code = ""; stage = "code"
                    }
                } else when(action) {
                    ActivationAction.VERIFY_TEMP -> {
                        val returned = NativeActivationContract.canonical(body.optString("identifier"))
                        if (body.optBoolean("verified") && returned != null) { identifier = returned; code = ""; stage = "setup" }
                        else message = t("Vérification non confirmée.","Verification not confirmed.")
                    }
                    ActivationAction.SETUP -> {
                        val returned = NativeActivationContract.canonical(body.optString("identifier"))
                        if (body.optBoolean("configured") && body.optBoolean("emailVerificationRequired") && returned != null) {
                            identifier = returned; password = ""; confirmation = ""; code = ""; visible = false; requested = false; stage = "contact"
                            isProblem=false; message = t("Confirmez votre adresse e-mail pour ouvrir votre accès.","Confirm your email to open your account.")
                        } else message = t("Activation non confirmée.","Activation not confirmed.")
                    }
                    ActivationAction.REQUEST_EMAIL -> if (body.optString("message").isNotBlank()) {
                        requested = true; code = ""; isProblem=false; message = t("Si votre accès est configuré, un code sera envoyé à l’adresse associée.","If your access is configured, a code will be sent to the associated email.")
                    } else message = t("Demande non confirmée.","Request not confirmed.")
                    ActivationAction.VERIFY_EMAIL -> if (body.optBoolean("activated")) {
                        code = ""; stage = "done"; gateway.clear(); isProblem=false; message = t("Compte activé. Reconnectez-vous.","Account activated. Sign in again.")
                    } else message = t("Activation non confirmée.","Activation not confirmed.")
                }
            } catch (e: kotlinx.coroutines.CancellationException) { throw e }
            catch (_: Exception) { message = t("Service indisponible. Réessayez ou contactez l’assistance.","Service unavailable. Try again or contact support.") }
            finally { busy = false }
        }
    }
    val turn=formTurn(when(stage){"code"->30;"setup"->31;"contact"->if(requested)33 else 32;else->null},motion)
    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        BoxWithConstraints(Modifier.fillMaxSize().safeDrawingPadding().imePadding(),contentAlignment=Alignment.TopCenter) {
            val shortWindow=maxHeight<260.dp
            Column(Modifier.widthIn(max=560.dp).fillMaxSize()) {
            BoxWithConstraints(Modifier.weight(1f).fillMaxWidth()) {
                val showPhoto = maxHeight >= 320.dp
                val compact = maxHeight < 560.dp || androidx.compose.ui.platform.LocalDensity.current.fontScale >= 1.5f
                Column(Modifier.fillMaxSize()) {
                    if(showPhoto)NativeAuthHero(motion, compact = compact, language = language, turn=turn)
                    Column(Modifier.weight(1f).fillMaxWidth().liquidPanel(turn).verticalScroll(scroll).padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        NativeIdentityLanguageControl(language,changeLanguage,!busy)
                        Text(when(stage) { "setup" -> t("Activez votre accès","Set up your access"); "contact" -> t("Confirmez votre e-mail","Confirm your email"); "done" -> t("Compte activé","Account activated"); else -> t("Première connexion","First sign-in") }, modifier=Modifier.testTag("activation-stage-"+stage).semantics { heading() }, style = MaterialTheme.typography.headlineSmall)
                        if(stage=="done") NativeOtpSuccess(motion,Modifier.align(Alignment.CenterHorizontally))
                        if(!presentation.enabled) Text(t("Ce parcours n’est pas encore disponible.","This flow is not available yet."))
                        else if (stage != "done") {
                            if (stage == "setup") {
                                OutlinedTextField(identifier.removePrefix("JB-"), { identifier = "JB-" + it.take(37) }, Modifier.fillMaxWidth(),
                                    enabled = !busy, label = { Text(t("Nouvel identifiant","New identifier")) }, prefix = { Text("JB-") }, singleLine = true)
                                val transformation = if (visible) VisualTransformation.None else PasswordVisualTransformation()
                                OutlinedTextField(password, { password = it }, Modifier.fillMaxWidth().testTag("activation-new-password"), enabled = !busy,
                                    label = { Text(t("Nouveau mot de passe","New password")) }, visualTransformation = transformation, singleLine = true,
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password))
                                OutlinedTextField(confirmation, { confirmation = it }, Modifier.fillMaxWidth().testTag("activation-confirm-password"), enabled = !busy,
                                    label = { Text(t("Confirmer le mot de passe","Confirm password")) }, visualTransformation = transformation, singleLine = true,
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password))
                                TextButton(onClick = { visible = !visible }, enabled = !busy) { Text(if (visible) t("Masquer les mots de passe","Hide passwords") else t("Afficher les mots de passe","Show passwords")) }
                                Text(t("8 caractères minimum. Le préfixe JB- est conservé.","At least 8 characters. The JB- prefix stays fixed."), style = MaterialTheme.typography.bodySmall)
                            } else {
                                OutlinedTextField(identifier, { identifier = it.take(40); if (stage == "contact") { requested = false; code = "" } }, Modifier.fillMaxWidth(),
                                    enabled = !busy, label = { Text(t("Identifiant","Identifier")) }, singleLine = true)
                                if (stage == "code" || requested) IdentitySecret(code,
                                    {code=it.filter{ch->ch in '0'..'9'}.take(if(stage=="code")6 else 10)},
                                    Modifier.fillMaxWidth(),!busy,if(stage=="code")t("Code temporaire (6 chiffres)","Temporary code (6 digits)") else t("Code reçu par e-mail (6 à 10 chiffres)","Email code (6–10 digits)"),
                                    DeskLanguage(language=="en",language=="ar"),"activation-code-"+stage,code=true,
                                    options=KeyboardOptions(keyboardType=KeyboardType.NumberPassword,imeAction=ImeAction.Done),
                                    actions=KeyboardActions(onDone={
                                        if(stage=="code")submit(ActivationAction.VERIFY_TEMP)
                                        else if(stage=="contact" && requested)submit(ActivationAction.VERIFY_EMAIL)
                                    }))
                                if(stage=="code" || requested) ProofProgress(code)
                            }
                            if (message.isNotBlank()) Text(message, Modifier.semantics { liveRegion = LiveRegionMode.Polite },color=if(isProblem)MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurface)
                            Button(colors=authCtaColors(),onClick = { submit(when(stage) { "setup" -> ActivationAction.SETUP; "contact" -> if (requested) ActivationAction.VERIFY_EMAIL else ActivationAction.REQUEST_EMAIL; else -> ActivationAction.VERIFY_TEMP }) },
                                modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp).testTag("activation-submit-"+stage), enabled = !busy) {
                                Text(if (busy) t("Veuillez patienter…","Please wait…") else when(stage) { "setup" -> t("Configurer mon compte","Set up my account"); "contact" -> if (requested) t("Confirmer","Confirm") else t("Recevoir le code","Receive code"); else -> t("Continuer","Continue") })
                            }
                            if (stage == "code") TextButton(onClick = { stage = "contact"; code = ""; requested = false; message = "" }, enabled = !busy) { Text(t("J’ai déjà configuré mon compte : confirmer mon e-mail","I already set up my account: confirm email")) }
                            if (stage == "contact" && requested) TextButton(onClick = { submit(ActivationAction.REQUEST_EMAIL) }, enabled = !busy) { Text(t("Renvoyer le code","Resend code")) }
                            TextButton(onClick = onClose, enabled = !busy, modifier = Modifier.heightIn(min = 48.dp)) { Text(t("Autres options d’activation","Other activation options")) }
                        } else Text(message, Modifier.semantics { liveRegion = LiveRegionMode.Polite })
                        TextButton(onClick = onLogin, enabled = !busy, modifier = Modifier.heightIn(min = 48.dp)) { Text(t("Retour à la connexion","Back to sign in")) }
                    }
                }
            }
            NativeKycFooter(enabled = !busy,language=language,modifier=if(shortWindow)Modifier.heightIn(max=48.dp) else Modifier)
            }
        }
    }
}
