package com.jobly.android

import android.os.SystemClock
import android.view.accessibility.AccessibilityManager
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.ime
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.dp
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.LayoutDirection

// Only positions and photo timing survive form replacement. No previous fields, layers or credentials.
internal class FormFlow(val now:()->Long = { SystemClock.elapsedRealtime() }) {
    var previous: Int? = null
    var viewport: List<Any>? = null
    var loginHeight = 0
    var elapsed = 0L
    var offset = 0L
    var sceneStart = -1L
    var oldScene = -1
    var cache: SceneCache? = null
}
internal val LocalFormFlow = staticCompositionLocalOf<FormFlow?> { null }

internal class FormTurn(val flow: FormFlow, val direction: Int) {
    val progress = Animatable(if (direction == 0) 1f else 0f)
    var running by mutableStateOf(direction != 0)
    fun finish() {
        if (running) {
            // Resume from the displayed frame, even on reversal or interruption.
            flow.offset = flow.now() - authEpoch - flow.elapsed
            running = false
        }
    }
}

@Composable internal fun formTurn(page: Int?, enabled: Boolean = authMotion()): FormTurn {
    val flow = LocalFormFlow.current ?: remember { FormFlow() }
    val ime = WindowInsets.ime.getBottom(LocalDensity.current) > 0
    val manager = LocalContext.current.getSystemService(AccessibilityManager::class.java)
    val allowed = enabled && !ime && manager?.isTouchExplorationEnabled != true
    val turn = remember(flow, page) {
        val from = flow.previous
        // A different shell (e.g. a document or an independent deep link) is navigation.
        val direction = if (allowed && page != null && from != null && page/10 == from/10)
            page.compareTo(from) else 0
        FormTurn(flow, direction)
    }
    SideEffect { flow.previous = page }
    LaunchedEffect(turn, allowed) {
        if (turn.running) try {
            if (allowed) turn.progress.animateTo(1f, tween(480, easing = LinearEasing))
        } finally { turn.finish() }
    }
    return turn
}

// Two opposed cubic fronts. The lower lobe leads, then the upper edge catches up.
// The controls stay live at their actual layout coordinates throughout.
@Composable internal fun Modifier.liquidPanel(turn: FormTurn): Modifier {
    val dark = MaterialTheme.colorScheme.surface.luminance() < .5f
    val blue = AlphaDesign.BrandBlue
    // Keep the same layer order at rest, so ending the turn cannot invalidate the overlapping hero.
    return pointerInput(turn) {
        if(!turn.running) return@pointerInput
        awaitPointerEventScope {
            while (true) {
                if (awaitPointerEvent(PointerEventPass.Initial).changes.any { it.pressed }) {
                    turn.finish()
                    break
                }
            }
        }
    }.drawWithCache {
        val w = size.width
        val h = size.height
        val path = Path()
        val mirror = (turn.direction < 0) != (layoutDirection == LayoutDirection.Rtl)
        onDrawBehind {
            if(!turn.running) return@onDrawBehind
            val p = turn.progress.value
            val front = w * (2.38f*p - .35f)
            val back = w * (2.38f*p - 1.03f)
            val bend = w * (.18f + .10f * (1f - kotlin.math.abs(2f*p - 1f)))
            clipRect {
                scale(if (mirror) -1f else 1f, 1f) {
                    fun surface(left: Float, right: Float) {
                        path.reset()
                        path.moveTo(left, 0f)
                        path.lineTo(right, 0f)
                        path.cubicTo(right-bend, h*.36f, right+bend, h*.42f, right+bend*.64f, h)
                        path.lineTo(left-bend*.64f, h)
                        path.cubicTo(left-bend, h*.56f, left+bend, h*.28f, left, 0f)
                        path.close()
                    }
                    surface(back, front)
                    drawPath(path, blue.copy(alpha=if(dark) .22f else .085f))
                    surface(back+w*.009f, front-w*.034f)
                    drawPath(path, blue.copy(alpha=if(dark) .19f else .065f))
                }
            }
        }
    }.graphicsLayer {
        // Reuse the controls' display list. A small compression settles as the front passes.
        val p = if(turn.running) turn.progress.value else 1f
        val swell = 4f * p * (1f-p)
        scaleX = 1f - .018f * swell
        translationY = 3.dp.toPx() * (1f-p)
    }
}
