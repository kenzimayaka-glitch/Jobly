package com.jobly.android

import android.view.View
import android.view.ViewGroup
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeOut
import androidx.compose.animation.core.tween
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.navigation3.runtime.NavEntry
import androidx.navigation3.ui.NavDisplay
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.togetherWith

/** Persistent protected WebView content, with native Navigation3 chrome.
 * WebView is deliberately not recreated for each entry or transition. */
@Composable
internal fun AlphaNativeShell(content: View, navigation: AlphaNativeNavigation, themeMode: String, opening: Boolean, motion: Boolean, onOpeningComplete: () -> Unit, onNavigate: (String) -> Unit) {
    AlphaDesignTheme(themeMode) {
      Box(Modifier.fillMaxSize()) {
        Column(Modifier.fillMaxSize().safeDrawingPadding()) {
            AndroidView(factory = {
                (content.parent as? ViewGroup)?.removeView(content)
                content
            }, modifier = Modifier.weight(1f).fillMaxWidth())
            val state = navigation.state
            if (state != null) {
                // This NavDisplay owns native tab history/chrome, not duplicate WebViews.
                val fontScale = LocalDensity.current.fontScale
                val navHeight = if (fontScale > 1.3f) 104.dp else 84.dp
                NavDisplay(backStack = state.stack, modifier = Modifier.fillMaxWidth().height(navHeight),
                    onBack = { navigation.backTarget()?.let(onNavigate) },
                    transitionSpec = { EnterTransition.None togetherWith ExitTransition.None },
                    popTransitionSpec = { EnterTransition.None togetherWith ExitTransition.None },
                    predictivePopTransitionSpec = { EnterTransition.None togetherWith ExitTransition.None },
                    entryProvider = { key -> NavEntry(key) {
                        NavigationBar(modifier = Modifier.height(navHeight), containerColor = MaterialTheme.colorScheme.surface,
                            tonalElevation = 3.dp, windowInsets = WindowInsets(0, 0, 0, 0)) {
                            AlphaRoutes.tabs.getValue(state.role).forEach { tab ->
                                NavigationBarItem(
                                    selected = state.tab == tab.root,
                                    onClick = { navigation.target(tab.root)?.takeIf { it != state.route }?.let(onNavigate) },
                                    icon = { Icon(painterResource(alphaTabIcon(tab.root)), contentDescription = null, modifier = Modifier.size(24.dp)) },
                                    label = { Text(if (state.lang == "en") tab.en else tab.fr, maxLines = 2, textAlign = TextAlign.Center, style = MaterialTheme.typography.labelSmall) },
                                    alwaysShowLabel = true
                                )
                            }
                        }
                    } })
            }
        }
        AnimatedVisibility(visible = opening && motion, exit = fadeOut(tween(350))) { AlphaOpening(alphaDark(themeMode), onOpeningComplete) }
      }
    }
}

private fun alphaTabIcon(route: String): Int = when {
    route.endsWith("/jobs") -> R.drawable.alpha_ic_work
    route.endsWith("/companion") -> R.drawable.alpha_ic_jia
    route.endsWith("/candidatures") -> R.drawable.alpha_ic_check
    route.endsWith("/career-os") || route.endsWith("/talents") -> R.drawable.alpha_ic_person
    route.endsWith("/ats") -> R.drawable.alpha_ic_grid
    route.endsWith("/referral") -> R.drawable.alpha_ic_link
    route.endsWith("/payment") -> R.drawable.alpha_ic_wallet
    else -> R.drawable.alpha_ic_home
}
