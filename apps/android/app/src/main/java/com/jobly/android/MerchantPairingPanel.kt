package com.jobly.android

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.LocalActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.SecureFlagPolicy
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

private const val MTN_PROVIDER = "SMS_MTN"
private const val ORANGE_PROVIDER = "SMS_ORANGE"
private val merchantAccountPattern = Regex("""\+?[0-9 ]+""")
private val merchantCodePattern = Regex("[A-Za-z0-9_-]{1,40}")
private fun operatorName(provider: String) = when (provider) {
    MTN_PROVIDER -> "MTN"
    ORANGE_PROVIDER -> "Orange"
    else -> "—"
}

@Composable
private fun MerchantInputs(form: MerchantForm, t: DeskLanguage) {
    val focus = LocalFocusManager.current
    val ready = !form.busy && form.question == null
    val name = operatorName(form.provider)
    val account = form.account.trim()
    val configured = form.config?.takeIf { it.active }
    val validAccount = merchantAccountPattern.matches(account) && account.count { it in '0'..'9' } in 9..15
    val matches = validAccount && configured != null && accountDigits(account) == accountDigits(configured.account)
    val validCode = merchantCodePattern.matches(form.code)
    val senders = remember(form.senders) { form.senderList }
    val validSenders = senders.size in 1..10 && senders.all { it.length <= 120 }
    val paired = matches && form.data?.devices?.any {
        it.active && it.provider == form.provider && accountDigits(it.account) == accountDigits(account)
    } == true
    fun ask(action: MerchantAction) {
        focus.clearFocus(force = true)
        form.question = action
    }
    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        for (provider in listOf(MTN_PROVIDER, ORANGE_PROVIDER)) {
            FilterChip(selected = form.provider == provider, enabled = ready, label = { Text(operatorName(provider)) },
                modifier = Modifier.testTag(if (provider == MTN_PROVIDER) "merchant-mtn" else "merchant-orange"),
                onClick = {
                    if (form.provider != provider) {
                        focus.clearFocus(force = true)
                        form.select(provider)
                    }
                })
        }
    }
    Text(if (configured == null) t("Compte $name à configurer", "Set up a $name account")
        else t("Compte $name actif", "Active $name account") + " · " + accountHint(configured.account),
        style = MaterialTheme.typography.titleMedium)
    OutlinedTextField(value = form.account, onValueChange = { if (it.length <= 32) form.account = it },
        modifier = Modifier.fillMaxWidth().keepFieldVisible().testTag("merchant-account"),
        enabled = ready, singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
        label = { Text(t("Compte marchand", "Merchant account")) },
        isError = account.isNotBlank() && !validAccount,
        supportingText = { Text(t("Numéro de la SIM marchande, de 9 à 15 chiffres.", "Merchant SIM number, 9 to 15 digits.")) })
    OutlinedTextField(value = form.code, onValueChange = { form.code = it },
        modifier = Modifier.fillMaxWidth().keepFieldVisible().testTag("merchant-code"),
        enabled = ready, singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, autoCorrectEnabled = false),
        visualTransformation = PasswordVisualTransformation(),
        label = { Text(t("Code marchand", "Merchant code")) },
        isError = form.code.isNotEmpty() && !validCode,
        supportingText = { Text(t("Pour enregistrer, saisissez 1 à 40 lettres, chiffres, tirets ou tirets bas.",
            "To save, enter 1 to 40 letters, digits, hyphens or underscores.")) })
    OutlinedButton(onClick = { ask(MerchantAction.SAVE) }, enabled = ready && validAccount && validCode,
        modifier = Modifier.fillMaxWidth().testTag("merchant-save")) {
        Text(t("Enregistrer le compte", "Save account"))
    }
    HorizontalDivider()
    Text(t("Téléphone de réception", "Receiving phone"), Modifier.semantics { heading() },
        style = MaterialTheme.typography.titleMedium)
    when {
        !matches || form.code.isNotEmpty() ->
            Text(t("Enregistrez le compte avant d’appairer la SIM.", "Save the account before pairing the SIM."))
        paired ->
            Text(t("Un téléphone est déjà associé à ce compte. Révoquez-le avant de le remplacer.",
                "A phone is already linked to this account. Revoke it before replacing it."))
        else -> {
            OutlinedTextField(value = form.label, onValueChange = { if (it.length <= 100) form.label = it },
                modifier = Modifier.fillMaxWidth().keepFieldVisible().testTag("merchant-label"),
                enabled = ready, singleLine = true, label = { Text(t("Nom du téléphone (facultatif)", "Phone name (optional)")) },
                placeholder = { Text("Jobly $name") })
            OutlinedTextField(value = form.senders, onValueChange = { form.senders = it },
                modifier = Modifier.fillMaxWidth().keepFieldVisible().testTag("merchant-senders"),
                enabled = ready, minLines = 2, maxLines = 10, isError = form.senders.isNotBlank() && !validSenders,
                keyboardOptions = KeyboardOptions(autoCorrectEnabled = false),
                label = { Text(t("Expéditeurs autorisés", "Allowed senders")) },
                supportingText = { Text(t("Recopiez les noms exacts des SMS de crédit de l’opérateur. Un par ligne, dix maximum.",
                    "Enter exact sender names from the operator’s credit messages. One per line, up to ten.")) })
            Button(onClick = { ask(MerchantAction.PAIR) }, enabled = ready && validSenders,
                modifier = Modifier.fillMaxWidth().testTag("merchant-pair")) {
                Text(t("Appairer ce téléphone", "Pair this phone"))
            }
        }
    }
}

