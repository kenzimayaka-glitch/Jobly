package com.jobly.android

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import java.util.Locale

internal object NativeSignupDetailsContract {
    // Generated from the existing app/page.tsx COUNTRY_CODES catalog, parity checked by CI.
    val countries = mapOf(
        "AI" to "+1",
        "AQ" to "+672",
        "BL" to "+590",
        "BV" to "+47",
        "CC" to "+61",
        "CK" to "+682",
        "CX" to "+61",
        "GG" to "+44",
        "GS" to "+500",
        "HM" to "+672",
        "IO" to "+246",
        "MF" to "+590",
        "PN" to "+64",
        "SJ" to "+47",
        "TF" to "+262",
        "YT" to "+262",
        "AF" to "+93",
        "AL" to "+355",
        "DZ" to "+213",
        "AD" to "+376",
        "AO" to "+244",
        "AG" to "+1",
        "AR" to "+54",
        "AM" to "+374",
        "AU" to "+61",
        "AT" to "+43",
        "AZ" to "+994",
        "BS" to "+1",
        "BH" to "+973",
        "BD" to "+880",
        "BB" to "+1",
        "BY" to "+375",
        "BE" to "+32",
        "BZ" to "+501",
        "BJ" to "+229",
        "BT" to "+975",
        "BO" to "+591",
        "BA" to "+387",
        "BW" to "+267",
        "BR" to "+55",
        "BN" to "+673",
        "BG" to "+359",
        "BF" to "+226",
        "BI" to "+257",
        "CV" to "+238",
        "KH" to "+855",
        "CM" to "+237",
        "CA" to "+1",
        "CF" to "+236",
        "TD" to "+235",
        "CL" to "+56",
        "CN" to "+86",
        "CO" to "+57",
        "KM" to "+269",
        "CG" to "+242",
        "CD" to "+243",
        "CR" to "+506",
        "CI" to "+225",
        "HR" to "+385",
        "CU" to "+53",
        "CY" to "+357",
        "CZ" to "+420",
        "DK" to "+45",
        "DJ" to "+253",
        "DM" to "+1",
        "DO" to "+1",
        "EC" to "+593",
        "EG" to "+20",
        "SV" to "+503",
        "GQ" to "+240",
        "ER" to "+291",
        "EE" to "+372",
        "SZ" to "+268",
        "ET" to "+251",
        "FJ" to "+679",
        "FI" to "+358",
        "FR" to "+33",
        "GA" to "+241",
        "GM" to "+220",
        "GE" to "+995",
        "DE" to "+49",
        "GH" to "+233",
        "GR" to "+30",
        "GD" to "+1",
        "GT" to "+502",
        "GN" to "+224",
        "GW" to "+245",
        "GY" to "+592",
        "HT" to "+509",
        "HN" to "+504",
        "HU" to "+36",
        "IS" to "+354",
        "IN" to "+91",
        "ID" to "+62",
        "IR" to "+98",
        "IQ" to "+964",
        "IE" to "+353",
        "IL" to "+972",
        "IT" to "+39",
        "JM" to "+1",
        "JP" to "+81",
        "JO" to "+962",
        "KZ" to "+7",
        "KE" to "+254",
        "KI" to "+686",
        "KP" to "+850",
        "KR" to "+82",
        "KW" to "+965",
        "KG" to "+996",
        "LA" to "+856",
        "LV" to "+371",
        "LB" to "+961",
        "LS" to "+266",
        "LR" to "+231",
        "LY" to "+218",
        "LI" to "+423",
        "LT" to "+370",
        "LU" to "+352",
        "MG" to "+261",
        "MW" to "+265",
        "MY" to "+60",
        "MV" to "+960",
        "ML" to "+223",
        "MT" to "+356",
        "MH" to "+692",
        "MR" to "+222",
        "MU" to "+230",
        "MX" to "+52",
        "FM" to "+691",
        "MD" to "+373",
        "MC" to "+377",
        "MN" to "+976",
        "ME" to "+382",
        "MA" to "+212",
        "MZ" to "+258",
        "MM" to "+95",
        "NA" to "+264",
        "NR" to "+674",
        "NP" to "+977",
        "NL" to "+31",
        "NZ" to "+64",
        "NI" to "+505",
        "NE" to "+227",
        "NG" to "+234",
        "MK" to "+389",
        "NO" to "+47",
        "OM" to "+968",
        "PK" to "+92",
        "PW" to "+680",
        "PS" to "+970",
        "PA" to "+507",
        "PG" to "+675",
        "PY" to "+595",
        "PE" to "+51",
        "PH" to "+63",
        "PL" to "+48",
        "PT" to "+351",
        "QA" to "+974",
        "RO" to "+40",
        "RU" to "+7",
        "RW" to "+250",
        "KN" to "+1",
        "LC" to "+1",
        "VC" to "+1",
        "WS" to "+685",
        "SM" to "+378",
        "ST" to "+239",
        "SA" to "+966",
        "SN" to "+221",
        "RS" to "+381",
        "SC" to "+248",
        "SL" to "+232",
        "SG" to "+65",
        "SK" to "+421",
        "SI" to "+386",
        "SB" to "+677",
        "SO" to "+252",
        "ZA" to "+27",
        "SS" to "+211",
        "ES" to "+34",
        "LK" to "+94",
        "SD" to "+249",
        "SR" to "+597",
        "SE" to "+46",
        "CH" to "+41",
        "SY" to "+963",
        "TW" to "+886",
        "TJ" to "+992",
        "TZ" to "+255",
        "TH" to "+66",
        "TL" to "+670",
        "TG" to "+228",
        "TO" to "+676",
        "TT" to "+1",
        "TN" to "+216",
        "TR" to "+90",
        "TM" to "+993",
        "TV" to "+688",
        "UG" to "+256",
        "UA" to "+380",
        "AE" to "+971",
        "GB" to "+44",
        "US" to "+1",
        "UY" to "+598",
        "UZ" to "+998",
        "VU" to "+678",
        "VA" to "+39",
        "VE" to "+58",
        "VN" to "+84",
        "YE" to "+967",
        "ZM" to "+260",
        "ZW" to "+263",
        "AX" to "+358",
        "AS" to "+1",
        "AW" to "+297",
        "BM" to "+1",
        "BQ" to "+599",
        "VG" to "+1",
        "KY" to "+1",
        "CW" to "+599",
        "FK" to "+500",
        "FO" to "+298",
        "GF" to "+594",
        "PF" to "+689",
        "GI" to "+350",
        "GL" to "+299",
        "GP" to "+590",
        "GU" to "+1",
        "HK" to "+852",
        "IM" to "+44",
        "JE" to "+44",
        "MO" to "+853",
        "MQ" to "+596",
        "MS" to "+1",
        "NC" to "+687",
        "NU" to "+683",
        "NF" to "+672",
        "MP" to "+1",
        "PR" to "+1",
        "RE" to "+262",
        "SH" to "+290",
        "SX" to "+1",
        "PM" to "+508",
        "TC" to "+1",
        "TK" to "+690",
        "VI" to "+1",
        "UM" to "+1",
        "WF" to "+681",
        "EH" to "+212"
    )
    fun nationalDigits(value: String): String {
        val digits = value.filter { it in '0'..'9' }
        return if (digits.length > 1 && digits.startsWith("0")) digits.drop(1) else digits
    }
    fun validPhone(country: String, value: String): Boolean {
        val digits = nationalDigits(value)
        return country in countries && if (country == "CM") digits.matches(Regex("6[0-9]{8}")) else digits.length in 6..15
    }
    fun validEmail(value: String) = value.length <= 254 && value.trim().matches(Regex("[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}"))
}
internal data class NativeSignupDetailsState(val nonce: String, val country: String = "CM", val busy: Boolean = false, val error: String = "", val otp: NativeSignupOtpState? = null, val initial: NativeSignupDetailsInput? = null, val identityEnabled: Boolean = false, val identity: Boolean = false, val identitySuggestion: String = "")
internal data class NativeSignupDetailsInput(val firstName: String, val lastName: String, val phone: String, val country: String, val email: String)
@Composable internal fun NativeSignupDetailsScreen(state: NativeSignupDetailsState, motion: Boolean, onSubmit: (NativeSignupDetailsInput) -> Unit, onClose: () -> Unit,
    onVerify: (String) -> Unit = {}, onResend: () -> Unit = {}, onContinue: () -> Unit = {},
    onDraftClose: (NativeSignupDetailsInput) -> Unit = { onClose() }, onIdentitySubmit: (NativeSignupIdentityInput) -> Unit = {}) {
    var firstName by remember(state.nonce) { mutableStateOf(state.initial?.firstName.orEmpty()) }
    var lastName by remember(state.nonce) { mutableStateOf(state.initial?.lastName.orEmpty()) }
    var phone by remember(state.nonce) { mutableStateOf(state.initial?.phone.orEmpty()) }
    var email by remember(state.nonce) { mutableStateOf(state.initial?.email.orEmpty()) }
    var country by remember(state.nonce) { mutableStateOf(state.country.takeIf { it in NativeSignupDetailsContract.countries } ?: "CM") }
    var picker by remember { mutableStateOf(false) }
    var query by remember { mutableStateOf("") }
    val countries = remember { NativeSignupDetailsContract.countries.entries.sortedBy { Locale("",it.key).getDisplayCountry(Locale.FRENCH) } }
    val otp = state.otp
    val formScroll = rememberScrollState()
    val focusManager=LocalFocusManager.current
    LaunchedEffect(otp != null, otp?.verified, state.identity) { formScroll.scrollTo(0) }
    val busy = state.busy || otp?.busy == true
    fun currentDraft() = NativeSignupDetailsInput(firstName,lastName,phone,country,email)
    BackHandler { if (!busy) { if (state.identity) onClose() else if (otp?.verified == true) onContinue() else if (otp == null) onDraftClose(currentDraft()) else onClose() } }
    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        Column(Modifier.fillMaxSize().safeDrawingPadding().imePadding()) {
            BoxWithConstraints(Modifier.weight(1f).fillMaxWidth()) {
                val compact = maxHeight < 420.dp
                Column(Modifier.fillMaxSize().verticalScroll(formScroll)) {
                    NativeAuthHero(motion, compact = compact)
                    Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        if (state.identity && otp?.verified == true && state.identityEnabled) {
                            NativeSignupIdentityContent(state.nonce,state.identitySuggestion,state.busy,state.error,onIdentitySubmit,onClose)
                        } else if (otp != null) {
                            NativeSignupOtpContent(otp, motion, onVerify, onResend, onContinue, onClose)
                        } else {
                        Text("Créer votre compte", style = MaterialTheme.typography.headlineSmall)
                        Text("Renseignez vos informations d’identification.")
                        OutlinedTextField(lastName, { lastName = it.take(120) }, Modifier.fillMaxWidth(), label = { Text("Nom") }, enabled = !state.busy, singleLine = true)
                        OutlinedTextField(firstName, { firstName = it.take(120) }, Modifier.fillMaxWidth(), label = { Text("Prénom") }, enabled = !state.busy, singleLine = true)
                        OutlinedButton(onClick = { query = ""; picker = true }, enabled = !state.busy, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) {
                            Text(Locale("",country).getDisplayCountry(Locale.FRENCH) + " (" + NativeSignupDetailsContract.countries.getValue(country) + ")")
                        }
                        OutlinedTextField(phone, { phone = it.filter { ch -> ch in '0'..'9' }.take(15) }, Modifier.fillMaxWidth(), label = { Text("Téléphone") }, enabled = !state.busy, singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone))
                        OutlinedTextField(email, { email = it.take(254) }, Modifier.fillMaxWidth(), label = { Text("Adresse e-mail") }, enabled = !state.busy, singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email,imeAction=ImeAction.Done),keyboardActions=KeyboardActions(onDone={focusManager.clearFocus()}))
                        if (state.error.isNotBlank()) Text(state.error, Modifier.semantics { liveRegion = LiveRegionMode.Polite })
                        Button(onClick = { focusManager.clearFocus(); onSubmit(NativeSignupDetailsInput(firstName.trim(),lastName.trim(),phone,country,email.trim())) },
                            enabled = !state.busy && firstName.isNotBlank() && lastName.isNotBlank() && NativeSignupDetailsContract.validPhone(country,phone) && NativeSignupDetailsContract.validEmail(email),
                            modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text(if (state.busy) "Envoi du code…" else "Continuer") }
                        TextButton(onClick = { onDraftClose(currentDraft()) }, enabled = !state.busy, modifier = Modifier.heightIn(min = 48.dp)) { Text("Autres options d’inscription") }
                        }
                    }
                }
            }
            NativeKycFooter(enabled = !busy)
        }
    }
    if (picker && otp == null) AlertDialog(onDismissRequest = { picker = false }, title = { Text("Choisir le pays") }, text = {
        Column {
            OutlinedTextField(query, { query = it.take(80) }, Modifier.fillMaxWidth(), singleLine = true, label = { Text("Rechercher") })
            LazyColumn(Modifier.heightIn(max = 300.dp)) {
                items(countries.filter { (code,dial) -> (Locale("",code).getDisplayCountry(Locale.FRENCH) + " " + code + " " + dial).contains(query, ignoreCase = true) }, key = { it.key }) { (code,dial) ->
                    TextButton(onClick = { country = code; phone = ""; picker = false }, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text(Locale("",code).getDisplayCountry(Locale.FRENCH) + " (" + dial + ")") }
                }
            }
        }
    }, confirmButton = { TextButton(onClick = { picker = false }) { Text("Fermer") } })
}
