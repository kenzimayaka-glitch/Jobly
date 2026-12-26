package com.jobly.android

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.ime
import androidx.compose.foundation.relocation.BringIntoViewRequester
import androidx.compose.foundation.relocation.bringIntoViewRequester
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.platform.LocalDensity

/** Ask the nearest scrolling parent for the whole field, including its label, after IME resize. */
@OptIn(ExperimentalFoundationApi::class)
internal fun Modifier.keepFieldVisible(): Modifier = composed {
    val requester = remember { BringIntoViewRequester() }
    var focused by remember { mutableStateOf(false) }
    val keyboard = WindowInsets.ime
    val density = LocalDensity.current
    if (focused) {
        val bottom = keyboard.getBottom(density)
        LaunchedEffect(bottom) {
            if (bottom > 0) {
                withFrameNanos { }
                requester.bringIntoView()
            }
        }
    }
    this.bringIntoViewRequester(requester).onFocusChanged { focused = it.hasFocus }
}
