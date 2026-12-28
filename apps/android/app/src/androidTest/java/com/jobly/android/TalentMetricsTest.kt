package com.jobly.android

import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class TalentMetricsTest {
    @get:Rule val ui=createComposeRule()

    @Test fun completeDenominators(){
        val jobs=JSONArray()
        assertTrue(talentDistribution(jobs,"location").isEmpty())
        repeat(12){jobs.put(JSONObject().put("contractType","T$it").put("location","Douala, Cameroun"))}
        jobs.put(JSONObject().put("contractType","T1").put("location","Douala"))
        jobs.put(JSONObject().put("contractType","  ").put("location",JSONObject.NULL))
        jobs.put(JSONObject.NULL)
        val contracts=talentDistribution(jobs,"contractType")
        assertEquals(15,contracts.sumOf{it.count})
        assertEquals(MarketSlice("T1",2),contracts.first())
        assertEquals(2,contracts.single{it.group==MarketGroup.OTHER}.count)
        assertEquals(2,contracts.single{it.group==MarketGroup.MISSING}.count)
        val cities=talentDistribution(jobs,"location")
        assertEquals(listOf(MarketSlice("Douala",13),MarketSlice("",2,MarketGroup.MISSING)),cities)
    }

    @Test fun screenReaderGetsFinalValue(){
        val value=mutableStateOf("—")
        ui.setContent{AlphaDesignTheme("light",motion=true){TalentCount(value.value)}}
        ui.onNodeWithText("—").assertExists()
        ui.runOnIdle{value.value="0"}
        ui.onNodeWithText("0").assertExists()
        ui.mainClock.autoAdvance=false
        ui.runOnUiThread{value.value="83"}
        ui.mainClock.advanceTimeBy(64)
        ui.onNodeWithText("83").assertExists()
        ui.mainClock.autoAdvance=true
        ui.runOnIdle{value.value="42%"}
        ui.onNodeWithText("42%").assertExists()
    }

    @Test fun selectableDistributionRtl(){
        val sample=JSONObject("""{"jobs":[{"contractType":"CDD"},{"contractType":"CDI"},{"contractType":"CDI"}]}""")
        ui.setContent{
            val density=LocalDensity.current.density
            CompositionLocalProvider(LocalDensity provides Density(density,2f),LocalLayoutDirection provides LayoutDirection.Rtl){
                AlphaDesignTheme("dark",motion=false){
                    androidx.compose.foundation.layout.Column(androidx.compose.ui.Modifier.verticalScroll(androidx.compose.foundation.rememberScrollState())){
                        TalentMarketMetrics(sample,DeskLanguage(false,true),"—")
                    }
                }
            }
        }
        ui.onNodeWithTag("contract-share-0").assertIsSelected()
        ui.onNodeWithTag("contract-share-1").performScrollTo().performClick()
        ui.onNodeWithTag("contract-share-1").assertIsSelected()
        ui.onNodeWithText("1 / 3 عروض").assertExists()
        ui.onNodeWithText("CDI · 2").assertExists()
    }

    @Test fun zeroIsNotMissing(){
        val empty=mutableStateOf(false)
        ui.setContent{
            AlphaDesignTheme("light",motion=false){
                androidx.compose.foundation.layout.Column{
                    TalentMarketMetrics(if(empty.value)JSONObject().put("jobs",JSONArray()) else JSONObject(),
                        DeskLanguage(false),"Indisponible")
                }
            }
        }
        ui.onNodeWithText("Indisponible").assertIsDisplayed()
        ui.onNodeWithText("Offres de l’échantillon · 0").assertDoesNotExist()
        ui.runOnIdle{empty.value=true}
        ui.onNodeWithText("Indisponible").assertDoesNotExist()
        ui.onNodeWithText("Offres de l’échantillon · 0").assertIsDisplayed()
        ui.onNodeWithTag("contract-share-0").assertDoesNotExist()
    }
}
