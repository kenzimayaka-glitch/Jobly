package com.jobly.android

import android.view.View
import android.view.ViewGroup
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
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
internal fun AlphaNativeShell(content: View, navigation: AlphaNativeNavigation, onNavigate: (String) -> Unit) {
    MaterialTheme(colorScheme = lightColorScheme(primary = Color(0xFF1264EB),
        secondaryContainer = Color(0xFFFFD21A), onSecondaryContainer = Color(0xFF0A1931))) {
        Column(Modifier.fillMaxSize().safeDrawingPadding()) {
            AndroidView(factory = {
                (content.parent as? ViewGroup)?.removeView(content)
                content
            }, modifier = Modifier.weight(1f).fillMaxWidth())
            val state = navigation.state
            if (state != null) {
                // This NavDisplay owns native tab history/chrome, not duplicate WebViews.
                NavDisplay(backStack = state.stack, modifier = Modifier.fillMaxWidth().height(80.dp),
                    onBack = { navigation.backTarget()?.let(onNavigate) },
                    transitionSpec = { EnterTransition.None togetherWith ExitTransition.None },
                    popTransitionSpec = { EnterTransition.None togetherWith ExitTransition.None },
                    predictivePopTransitionSpec = { EnterTransition.None togetherWith ExitTransition.None },
                    entryProvider = { key -> NavEntry(key) {
                        NavigationBar(windowInsets = WindowInsets(0, 0, 0, 0)) {
                            AlphaRoutes.tabs.getValue(state.role).forEach { tab ->
                                NavigationBarItem(
                                    selected = state.tab == tab.root,
                                    onClick = { navigation.target(tab.root)?.takeIf { it != state.route }?.let(onNavigate) },
                                    icon = { Text(tab.glyph) },
                                    label = { Text(if (state.lang == "en") tab.en else tab.fr, maxLines = 1) }
                                )
                            }
                        }
                    } })
            }
        }
    }
}
