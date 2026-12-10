package com.jobly.android

import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import kotlin.math.cos
import kotlin.math.sin

internal object NativeSignupOtpContract {
    fun accepts(url: String, origin: String): Boolean {
        val u = Uri.parse(url)
        return u.scheme == "https" && u.userInfo == null && u.scheme + "://" + u.encodedAuthority == origin &&
            (u.encodedPath == "/" || u.encodedPath.isNullOrEmpty()) &&
            u.encodedQuery in setOf(null, "screen=login", "screen=signup") && u.encodedFragment == null
    }
    fun code(value: String) = NativeRecoveryContract.code(value)
    fun error(value: String) = when(value) {
        "Code incorrect ou expiré.", "Impossible de renvoyer le code.", "Connexion indisponible. Réessayez." -> value
        else -> "Vérification indisponible. Vérifiez votre code ou réessayez."
    }
}
internal data class NativeSignupOtpState(val nonce: String, val busy: Boolean = false,
    val verified: Boolean = false, val message: String = "", val resetVersion: Int = 0)

@Composable internal fun NativeSignupOtpScreen(state: NativeSignupOtpState, motion: Boolean,
    onVerify: (String) -> Unit, onResend: () -> Unit, onContinue: () -> Unit, onClose: () -> Unit) {
    var code by remember(state.nonce, state.resetVersion) { mutableStateOf("") }
    BackHandler { if (!state.busy) { if (state.verified) onContinue() else onClose() } }
    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        Column(Modifier.fillMaxSize().safeDrawingPadding().imePadding()) {
            BoxWithConstraints(Modifier.weight(1f).fillMaxWidth()) {
                val compact = maxHeight < 420.dp
                Column(Modifier.fillMaxSize()) {
                    NativeAuthHero(motion, compact = compact)
                    Column(Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()).padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(if (state.verified) "E-mail vérifié" else "Vérifiez votre adresse e-mail",
                            style = MaterialTheme.typography.headlineSmall)
                        if (state.verified) {
                            // Visual success is strictly downstream of a verified provider session.
                            NativeOtpSuccess(motion, Modifier.align(Alignment.CenterHorizontally))
                            Text("Choisissez maintenant votre identifiant et votre mot de passe.",
                                Modifier.semantics { liveRegion = LiveRegionMode.Polite })
                            Button(onClick = onContinue, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text("Continuer") }
                        } else {
                            Text("Saisissez le code de 6 à 10 chiffres reçu par e-mail.")
                            OutlinedTextField(code, { code = it.filter { ch -> ch in '0'..'9' }.take(10) },
                                Modifier.fillMaxWidth(), enabled = !state.busy, singleLine = true,
                                label = { Text("Code reçu par e-mail") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
                            if (state.message.isNotBlank()) Text(state.message, Modifier.semantics { liveRegion = LiveRegionMode.Polite })
                            Button(onClick = { onVerify(code); code = "" }, enabled = !state.busy && NativeSignupOtpContract.code(code),
                                modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) {
                                Text(if (state.busy) "Vérification en cours…" else "Vérifier")
                            }
                            TextButton(onClick = onResend, enabled = !state.busy, modifier = Modifier.heightIn(min = 48.dp)) { Text("Renvoyer le code") }
                            TextButton(onClick = onClose, enabled = !state.busy, modifier = Modifier.heightIn(min = 48.dp)) { Text("Autres options de vérification") }
                        }
                    }
                }
            }
            NativeKycFooter(enabled = !state.busy)
        }
    }
}
@Composable private fun NativeOtpSuccess(motion: Boolean, modifier: Modifier = Modifier) {
    var started by remember { mutableStateOf(!motion) }
    LaunchedEffect(Unit) { started = true }
    val progress by animateFloatAsState(if (started) 1f else 0f, tween(if (motion) 650 else 0), label = "verified")
    val color = MaterialTheme.colorScheme.primary
    Canvas(modifier.size(72.dp)) {
        val radius = size.minDimension * 0.31f
        drawCircle(color, radius, style = Stroke(width = 3.dp.toPx()))
        if (progress < 1f) rotate(progress * 450f) {
            repeat(6) { i ->
                val angle = i * Math.PI / 3
                val r = radius * (1f + (1f - progress) * 0.4f)
                drawCircle(color.copy(alpha = 1f - progress), 2.dp.toPx(),
                    Offset(center.x + cos(angle).toFloat() * r, center.y + sin(angle).toFloat() * r))
            }
        }
        if (progress > 0.65f) {
            val a = Offset(center.x - radius * .45f, center.y)
            val b = Offset(center.x - radius * .12f, center.y + radius * .32f)
            val c = Offset(center.x + radius * .48f, center.y - radius * .36f)
            drawLine(color, a, b, strokeWidth = 3.dp.toPx())
            drawLine(color, b, c, strokeWidth = 3.dp.toPx())
        }
    }
}
