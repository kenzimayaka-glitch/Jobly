package com.jobly.android

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class JoblyLargeTextNavigationTest {
    @get:Rule val ui=createComposeRule()
    private fun exercise(language:String){
        val requests=mutableListOf<String>()
        val pages=mutableListOf<String>()
        val fr=language=="fr"
        ui.setContent {
            val density=LocalDensity.current.density
            CompositionLocalProvider(LocalDensity provides Density(density,1.5f)) {
                AlphaDesignTheme(if(fr)"dark" else "light",motion=false) {
                    Box(Modifier.size(360.dp,640.dp)){
                        NativeTalentHomeScreen(NativeTalentHomeData(firstName="Sam",offers=2,applications=1),
                            language,{pages.add(it)},{requests.add(it)},{},onClose={},motion=false)
                    }
                }
            }
        }
        val tab=ui.onNodeWithContentDescription(if(fr)"Candidatures" else "Applications")
        tab.assertIsDisplayed().assertHasClickAction()
        val field=ui.onNode(hasSetTextAction())
        field.performScrollTo().assertIsDisplayed().performTextReplacement("  Douala  ")
        val search=ui.onNodeWithText(if(fr)"Chercher" else "Search")
        search.performScrollTo().assertIsDisplayed().assertHasClickAction()
        ui.waitForIdle()
        val button=search.fetchSemanticsNode().boundsInRoot
        val navigation=tab.fetchSemanticsNode().boundsInRoot
        assertTrue(button.height>0 && button.bottom<=navigation.top+1)
        search.performTouchInput{click()}
        ui.runOnIdle{assertEquals(listOf("Douala"),requests)}
        tab.assertIsDisplayed().performTouchInput{click()}
        ui.runOnIdle{assertEquals(listOf("/candidatures"),pages)}
    }
    @Test fun frenchLargeType()=exercise("fr")
    @Test fun englishLargeType()=exercise("en")
}
