package com.jobly.android

import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.KeyboardActions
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
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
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

@Composable internal fun NativeRecoveryScreen(gateway: NativeRecoveryGateway, motion: Boolean, onClose: () -> Unit, onLogin: () -> Unit, presentation:NativeIdentityPresentation=NativeIdentityPresentation(), onLanguage:(String)->Unit={}, onLegacyRecovery:()->Unit=onClose) {
    var language by remember(gateway){mutableStateOf(presentation.language)}
    fun t(fr:String,en:String)=if(language=="ar")arabicIdentity(fr) else if(language=="en")en else fr
    val changeLanguage:(String)->Unit={next->if(next in setOf("fr","en","ar")){language=next;onLanguage(next)}}
    var stage by remember { mutableStateOf("request") }
    var mode by remember { mutableStateOf("password") }
    var email by remember { mutableStateOf("") }
    var identifier by remember { mutableStateOf("") }
    var code by remember { mutableStateOf("") }
    var useLink by remember { mutableStateOf(false) }
    var password by remember { mutableStateOf("") }
    var confirmation by remember { mutableStateOf("") }
    var visible by remember { mutableStateOf(false) }
    var recovered by remember { mutableStateOf("") }
    RemaskWhenPaused { visible=false }
    var isProblem by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val focusManager = LocalFocusManager.current
    val keyboard = LocalSoftwareKeyboardController.current
    val finishInput = KeyboardActions(onDone = { focusManager.clearFocus(force = true); keyboard?.hide() })
    val stageScroll = key(stage) { rememberScrollState() }
    DisposableEffect(gateway) { onDispose { gateway.clear() } }
    BackHandler { if (!busy) onClose() }
    fun submit(action: String) {
        if (busy || !presentation.enabled) return
        visible=false
        isProblem=true
        focusManager.clearFocus(force = true)
        keyboard?.hide()
        val payload = JSONObject().put("action", action)
        when (action) {
            "request" -> {
                if (!android.util.Patterns.EMAIL_ADDRESS.matcher(email.trim()).matches() || email.length > 254) {
                    message = t("Renseignez une adresse e-mail valide.","Enter a valid email address."); return
                }
                payload.put("email", email.trim()).put("identifier", if (mode == "password") identifier.trim() else "").put("mode", mode)
            }
            "verify" -> {
                val tokenHash=if(mode=="password" && BuildConfig.DEBUG)proofFromLink(code,true) else null
                if (tokenHash==null && !NativeRecoveryContract.code(code)) { message = t("Saisissez les 6 à 10 chiffres du code.","Enter the 6–10 digit code."); return }
                if(tokenHash==null)payload.put("code", code) else payload.put("tokenHash",tokenHash)
            }
            "reset" -> {
                if (!NativeRecoveryContract.password(password) || password != confirmation) {
                    message = t("Vérifiez le mot de passe (8 caractères minimum) et sa confirmation.","Check the password (at least 8 characters) and confirmation."); return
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
                    message = if(language=="ar")"تعذّر إكمال العملية. تحقق من البيانات وأعد المحاولة." else if(language=="en") "Recovery failed. Check your details or try again." else body.optString("message").take(300).ifBlank { "Service indisponible. Réessayez." }
                    if (action == "reset" && result.status in listOf(401, 409)) { stage = "request"; password = ""; confirmation = "" }
                } else when (action) {
                    "request" -> if (body.optString("message").isNotBlank()) {
                        code = ""; useLink=false; stage = "verify"; isProblem=false; message = t("Si les informations correspondent à un compte, vous recevrez un e-mail de récupération.","If the details match an account, a recovery email will be sent.")
                    } else message = t("Demande non confirmée.","Request not confirmed.")
                    "verify" -> {
                        if (mode == "identifier" && body.optString("identifier").isNotBlank()) {
                            recovered = body.optString("identifier").take(40); code = ""; stage = "done"; gateway.clear()
                        } else if (mode == "password" && body.optBoolean("verified")) { code = ""; stage = "reset" }
                        else message = t("Vérification non confirmée.","Verification not confirmed.")
                    }
                    "reset" -> if (body.optBoolean("changed")) {
                        password = ""; confirmation = ""; visible=false; stage = "done"; gateway.clear()
                        isProblem=!body.optBoolean("revocationConfirmed")
                        message = if (body.optBoolean("revocationConfirmed")) t("Mot de passe réinitialisé. Reconnectez-vous.","Password reset. Sign in again.")
                            else t("Mot de passe modifié. La révocation complète des anciennes sessions n’a pas été confirmée ; contactez l’assistance.","Password changed. Full session revocation was not confirmed; contact support.")
                    } else message = t("Modification non confirmée.","Change not confirmed.")
                }
            } catch (e: kotlinx.coroutines.CancellationException) { throw e }
            catch (_: Exception) { message = t("Connexion indisponible. Réessayez.","Connection unavailable. Try again.") }
            finally { busy = false }
        }
    }
    val turn=formTurn(when(stage){"request"->if(mode=="password")20 else 21;"verify"->22;"reset"->23;else->null},motion)
    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        BoxWithConstraints(Modifier.fillMaxSize().safeDrawingPadding().imePadding(),contentAlignment=Alignment.TopCenter) {
            val shortWindow=maxHeight<260.dp
            Column(Modifier.widthIn(max=560.dp).fillMaxSize()) {
            BoxWithConstraints(Modifier.weight(1f).fillMaxWidth()) {
            val showPhoto = maxHeight >= 320.dp
                val compact = maxHeight < 560.dp || androidx.compose.ui.platform.LocalDensity.current.fontScale >= 1.5f
            Column(Modifier.fillMaxSize()) {
            if(showPhoto)NativeAuthHero(motion, compact = compact, language = language, turn=turn)
            Column(Modifier.weight(1f).fillMaxWidth().liquidPanel(turn).verticalScroll(stageScroll).padding(horizontal = 16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)) {
                NativeIdentityLanguageControl(language,changeLanguage,!busy)
                Text(when(stage) { "verify" -> t("Vérifiez votre identité","Verify your identity"); "reset" -> t("Nouveau mot de passe","New password"); "done" -> t("Récupération terminée","Recovery completed"); else -> t("Retrouvez votre accès","Recover your access") }, modifier = Modifier.testTag("recovery-stage-"+stage).semantics { heading() }, style = MaterialTheme.typography.headlineSmall)
                        if(stage=="done") NativeOtpSuccess(motion,Modifier.align(Alignment.CenterHorizontally))
                if(!presentation.enabled){Text(t("La récupération par code sera disponible après validation du service d’envoi.","Code recovery is not available yet."));TextButton(onClick=onLegacyRecovery){Text(t("Récupérer par lien e-mail","Recover using an email link"))}}
                else when(stage) {
                    "request" -> {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            RadioButton(mode == "password", { mode = "password" }, enabled = !busy)
                            Text(t("Mot de passe oublié","Forgot password"))
                        }
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            RadioButton(mode == "identifier", { mode = "identifier"; identifier = "" }, enabled = !busy)
                            Text(t("Identifiant oublié","Forgot identifier"))
                        }
                        if (mode == "password") OutlinedTextField(identifier, { identifier = it.take(40) }, Modifier.fillMaxWidth(), enabled = !busy, label = { Text(t("Identifiant (facultatif)","Identifier (optional)")) }, singleLine = true, keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next))
                        OutlinedTextField(
                            email, { email = it.take(254) }, Modifier.fillMaxWidth().testTag("recovery-email"),
                            enabled = !busy, label = { Text(t("Adresse e-mail","Email address")) }, singleLine = true,
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Done),
                            keyboardActions = KeyboardActions(onDone = {
                                // Let the user dismiss the IME before tapping the primary recovery action.
                                // Dismissing the keyboard never submits a request or changes the stage.
                                focusManager.clearFocus(force = true)
                                keyboard?.hide()
                            })
                        )
                    }
                    "verify" -> {
                        val allowLink=mode=="password" && BuildConfig.DEBUG && !BuildConfig.JOBLY_PRODUCTION_ORIGIN
                        if(allowLink)TextButton(enabled=!busy,onClick={code="";useLink=!useLink}){
                            Text(if(useLink)t("Utiliser le code","Use a code") else t("Utiliser un lien de récupération","Use a recovery link"))
                        }
                        if(allowLink && useLink)
                            OutlinedTextField(code,{code=it.trim().take(512)},Modifier.fillMaxWidth().testTag("recovery-link"),enabled=!busy,label={Text(t("Lien de récupération","Recovery link"))},singleLine=true,visualTransformation=PasswordVisualTransformation(), keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Password,imeAction=ImeAction.Done), keyboardActions=finishInput)
                        else IdentitySecret(code,{code=it.filter{ch->ch in '0'..'9'}.take(10)},
                            Modifier.fillMaxWidth(),!busy,t("Code reçu par e-mail (6 à 10 chiffres)","Email code (6–10 digits)"),
                            DeskLanguage(language=="en",language=="ar"),"recovery-code",code=true,
                            options=KeyboardOptions(keyboardType=KeyboardType.NumberPassword,imeAction=ImeAction.Done),actions=finishInput)
                        if(!useLink || !allowLink) ProofProgress(code)
                        TextButton(onClick = { submit("request") }, enabled = !busy) { Text(t("Renvoyer le code","Resend code")) }
                    }
                    "reset" -> {
                        OutlinedTextField(password, { password = it }, Modifier.fillMaxWidth().testTag("recovery-password"), enabled = !busy, label = { Text(t("Nouveau mot de passe","New password")) }, singleLine = true, visualTransformation = if(visible)VisualTransformation.None else PasswordVisualTransformation(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Next))
                        OutlinedTextField(confirmation, { confirmation = it }, Modifier.fillMaxWidth().testTag("recovery-confirmation"), enabled = !busy, label = { Text(t("Confirmer le mot de passe","Confirm password")) }, singleLine = true, visualTransformation = if(visible)VisualTransformation.None else PasswordVisualTransformation(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Done), keyboardActions = finishInput, isError = confirmation.isNotEmpty() && confirmation != password)
                        TextButton(onClick={visible=!visible},enabled=!busy){Text(if(visible) t("Masquer les mots de passe","Hide passwords") else t("Afficher les mots de passe","Show passwords"))}
                        Text(t("8 caractères minimum.","At least 8 characters."),style=MaterialTheme.typography.bodySmall)
                    }
                    "done" -> if (recovered.isNotBlank()) Text(t("Votre identifiant : ","Your identifier: ") + recovered)
                }
                if (message.isNotBlank()) Text(message, Modifier.testTag("recovery-message").semantics { liveRegion = LiveRegionMode.Polite },color=if(isProblem)MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurface)
                if (presentation.enabled && stage != "done") Button(onClick = { submit(stage) }, enabled = !busy, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp).testTag("recovery-submit-"+stage)) {
                    Text(if (busy) t("Veuillez patienter…","Please wait…") else when (stage) { "verify" -> t("Vérifier","Verify"); "reset" -> t("Enregistrer","Save"); else -> t("Recevoir le code","Receive code") })
                }
                TextButton(onClick = onLogin, enabled = !busy, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text(t("Retour à la connexion","Back to sign in")) }
                if (presentation.enabled && stage != "done") TextButton(onClick = onClose, enabled = !busy, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text(t("Autres options de récupération","Other recovery options")) }
            }
            }
            }
            NativeKycFooter(enabled = !busy,language=language,modifier=if(shortWindow)Modifier.heightIn(max=48.dp) else Modifier)
            }
        }
    }
}
