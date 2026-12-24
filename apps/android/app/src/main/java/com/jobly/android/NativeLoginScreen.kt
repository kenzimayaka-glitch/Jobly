package com.jobly.android

import android.net.Uri
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.unit.dp

internal object NativeLoginContract {
    fun accepts(url: String, origin: String): Boolean {
        val uri = Uri.parse(url)
        val expected = Uri.parse(origin)
        return uri.scheme == "https" && expected.scheme == "https" &&
            uri.encodedAuthority == expected.encodedAuthority && uri.userInfo == null &&
            ((uri.encodedPath.isNullOrEmpty() || uri.encodedPath == "/") && (uri.encodedQuery == null || uri.encodedQuery == "screen=login") ||
             uri.encodedPath in setOf("/partner/login","/institution/login") && uri.encodedQuery == null) &&
            uri.encodedFragment == null
    }
    fun scopedDestination(state: NativeLoginState, action: String): String? {
        if (state.busy || state.route !in setOf("/partner/login","/institution/login")) return null
        return when (action) {
            "activation" -> if(state.activation) "/auth/activation" else null
            "recovery" -> if(state.recovery) "/?screen=forgot" else null
            else -> null
        }
    }
    fun validIdentifier(value: String) = value.trim().length in 1..40
    fun validNonce(value: String) = value.matches(Regex("[A-Za-z0-9-]{20,80}"))
    fun error(value: String) = when (value) {
        "Identifiant incorrect.", "Mot de passe incorrect.", "Activation requise.",
        "Username ou mot de passe incorrect.", "Trop de tentatives. Patientez quelques instants puis réessayez.",
        "Connexion indisponible. Réessayez.", "Une habilitation institutionnelle active est requise.", "Ce compte n’est pas un prestataire Mobility actif et vérifié." -> value
        else -> "Connexion impossible. Réessayez."
    }
}

internal data class NativeLoginState(val nonce: String, val busy: Boolean = false, val error: String? = null, val route:String = "/", val activation:Boolean = false, val recovery:Boolean = false)

@Composable
internal fun NativeLoginScreen(state: NativeLoginState, motion: Boolean,
    onSubmit: (String, String, Boolean) -> Unit, onClose: () -> Unit, onScopedAction: (String) -> Unit = {}) {
    // Deliberately not rememberSaveable: no credentials in Bundle or durable storage.
    var identifier by remember(state.nonce, state.route) { mutableStateOf("") }
    var password by remember(state.nonce, state.route) { mutableStateOf("") }
    var reveal by remember(state.nonce, state.route) { mutableStateOf(false) }
    var keepSession by remember(state.nonce, state.route) { mutableStateOf(false) }
    val scoped=state.route in setOf("/partner/login","/institution/login")
    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        Column(Modifier.fillMaxSize().safeDrawingPadding().imePadding(), horizontalAlignment = Alignment.CenterHorizontally) {
            BoxWithConstraints(Modifier.weight(1f).fillMaxWidth()) {
            val compact = maxHeight < 420.dp
            Column(Modifier.fillMaxSize(), horizontalAlignment = Alignment.CenterHorizontally) {
            NativeAuthHero(motion, compact = compact)
            Column(Modifier.weight(1f).widthIn(max = 520.dp).fillMaxWidth().verticalScroll(rememberScrollState()).padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(when(state.route){"/partner/login"->"Connexion partenaire Mobility";"/institution/login"->"Connexion institutionnelle";else->"Connexion"}, style = MaterialTheme.typography.headlineSmall)
                if(scoped) Text(if(state.route=="/institution/login") "Utilisez les identifiants remis par votre référent Jobly." else "Utilisez votre compte JOBLY (identifiant et mot de passe).", style=MaterialTheme.typography.bodyMedium)
                OutlinedTextField(identifier, { identifier = it.take(if(scoped)40 else 80) }, Modifier.fillMaxWidth(),
                    enabled = !state.busy, label = { Text("Identifiant") }, singleLine = true)
                OutlinedTextField(password, { password = if(scoped)it.take(512) else it }, Modifier.fillMaxWidth(),
                    enabled = !state.busy, label = { Text("Mot de passe") }, singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                    visualTransformation = if (reveal) VisualTransformation.None else PasswordVisualTransformation(),
                    trailingIcon = { TextButton(onClick = { reveal = !reveal }, enabled = !state.busy) {
                        Text(if (reveal) "Masquer" else "Afficher")
                    } })
                if(state.route=="/" || state.route.isEmpty()) Row(verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(keepSession, { keepSession = it }, enabled = !state.busy)
                    Text("Rester connecté")
                }
                state.error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                Button(onClick = {
                    onSubmit(identifier.trim(), password, keepSession)
                    password = ""; reveal = false
                }, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp),
                    enabled = !state.busy && NativeLoginContract.validIdentifier(identifier) && password.isNotEmpty()) {
                    if (state.busy) {
                        CircularProgressIndicator(Modifier.size(20.dp), strokeWidth = 2.dp)
                        Spacer(Modifier.width(8.dp))
                    }
                    Text(if (state.busy) "Connexion en cours…" else "Se connecter")
                }
                if(!scoped && BuildConfig.DEBUG && android.net.Uri.parse(BuildConfig.JOBLY_BASE_URL).host!="jobly-c0651.vercel.app"){
                    val context=androidx.compose.ui.platform.LocalContext.current
                    TextButton(enabled=!state.busy,onClick={
                        password=""
                        reveal=false
                        context.startActivity(android.content.Intent(context,JoblyDeskActivity::class.java))
                    }){ Text("Connexion Android directe") }
                }
                if(scoped && state.activation) TextButton(onClick={password="";reveal=false;onScopedAction("activation")}, modifier=Modifier.fillMaxWidth().heightIn(min=48.dp),enabled=!state.busy){Text("Première connexion")}
                if(scoped && state.recovery) TextButton(onClick={password="";reveal=false;onScopedAction("recovery")}, modifier=Modifier.fillMaxWidth().heightIn(min=48.dp),enabled=!state.busy){Text("Mot de passe oublié")}
                if(state.route=="/institution/login") Text("Pour un nouvel accès, contactez votre référent Jobly.",style=MaterialTheme.typography.bodySmall)
                TextButton(onClick = { password = ""; reveal = false; onClose() },
                    modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp), enabled = !state.busy) {
                    Text(if(scoped) "Retour" else "Autres options de connexion")
                }
            }
            }
            }
            NativeKycFooter(enabled = !state.busy)
        }
    }
}