@Composable
private fun MerchantPermissionNotice(form: MerchantForm, t: DeskLanguage) {
    if (form.data?.devices?.any { it.active && it.local } != true) return
    val context = LocalContext.current
    val activity = LocalActivity.current as? ComponentActivity
    fun allowed() = context.checkSelfPermission(Manifest.permission.RECEIVE_SMS) == PackageManager.PERMISSION_GRANTED
    var granted by remember(context) { mutableStateOf(allowed()) }
    var settingsUnavailable by remember { mutableStateOf(false) }
    // A permission change does not require a new device registration or new credentials.
    DisposableEffect(activity, context) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                granted = allowed()
                settingsUnavailable = false
            }
        }
        activity?.lifecycle?.addObserver(observer)
        onDispose { activity?.lifecycle?.removeObserver(observer) }
    }
    if (granted) return
    Text(
        t("Ce téléphone est appairé, mais la réception des SMS est désactivée. Dans les réglages de Jobly, ouvrez Autorisations puis activez les SMS.",
            "This phone is paired, but SMS reception is disabled. Open Jobly settings, select Permissions and allow SMS."),
        modifier = Modifier.testTag("merchant-sms-warning").semantics { liveRegion = LiveRegionMode.Polite },
        color = MaterialTheme.colorScheme.error
    )
    OutlinedButton(
        onClick = {
            form.code = ""
            try {
                context.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                    Uri.fromParts("package", context.packageName, null)))
            } catch (_: Exception) {
                settingsUnavailable = true
            }
        },
        enabled = !form.busy && form.question == null,
        modifier = Modifier.fillMaxWidth().testTag("merchant-sms-settings")
    ) { Text(t("Ouvrir les réglages de Jobly", "Open Jobly settings")) }
    if (settingsUnavailable) {
        Text(t("Ouvrez les paramètres Android, puis Applications et Jobly.",
            "Open Android Settings, then Apps and Jobly."), style = MaterialTheme.typography.bodySmall)
    }
}

