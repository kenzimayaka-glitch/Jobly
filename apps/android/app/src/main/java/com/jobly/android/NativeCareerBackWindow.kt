package com.jobly.android

import android.os.Build
import android.view.Window
import android.window.BackEvent
import android.window.OnBackAnimationCallback
import android.window.OnBackInvokedDispatcher
import androidx.annotation.RequiresApi
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsPropertyKey
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.DialogWindowProvider
import androidx.compose.ui.window.SecureFlagPolicy

internal val CareerBackWindowProgress = SemanticsPropertyKey<Float>("CareerBackWindowProgress")

/** Back is bound to this secure dialog window rather than the hidden Activity shell. */
@Composable internal fun NativeCareerBackWindow(motion: Boolean, onBack: () -> Unit, content: @Composable () -> Unit) {
    Dialog(
        onDismissRequest = onBack,
        properties = DialogProperties(securePolicy = SecureFlagPolicy.SecureOn,
            usePlatformDefaultWidth = false, dismissOnClickOutside = false)
    ) {
        val view = LocalView.current
        val window = (view.parent as? DialogWindowProvider)?.window ?: (view as? DialogWindowProvider)?.window
        var progress by remember { mutableFloatStateOf(0f) }
        var direction by remember { mutableFloatStateOf(1f) }
        if (Build.VERSION.SDK_INT >= 34 && window != null) {
            CareerBackWindowCallback(window, { value, fromRight ->
                progress = value.coerceIn(0f, 1f)
                direction = if (fromRight) -1f else 1f
            }, { progress = 0f }, { progress = 0f; onBack() })
        }
        Surface(color = MaterialTheme.colorScheme.background, modifier = Modifier.fillMaxSize()) {
            Box(Modifier.fillMaxSize().testTag("career-back-window")
                .semantics { this[CareerBackWindowProgress] = progress }
                .graphicsLayer {
                    if (motion) {
                        scaleX = 1f - .075f * progress
                        scaleY = scaleX
                        translationX = direction * size.width * .09f * progress
                    }
                }) { content() }
        }
    }
}

@RequiresApi(34)
@Composable
private fun CareerBackWindowCallback(window: Window, onProgress: (Float, Boolean) -> Unit,
    onCancel: () -> Unit, onCommit: () -> Unit) {
    val progress by rememberUpdatedState(onProgress)
    val cancel by rememberUpdatedState(onCancel)
    val commit by rememberUpdatedState(onCommit)
    DisposableEffect(window) {
        val dispatcher = window.onBackInvokedDispatcher
        val callback = object : OnBackAnimationCallback {
            override fun onBackStarted(backEvent: BackEvent) =
                progress(backEvent.progress, backEvent.swipeEdge == BackEvent.EDGE_RIGHT)
            override fun onBackProgressed(backEvent: BackEvent) =
                progress(backEvent.progress, backEvent.swipeEdge == BackEvent.EDGE_RIGHT)
            override fun onBackCancelled() = cancel()
            override fun onBackInvoked() = commit()
        }
        dispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, callback)
        onDispose { dispatcher.unregisterOnBackInvokedCallback(callback) }
    }
}
