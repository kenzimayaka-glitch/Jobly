package com.jobly.android
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeTalentHomeTest {
    @get:Rule val compose=createComposeRule()
    @Test fun unavailableIsNotZeroAndRouteIsBounded(){
        assertEquals("—",NativeTalentHomeContract.count(null))
        assertEquals("0",NativeTalentHomeContract.count(0))
        assertEquals("—",NativeTalentHomeContract.percent(101))
        assertEquals("0%",NativeTalentHomeContract.percent(0))
        assertFalse(NativeTalentHomeContract.accepts("/admin"))
        assertFalse(NativeTalentHomeContract.accepts("https://other.test"))
        val offer=NativeTalentOffer("abc-1","discovery","Title",null,null,70)
        assertEquals("/jobs/abc-1?source=discovery",NativeTalentHomeContract.offerRoute(offer))
        assertNull(NativeTalentHomeContract.offerRoute(offer.copy(id="../admin")))
        assertNull(NativeTalentHomeContract.offerRoute(offer.copy(source="admin")))
    }
    @Test fun sixLanguagesHaveCompleteCopy(){
        assertEquals(setOf("fr","en","ar","pt","es","sw"),NativeTalentCopy.languages)
        assertTrue(NativeTalentCopy.keys.size>=40)
        for(lang in NativeTalentCopy.languages)for(key in NativeTalentCopy.keys)assertTrue(NativeTalentCopy.text(key,lang).isNotBlank())
        assertEquals("تحدث إلى J’IA",NativeTalentCopy.text("Parler à J’IA","ar"))
    }
    @Test fun compactArabicLargeTextKeepsActions(){
        val actions=mutableListOf<String>()
        compose.setContent{AlphaDesignTheme("light"){
            val density=LocalDensity.current
            CompositionLocalProvider(LocalDensity provides Density(density.density,2f)){
                Box(Modifier.width(320.dp).fillMaxHeight()){
                    NativeTalentHomeScreen(NativeTalentHomeData(), "ar",{actions.add(it)},{},{},motion=false)
                }
            }
        }}
        compose.onNodeWithText("تحدث إلى J’IA").performScrollTo().assertIsDisplayed().performClick()
        compose.runOnIdle{assertEquals(listOf("/ai/companion"),actions)}
        compose.onNodeWithContentDescription("خيارات أخرى").performScrollTo().assertIsDisplayed()
    }
    @Test fun nativeHomeUsesRealZeroAndExplicitActions(){
        val actions=mutableListOf<String>()
        compose.setContent{AlphaDesignTheme("light"){NativeTalentHomeScreen(NativeTalentHomeData(offers=0), "fr",{actions.add(it)},{},{})}}
        compose.onNodeWithText("0").performScrollTo().assertIsDisplayed()
        compose.onNodeWithText("Parler à J’IA").performScrollTo().performClick()
        compose.runOnIdle{assertEquals(listOf("/ai/companion"),actions)}
    }
}
