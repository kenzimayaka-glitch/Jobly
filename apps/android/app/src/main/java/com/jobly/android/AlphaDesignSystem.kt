package com.jobly.android

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

internal object AlphaDesign {
    val BrandBlue = Color(0xFF0066FF)
    val Canary = Color(0xFFFFD600)
    val Ink = Color(0xFF111827)
    val LightSurface = Color(0xFFF5F7FA)
    val DarkSurface = Color(0xFF081B33)
    val Sapphire = Color(0xFF173B70)
    val Cyan = Color(0xFF00C2FF)
    val Glacier = Color(0xFFEAF2FF)
    val Vanilla = Color(0xFFFFF7CC)
    val Pearl = Color(0xFFE2E8F0)
    val Slate = Color(0xFF64748B)
    val Success = Color(0xFF16A34A)
    val Pending = Color(0xFFF59E0B)
    val Error = Color(0xFFDC2626)
    val spaceSmall = 8.dp
    val spaceMedium = 16.dp
    val spaceLarge = 24.dp
    val shapes = Shapes(extraSmall = RoundedCornerShape(8.dp), small = RoundedCornerShape(12.dp),
        medium = RoundedCornerShape(16.dp), large = RoundedCornerShape(24.dp), extraLarge = RoundedCornerShape(28.dp))
    private fun type(size: Int, line: Int, weight: FontWeight, tracking: Double = 0.0) =
        TextStyle(fontFamily = FontFamily.SansSerif, fontWeight = weight, fontSize = size.sp,
            lineHeight = line.sp, letterSpacing = tracking.sp)
    val typography = Typography(
        displayLarge = type(44, 52, FontWeight.ExtraBold, -1.0),
        displayMedium = type(36, 44, FontWeight.Bold, -0.6),
        headlineLarge = type(30, 38, FontWeight.Bold, -0.5),
        headlineMedium = type(26, 34, FontWeight.Bold, -0.4),
        titleLarge = type(22, 28, FontWeight.SemiBold),
        titleMedium = type(16, 24, FontWeight.SemiBold),
        bodyLarge = type(16, 24, FontWeight.Normal),
        bodyMedium = type(14, 21, FontWeight.Normal),
        labelLarge = type(14, 20, FontWeight.SemiBold, 0.1),
        labelMedium = type(12, 16, FontWeight.SemiBold, 0.15),
        labelSmall = type(11, 15, FontWeight.Medium, 0.1)
    )
}

@Composable internal fun alphaDark(mode: String): Boolean =
    when (mode) { "light" -> false; "dark" -> true; else -> isSystemInDarkTheme() }

// Approved brand palette is deterministic, not overridden by wallpaper dynamic colors.
internal fun joblyColorScheme(dark: Boolean): ColorScheme = if (dark) {
    darkColorScheme(primary = Color(0xFFADC6FF), onPrimary = Color(0xFF002E69),
        primaryContainer = AlphaDesign.Sapphire, onPrimaryContainer = Color.White,
        secondary = AlphaDesign.Canary, onSecondary = AlphaDesign.Ink,
        secondaryContainer = AlphaDesign.Canary, onSecondaryContainer = AlphaDesign.Ink,
        tertiary = AlphaDesign.Cyan, onTertiary = AlphaDesign.Ink,
        background = AlphaDesign.DarkSurface, onBackground = Color(0xFFF4F7FC),
        surface = Color(0xFF173050), onSurface = Color(0xFFF4F7FC),
        surfaceVariant = Color(0xFF293E55), onSurfaceVariant = Color(0xFFD5DFEF),
        outline = Color(0xFF94A3B8), error = Color(0xFFFFB4AB), onError = Color(0xFF690005))
} else {
    lightColorScheme(primary = AlphaDesign.BrandBlue, onPrimary = Color.White,
        primaryContainer = AlphaDesign.Glacier, onPrimaryContainer = AlphaDesign.Ink,
        secondary = AlphaDesign.Ink, onSecondary = Color.White,
        secondaryContainer = AlphaDesign.Canary, onSecondaryContainer = AlphaDesign.Ink,
        tertiary = Color(0xFF005C78), onTertiary = Color.White,
        background = AlphaDesign.LightSurface, onBackground = AlphaDesign.Ink,
        surface = Color.White, onSurface = AlphaDesign.Ink,
        surfaceVariant = AlphaDesign.Glacier, onSurfaceVariant = AlphaDesign.Ink,
        outline = AlphaDesign.Slate, outlineVariant = AlphaDesign.Pearl,
        error = AlphaDesign.Error, onError = Color.White)
}
// Reuse the shell's verified OS motion preference; standalone previews default to static.
internal val LocalAlphaMotion = staticCompositionLocalOf { false }
@Composable internal fun AlphaDesignTheme(mode: String, motion: Boolean = false, content: @Composable () -> Unit) {
    CompositionLocalProvider(LocalAlphaMotion provides motion) {
        MaterialTheme(colorScheme = joblyColorScheme(alphaDark(mode)),
            typography = AlphaDesign.typography, shapes = AlphaDesign.shapes, content = content)
    }
}
