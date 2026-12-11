package com.jobly.android

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

// B1/H/I: presentation primitives only. No transport, storage, policy or synthetic values.
internal fun alphaGutterForWidth(widthDp: Int): Dp = when {
    widthDp < 360 -> 12.dp
    widthDp < 600 -> 16.dp
    else -> ((widthDp - 760) / 2).coerceIn(24, 160).dp
}
@Composable internal fun alphaContentGutter(): Dp = alphaGutterForWidth(LocalConfiguration.current.screenWidthDp)

@Composable internal fun AlphaImmersiveHeading(title: String, subtitle: String? = null, modifier: Modifier = Modifier) {
    Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Box(Modifier.width(44.dp).height(4.dp).background(
            Brush.horizontalGradient(listOf(AlphaDesign.Canary, AlphaDesign.BrandBlue)), RoundedCornerShape(4.dp)))
        Text(title, Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineMedium)
        subtitle?.takeIf { it.isNotBlank() }?.let {
            Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

// Opaque, readable depth baseline. Do not claim blur or glass where not implemented.
@Composable internal fun AlphaImmersiveCard(
    modifier: Modifier = Modifier, featured: Boolean = false,
    content: @Composable ColumnScope.() -> Unit
) {
    val scheme = MaterialTheme.colorScheme
    Card(modifier = modifier, shape = MaterialTheme.shapes.large,
        colors = CardDefaults.cardColors(
            containerColor = if (featured) scheme.primaryContainer else scheme.surface,
            contentColor = if (featured) scheme.onPrimaryContainer else scheme.onSurface),
        border = BorderStroke(1.dp, if (featured) scheme.primary.copy(alpha = .25f) else scheme.outlineVariant),
        elevation = CardDefaults.cardElevation(defaultElevation = if (featured) 3.dp else 1.dp),
        content = content)
}

// Clickable variant uses the same shapes and palette; retains native semantics and enabled state.
@Composable internal fun AlphaImmersiveCard(
    onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true,
    featured: Boolean = false, content: @Composable ColumnScope.() -> Unit
) {
    val scheme = MaterialTheme.colorScheme
    Card(onClick = onClick, modifier = modifier.heightIn(min = 48.dp), enabled = enabled,
        shape = MaterialTheme.shapes.large,
        colors = CardDefaults.cardColors(
            containerColor = if (featured) scheme.primaryContainer else scheme.surface,
            contentColor = if (featured) scheme.onPrimaryContainer else scheme.onSurface),
        border = BorderStroke(1.dp, if (featured) scheme.primary.copy(alpha = .25f) else scheme.outlineVariant),
        elevation = CardDefaults.cardElevation(defaultElevation = if (featured) 3.dp else 1.dp),
        content = content)
}

// Press feedback is not success feedback. The business callback remains untouched.
@Composable internal fun AlphaImmersiveButton(
    onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true,
    content: @Composable RowScope.() -> Unit
) {
    val motion = LocalAlphaMotion.current
    val interactions = remember { MutableInteractionSource() }
    val pressed by interactions.collectIsPressedAsState()
    val scale by animateFloatAsState(if (motion && enabled && pressed) .97f else 1f,
        animationSpec = if (motion) tween(110) else snap(), label = "jobly-press")
    val haptic = LocalHapticFeedback.current
    Button(onClick = { if (motion) haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove); onClick() },
        modifier = modifier.heightIn(min = 48.dp).graphicsLayer { scaleX = scale; scaleY = scale },
        enabled = enabled, shape = MaterialTheme.shapes.medium, interactionSource = interactions,
        content = content)
}

// A real value drives the bar. TalkBack receives the final real value, not intermediate frames.
@Composable internal fun AlphaMetricProgress(fraction: Float, modifier: Modifier = Modifier) {
    if (!fraction.isFinite() || fraction !in 0f..1f) return
    val motion = LocalAlphaMotion.current
    val animated by animateFloatAsState(fraction, animationSpec = if (motion) tween(300) else snap(),
        label = "jobly-real-progress")
    LinearProgressIndicator(progress = { animated }, modifier = modifier.fillMaxWidth()
        .clearAndSetSemantics { progressBarRangeInfo = ProgressBarRangeInfo(fraction, 0f..1f) })
}

// Bounded decorative loading placeholders, not data. No perpetual animation or hidden controls.
@Composable internal fun AlphaSkeletonCard(modifier: Modifier = Modifier) {
    val motion = LocalAlphaMotion.current
    var entered by remember { mutableStateOf(false) }
    LaunchedEffect(motion) { entered = true }
    val opacity by animateFloatAsState(if (!motion || entered) 1f else .65f,
        animationSpec = if (motion) tween(320) else snap(), label = "jobly-loading")
    val color = MaterialTheme.colorScheme.surfaceVariant
    AlphaImmersiveCard(modifier.fillMaxWidth().clearAndSetSemantics {}) {
        Column(Modifier.fillMaxWidth().padding(16.dp).graphicsLayer { alpha = opacity },
            verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Box(Modifier.fillMaxWidth(.62f).height(14.dp).background(color, RoundedCornerShape(8.dp)))
            Box(Modifier.fillMaxWidth(.9f).height(10.dp).background(color, RoundedCornerShape(8.dp)))
            Box(Modifier.fillMaxWidth(.42f).height(10.dp).background(color, RoundedCornerShape(8.dp)))
        }
    }
}
