package com.jobly.android

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.keyframes
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** FAMILLE-NAXA startup contract: real logos, same center, fade only. */
@Composable internal fun AlphaOpening(dark: Boolean, onComplete: () -> Unit) {
    val brand = remember { Animatable(0f) }
    val product = remember { Animatable(0f) }
    val finish by rememberUpdatedState(onComplete)
    LaunchedEffect(Unit) {
        launch { brand.animateTo(0f, keyframes { durationMillis = 800; 0f at 0 using FastOutSlowInEasing; 1f at 280; 1f at 560; 0f at 800 }) }
        launch { delay(800); product.animateTo(0f, keyframes { durationMillis = 850; 0f at 0 using FastOutSlowInEasing; 1f at 298; 1f at 595; 0f at 850 }) }
        delay(1650)
        finish()
    }
    BoxWithConstraints(Modifier.fillMaxSize().background(if (dark) Color(0xFF101827) else Color(0xFFF8FAFC))
        .clearAndSetSemantics {}, contentAlignment = Alignment.Center) {
        val logoWidth = minOf(maxWidth * .52f, 260.dp)
        val logoHeight = maxHeight * .23f
        Image(painterResource(R.drawable.naxa_official_wordmark), contentDescription = null,
            modifier = Modifier.width(logoWidth).height(logoHeight).alpha(brand.value), contentScale = ContentScale.Fit)
        Image(painterResource(R.drawable.jobly_official_wordmark), contentDescription = null,
            modifier = Modifier.width(logoWidth).height(logoHeight).alpha(product.value), contentScale = ContentScale.Fit)
    }
}
