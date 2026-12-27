package com.jobly.android

import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeTalentHomeAccessibilityTest {
    @get:Rule val ui = createComposeRule()

    @Test fun profileRangeTracksValidScoresAndNeverInventsZero() {
        val score = mutableStateOf<Int?>(null)
        ui.setContent {
            AlphaDesignTheme("dark", motion = true) {
                NativeTalentHomeScreen(
                    NativeTalentHomeData(completion = score.value, allowMotion = false),
                    "en", {}, {}, {}
                )
            }
        }
        fun gauge() = ui.onNodeWithTag("talent-profile-progress", useUnmergedTree = true)
        gauge().assertDoesNotExist()
        for (value in listOf(0, 73, 100)) {
            ui.runOnIdle { score.value = value }
            ui.onNodeWithText("$value%").assertExists()
            gauge().assert(SemanticsMatcher.expectValue(
                SemanticsProperties.ProgressBarRangeInfo,
                ProgressBarRangeInfo(value / 100f, 0f..1f)
            ))
        }
        ui.runOnIdle { score.value = 101 }
        gauge().assertDoesNotExist()
        ui.onNodeWithText("101%").assertDoesNotExist()
    }

    @Test fun reducedMotionLoadingAnnouncesStatusWithoutAnIndeterminateGauge() {
        ui.setContent {
            AlphaDesignTheme("light", motion = true) {
                NativeTalentHomeScreen(
                    NativeTalentHomeData(loading = true, allowMotion = false),
                    "en", {}, {}, {}
                )
            }
        }
        ui.onNodeWithText("Loading…").assert(
            SemanticsMatcher.expectValue(SemanticsProperties.LiveRegion, LiveRegionMode.Polite)
        )
        ui.onNode(SemanticsMatcher.keyIsDefined(SemanticsProperties.ProgressBarRangeInfo),
            useUnmergedTree = true).assertDoesNotExist()
    }
}