@Composable
private fun MerchantDevices(form: MerchantForm, t: DeskLanguage) {
    val focus = LocalFocusManager.current
    val devices = form.data?.devices.orEmpty().filter { it.active || it.local }
    HorizontalDivider()
    Text(t("Téléphones enregistrés", "Registered phones"), Modifier.semantics { heading() },
        style = MaterialTheme.typography.titleMedium)
    if (devices.isEmpty()) Text(t("Aucun téléphone enregistré.", "No registered phones."))
    for (device in devices) key(device.id) {
        OutlinedCard(Modifier.fillMaxWidth()) {
            Column(Modifier.fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(device.label, style = MaterialTheme.typography.titleSmall)
                Text(operatorName(device.provider) + " · " + accountHint(device.account))
                Text(when {
                    !device.active -> t("Révoqué, nettoyage local requis", "Revoked, local removal required")
                    device.local -> t("Ce téléphone", "This phone")
                    else -> t("Autre téléphone", "Another phone")
                }, style = MaterialTheme.typography.bodySmall)
                TextButton(
                    modifier = Modifier.testTag("merchant-revoke-" + device.id),
                    enabled = !form.busy && form.question == null,
                    onClick = {
                        focus.clearFocus(force = true)
                        form.target = device
                        form.question = MerchantAction.REVOKE
                    }
                ) { Text(if (device.active) t("Révoquer", "Revoke") else t("Supprimer le profil local", "Remove local profile"),
                    color = MaterialTheme.colorScheme.error) }
            }
        }
    }
}
private fun accountDigits(raw: String): String {
    val digits = raw.filter { it in '0'..'9' }
    return if (digits.length == 9) "237$digits" else digits
}
private fun accountHint(raw: String) = "•••• " + accountDigits(raw).takeLast(4)
private enum class MerchantAction { SAVE, PAIR, REVOKE }

// Deliberately in-memory only. A new session, rotation or dismissal discards all inputs.
@Stable
private class MerchantForm {
    var data by mutableStateOf<MerchantState?>(null)
    var provider by mutableStateOf(MTN_PROVIDER)
    var account by mutableStateOf("")
    var code by mutableStateOf("")
    var label by mutableStateOf("")
    var senders by mutableStateOf("")
    var feedback by mutableStateOf("")
    var failed by mutableStateOf(false)
    var working by mutableStateOf(false)
    var permissionPending by mutableStateOf(false)
    var changed by mutableStateOf(false)
    var question by mutableStateOf<MerchantAction?>(null)
    var target by mutableStateOf<MerchantDevice?>(null)
    val busy get() = working || permissionPending
    val config get() = data?.configs?.firstOrNull { it.provider == provider }
    val senderList get() = senders.lineSequence().map { it.trim() }.filter { it.isNotEmpty() }.toList()
    fun select(next: String) {
        provider = next
        account = config?.account.orEmpty()
        code = ""
        label = ""
        senders = ""
        question = null
        target = null
        feedback = ""
        failed = false
    }
    fun error(message: String) {
        feedback = message
        failed = true
    }
}

private fun problemText(e: Exception, t: DeskLanguage) = when ((e as? MerchantProblem)?.reason) {
    "ADMIN" -> t("Compte administrateur principal actif requis.", "An active primary administrator account is required.")
    "PERMISSION" -> t("Autorisez la réception des SMS dans les réglages de Jobly puis réessayez.", "Allow Jobly to receive SMS in settings and try again.")
    "INVALID" -> t("Vérifiez le compte, le code et les noms des expéditeurs.", "Check the account, code and sender names.")
    "CONFIG" -> t("Enregistrez d’abord le compte associé à cette SIM.", "Save the account linked to this SIM first.")
    "DUPLICATE" -> t("Ce compte est déjà appairé. Vérifiez les téléphones enregistrés.", "This account is already paired. Check the registered phones.")
    "SENDER_CONFLICT" -> t("Un expéditeur est déjà associé à un autre profil.", "A sender is already linked to another profile.")
    "STORAGE" -> t("Le stockage sécurisé est indisponible. Vérifiez les téléphones enregistrés.", "Secure storage is unavailable. Check the registered phones.")
    "REVOKE_REQUIRED" -> t("Appairage incomplet. Actualisez la liste et révoquez le profil concerné avant de recommencer.", "Pairing incomplete. Refresh the list and revoke the affected profile before trying again.")
    "LOCAL_CLEANUP" -> t("Révocation enregistrée. Relancez le nettoyage local du profil.", "Revocation recorded. Retry local profile removal.")
    "INVALID_RESPONSE" -> t("Réponse non vérifiable. Relisez la configuration avant de continuer.", "The response could not be verified. Reload the settings before continuing.")
    else -> t.error(e)
}

