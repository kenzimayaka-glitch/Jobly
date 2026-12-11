package com.jobly.android

import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.dp
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class AlphaImmersiveComponentsTest {
    @get:Rule val compose = createComposeRule()
    @Test fun staticModeKeepsActionsAndRealProgress() {
        var actions = 0
        compose.setContent {
            AlphaDesignTheme("dark", motion = false) {
                Column {
                    AlphaImmersiveHeading("Fixture")
                    AlphaMetricProgress(.72f, Modifier.testTag("metric"))
                    AlphaImmersiveButton({ actions++ }, Modifier.testTag("enabled")) { Text("Open") }
                    AlphaImmersiveButton({ actions++ }, Modifier.testTag("disabled"), enabled = false) { Text("Locked") }
                    AlphaSkeletonCard()
                }
            }
        }
        compose.onNodeWithTag("metric").assert(SemanticsMatcher.expectValue(
            SemanticsProperties.ProgressBarRangeInfo, ProgressBarRangeInfo(.72f, 0f..1f)))
        compose.onNodeWithTag("disabled").assertIsNotEnabled()
        compose.onNodeWithTag("enabled").performClick()
        compose.runOnIdle { assertEquals(1, actions) }
    }
    @Test fun guttersAreBoundedAndResponsive() {
        assertEquals(12.dp, alphaGutterForWidth(320))
        assertEquals(16.dp, alphaGutterForWidth(390))
        assertEquals(24.dp, alphaGutterForWidth(600))
        assertEquals(160.dp, alphaGutterForWidth(1600))
    }
}
