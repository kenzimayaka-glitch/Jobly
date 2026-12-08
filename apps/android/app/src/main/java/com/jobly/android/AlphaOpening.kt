package com.jobly.android

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp

/** Local, offline-capable first frame. No extra network or artificial startup delay. */
@Composable internal fun AlphaOpening() {
    val en = LocalConfiguration.current.locales[0]?.language == "en"
    BoxWithConstraints(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).safeDrawingPadding(),
        contentAlignment = Alignment.Center) {
        val compact = maxHeight < 420.dp
        val photoWidth = minOf(maxWidth * .78f, 340.dp)
        Column(horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(if (compact) 8.dp else 20.dp),
            modifier = Modifier.fillMaxWidth().padding(horizontal = 24.dp)) {
            Surface(color = Color.White, shape = MaterialTheme.shapes.large, tonalElevation = 0.dp) {
                Image(painterResource(R.drawable.jobly_official_wordmark), contentDescription = "JOBLY",
                    modifier = Modifier.widthIn(max = 260.dp).fillMaxWidth(.82f).height(if (compact) 64.dp else 82.dp).padding(12.dp),
                    contentScale = ContentScale.Fit)
            }
            if (!compact) {
                Box(Modifier.width(photoWidth).heightIn(max = 160.dp).aspectRatio(2.2f).clip(RoundedCornerShape(24.dp))) {
                    Image(painterResource(R.drawable.jobly_opening_community), contentDescription = null,
                        contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
                    Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color.Transparent, AlphaDesign.Ink.copy(alpha = .32f)))))
                }
            }
            Text(if (en) "Your next chapter" else "Votre prochain chapitre",
                style = MaterialTheme.typography.headlineMedium, color = MaterialTheme.colorScheme.onBackground)
            LinearProgressIndicator(modifier = Modifier.widthIn(max = 180.dp).fillMaxWidth(.45f).height(4.dp).clip(RoundedCornerShape(8.dp)))
            Text(if (en) "Opening JOBLY…" else "Ouverture de JOBLY…",
                style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onBackground,
                modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
        }
    }
}
