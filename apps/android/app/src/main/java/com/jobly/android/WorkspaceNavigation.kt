package com.jobly.android

import android.view.accessibility.AccessibilityManager
import androidx.compose.animation.*
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.navigation3.runtime.NavEntry
import androidx.navigation3.ui.NavDisplay

private fun deskTransition(enabled:Boolean, direction:Int):ContentTransform {
    if (!enabled) return EnterTransition.None togetherWith ExitTransition.None
    val enter = slideInHorizontally(tween(210)) { direction * it / 14 } + fadeIn(tween(165))
    val exit = slideOutHorizontally(tween(155)) { -direction * it / 22 } + fadeOut(tween(115))
    return enter togetherWith exit
}

/** Only enum destinations enter the stack. No credential, document or session payload is saved here. */
@Composable internal fun WorkspaceNavigation(
    stack:List<Desk>,
    back:()->Unit,
    screen:@Composable (Desk)->Unit
){
    val manager=LocalContext.current.getSystemService(AccessibilityManager::class.java)
    var exploring by remember(manager){mutableStateOf(manager?.isTouchExplorationEnabled==true)}
    DisposableEffect(manager){
        val listener=AccessibilityManager.TouchExplorationStateChangeListener { exploring=it }
        manager?.addTouchExplorationStateChangeListener(listener)
        onDispose{ manager?.removeTouchExplorationStateChangeListener(listener) }
    }
    val animate=LocalAlphaMotion.current && !exploring && authMotion()
    NavDisplay(
        backStack=stack,
        modifier=Modifier.fillMaxSize().clipToBounds(),
        onBack=back,
        transitionSpec={deskTransition(animate,1)},
        popTransitionSpec={deskTransition(animate,-1)},
        predictivePopTransitionSpec={deskTransition(animate,-1)},
        entryProvider={destination->NavEntry(destination){
            Box(Modifier.fillMaxSize().testTag("stage"+destination.route)){
                screen(destination)
            }
        }}
    )
}
