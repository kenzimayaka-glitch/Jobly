package com.jobly.android

import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

internal object AlphaDesign {
    val BrandBlue = Color(0xFF1264EB)
    val Canary = Color(0xFFFFD21A)
    val Ink = Color(0xFF0A1931)
    val LightSurface = Color(0xFFF7FAFF)
    val DarkSurface = Color(0xFF081321)
    val spaceSmall = 8.dp
    val spaceMedium = 16.dp
    val spaceLarge = 24.dp
    val shapes = Shapes(extraSmall = RoundedCornerShape(8.dp), small = RoundedCornerShape(12.dp),
        medium = RoundedCornerShape(18.dp), large = RoundedCornerShape(24.dp), extraLarge = RoundedCornerShape(28.dp))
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

@Composable internal fun AlphaDesignTheme(mode: String, content: @Composable () -> Unit) {
    val dark = alphaDark(mode)
    val context = LocalContext.current
    // Dynamic colors are primary on Android 12+, brand colors remain in the official artwork.
    val scheme = if (Build.VERSION.SDK_INT >= 31) {
        if (dark) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
    } else if (dark) {
        darkColorScheme(primary = Color(0xFFADC6FF), onPrimary = Color(0xFF002E69),
            secondaryContainer = AlphaDesign.Canary, onSecondaryContainer = AlphaDesign.Ink,
            background = AlphaDesign.DarkSurface, surface = Color(0xFF142438),
            onSurface = Color(0xFFF4F7FC), surfaceVariant = Color(0xFF293E55))
    } else {
        lightColorScheme(primary = Color(0xFF0057B8), onPrimary = Color.White,
            secondaryContainer = AlphaDesign.Canary, onSecondaryContainer = AlphaDesign.Ink,
            background = AlphaDesign.LightSurface, surface = Color.White,
            onSurface = AlphaDesign.Ink, surfaceVariant = Color(0xFFEAF3FF))
    }
    MaterialTheme(colorScheme = scheme, typography = AlphaDesign.typography, shapes = AlphaDesign.shapes, content = content)
}
