package com.jobly.android

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeJiaWelcomeTest {
    @get:Rule val compose=createComposeRule()

    @Test fun explicitActionsAndReducedMotion() {
        var continueCount=0
        var backCount=0
        compose.setContent {
            AlphaDesignTheme("dark") { NativeJiaWelcomeScreen("fr",false,{continueCount++},{backCount++}) }
        }
        compose.runOnIdle { assertEquals(0,continueCount); assertEquals(0,backCount) }
        compose.onNodeWithText("Choisir mon espace JOBLY").performClick()
        compose.onNodeWithText("Retour").performClick()
        compose.runOnIdle { assertEquals(1,continueCount); assertEquals(1,backCount) }
    }

    @Test fun officialPortraitAssetsAndAllLocales() {
        val assets=InstrumentationRegistry.getInstrumentation().targetContext.assets
        for (outfit in listOf("blue","white","yellow")) {
            for (layer in welcomeLayers(outfit)) {
                assets.open("jia/outfits/$outfit/$layer.webp").use { assertTrue(it.read()!=-1) }
            }
        }
        val expected=listOf("blue","yellow","white","yellow","blue","white","blue","yellow","white","yellow","blue","white","blue","yellow","white","yellow","white","blue","white","blue","yellow","blue","white","yellow")
        val interval=NativeJiaAppearanceRotation.INTERVAL_MS
        assertEquals(expected,expected.indices.map { NativeJiaWelcomeCopy.outfitAt(it*interval) })
        for(i in 0..2000) {
            assertEquals(NativeJiaWelcomeCopy.outfitAt(i*interval),NativeJiaWelcomeCopy.outfitAt((i+1)*interval-1))
            assertNotEquals(NativeJiaWelcomeCopy.outfitAt(i*interval),NativeJiaWelcomeCopy.outfitAt((i+1)*interval))
        }
        assertEquals(1L,NativeJiaAppearanceRotation.untilNext(interval-1))
        assertEquals(setOf("fr","en","ar","pt","es","sw"),NativeJiaWelcomeCopy.languages)
        for(language in NativeJiaWelcomeCopy.languages) assertEquals(4,NativeJiaWelcomeCopy.copy(language).features.size)
    }
}