@Composable
internal fun MerchantPairingPanel(
    session: JoblySession, t: DeskLanguage, expired: () -> Unit, onChanged: () -> Unit = {}
) {
    if (!session.role.equals("admin", ignoreCase = true)) return
    if (!BuildConfig.MERCHANT_RECEIVER) {
        Text(t("Pour associer une SIM, utilisez l’édition Marchand sur le téléphone de réception.",
            "To pair a SIM, use the Merchant edition on the receiving phone."))
        return
    }
    key(session, session.owner) {
        var opened by remember { mutableStateOf(false) }
        OutlinedButton(onClick = { opened = true }, modifier = Modifier.fillMaxWidth().testTag("merchant-manage")) {
            Text(t("Gérer la réception SMS", "Manage SMS reception"))
        }
        if (opened) MerchantPairingDialog(session, t, expired) { changed ->
            opened = false
            if (changed) onChanged()
        }
    }
}

@Composable
private fun MerchantPairingDialog(
    session: JoblySession, t: DeskLanguage, expired: () -> Unit, close: (Boolean) -> Unit
) {
    val context = LocalContext.current
    val api = remember(session, context) { MerchantPairing(session, context) }
    val form = remember { MerchantForm() }
    val scope = rememberCoroutineScope()
    val scroll = rememberScrollState()
    val owner = remember { session.owner }
    val permission = Manifest.permission.RECEIVE_SMS
    val denied = t("Autorisez la réception des SMS dans les réglages de Jobly puis réessayez.",
        "Allow Jobly to receive SMS in settings and try again.")
    fun dismiss() {
        if (form.busy) return
        form.code = ""
        close(form.changed)
    }
    // A retry only reads. Never repeat an uncertain registration, save or revocation automatically.
    fun execute(action: MerchantAction? = null) {
        if (form.busy) return
        if (session.owner != owner || !session.role.equals("admin", true)) {
            expired()
            return
        }
        form.working = true
        form.feedback = ""
        form.failed = false
        val provider = form.provider
        val account = form.account.trim()
        val code = if (action == MerchantAction.SAVE) form.code else ""
        form.code = ""
        if (action != null) form.changed = true
        scope.launch {
            try {
                val message = when (action) {
                    null -> ""
                    MerchantAction.SAVE -> {
                        api.configure(provider, account, code)
                        t("Compte marchand enregistré.", "Merchant account saved.")
                    }
                    MerchantAction.PAIR -> {
                        val name = form.label.trim().ifBlank { "Jobly " + operatorName(provider) }
                        api.pair(provider, account, name, form.senderList)
                        t("Ce téléphone est appairé.", "This phone is paired.")
                    }
                    MerchantAction.REVOKE -> {
                        val device = checkNotNull(form.target)
                        api.revoke(device)
                        if (device.active) t("Téléphone révoqué.", "Phone revoked.")
                        else t("Profil local supprimé.", "Local profile removed.")
                    }
                }
                form.data = null
                form.data = api.load()
                form.select(provider)
                form.feedback = message
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                if (e is JoblyFailure && e.status == 401) {
                    expired()
                } else {
                    form.error(problemText(e, t))
                    if (action != null || e is JoblyFailure && e.status == 403) form.data = null
                }
            } finally {
                form.working = false
                form.target = null
            }
            scroll.scrollTo(0)
        }
    }
    val permissionRequest = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (form.permissionPending) {
            form.permissionPending = false
            if (granted && context.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED) {
                execute(MerchantAction.PAIR)
            } else {
                form.error(denied)
                scope.launch { scroll.scrollTo(0) }
            }
        }
    }
    LaunchedEffect(Unit) { execute() }
    Dialog(
        onDismissRequest = { dismiss() },
        properties = DialogProperties(dismissOnBackPress = !form.busy, dismissOnClickOutside = false,
            usePlatformDefaultWidth = false, securePolicy = SecureFlagPolicy.SecureOn)
    ) {
        Surface(Modifier.safeDrawingPadding().imePadding().padding(12.dp).widthIn(max = 560.dp)
            .fillMaxWidth().wrapContentHeight(), shape = MaterialTheme.shapes.extraLarge) {
            Column(Modifier.verticalScroll(scroll).padding(18.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(t("Réception Mobile Money", "Mobile Money reception"),
                    Modifier.semantics { heading() }, style = MaterialTheme.typography.titleLarge)
                if (form.busy) LinearProgressIndicator(Modifier.fillMaxWidth())
                if (form.feedback.isNotBlank()) {
                    Text(form.feedback, Modifier.testTag("merchant-feedback").semantics { liveRegion = LiveRegionMode.Polite },
                        color = if (form.failed) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.primary)
                }
                if (form.failed) {
                    OutlinedButton(onClick = { execute() }, enabled = !form.busy, modifier = Modifier.testTag("merchant-retry")) {
                        Text(t("Réessayer", "Retry"))
                    }
                }
                if (form.data != null) {
                    MerchantPermissionNotice(form, t)
                    MerchantInputs(form, t)
                    MerchantDevices(form, t)
                }
                TextButton(onClick = { dismiss() }, enabled = !form.busy,
                    modifier = Modifier.align(Alignment.End).testTag("merchant-close")) { Text(t("Fermer", "Close")) }
            }
        }
    }
    form.question?.let { action ->
        val title = when (action) {
            MerchantAction.SAVE -> t("Enregistrer ce compte ?", "Save this account?")
            MerchantAction.PAIR -> t("Appairer ce téléphone ?", "Pair this phone?")
            MerchantAction.REVOKE -> if (form.target?.active == false) t("Supprimer le profil local ?", "Remove local profile?")
                else t("Révoquer ce téléphone ?", "Revoke this phone?")
        }
        val detail = when (action) {
            MerchantAction.SAVE -> t("Ce compte et son code seront utilisés pour les prochaines commandes. Révoquez les anciens téléphones inutilisés.",
                "New orders will use this account and code. Revoke unused phones.")
            MerchantAction.PAIR -> t("Utilisez le téléphone de la SIM marchande. Jobly recevra les nouveaux SMS et transmettra ceux des expéditeurs choisis pour vérifier les paiements. Android peut demander votre autorisation.",
                "Use the phone containing the merchant SIM. Jobly will receive new SMS and forward messages from the selected senders to verify payments. Android may ask for permission.")
            MerchantAction.REVOKE -> if (form.target?.active == false)
                t("Le profil déjà révoqué sera supprimé de ce téléphone.", "The revoked profile will be removed from this phone.")
                else t("Ce profil ne pourra plus confirmer de paiements.", "This profile will no longer be able to confirm payments.")
        }
        val subject = form.target?.let { it.label + " · " + operatorName(it.provider) + " " + accountHint(it.account) }
            ?: (operatorName(form.provider) + " " + accountHint(form.account))
        fun cancel() { form.question = null; form.target = null }
        AlertDialog(
            onDismissRequest = { cancel() },
            properties = DialogProperties(securePolicy = SecureFlagPolicy.SecureOn),
            title = { Text(title) },
            text = { Text(subject + "\n\n" + detail, Modifier.verticalScroll(rememberScrollState())) },
            dismissButton = {
                TextButton(onClick = { cancel() }, modifier = Modifier.testTag("merchant-cancel")) { Text(t("Annuler", "Cancel")) }
            },
            confirmButton = {
                TextButton(onClick = {
                    if (!form.busy && form.question == action) {
                        form.question = null
                        if (action == MerchantAction.PAIR && context.checkSelfPermission(permission) != PackageManager.PERMISSION_GRANTED) {
                            form.permissionPending = true
                            try { permissionRequest.launch(permission) }
                            catch (_: Exception) {
                                form.permissionPending = false
                                form.error(denied)
                                scope.launch { scroll.scrollTo(0) }
                            }
                        } else execute(action)
                    }
                }, modifier = Modifier.testTag("merchant-confirm")) { Text(t("Confirmer", "Confirm")) }
            }
        )
    }
}
