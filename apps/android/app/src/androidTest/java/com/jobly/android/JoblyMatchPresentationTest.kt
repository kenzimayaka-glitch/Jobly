package com.jobly.android

import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import org.junit.Rule

class JoblyMatchPresentationTest {
    @get:Rule val ui=createComposeRule()
    @Test fun noRoundingOrInventedScore(){
        for(value in listOf(0,89,90,91,100)){
            assertEquals(value,deskPercent(JSONObject().put("matchPercent",value)))
        }
        for(value in listOf(JSONObject.NULL,-1,101,89.99,"NaN","",true)){
            assertNull(deskPercent(JSONObject().put("matchPercent",value)))
        }
        assertNull(deskPercent(JSONObject()))
    }
    @Test fun reasonsUseSelectedLanguage(){
        val reasons=listOf("Ville souhaitée","Contrat souhaité","Métier cible correspondant","Télétravail compatible","Expérience suffisante")
        reasons.forEach{
            assertNotEquals(it,deskReason(it,DeskLanguage(true)))
            assertEquals(it,deskReason(it,DeskLanguage(false)))
        }
    }
    @Test fun distinguishZeroFromMissing(){
        ui.setContent{
            androidx.compose.foundation.layout.Column{
                DeskMatchGauge(JSONObject(),DeskLanguage(true))
                DeskMatchGauge(JSONObject().put("matchPercent",0),DeskLanguage(false))
            }
        }
        ui.onNodeWithText("Match score unavailable").assertIsDisplayed()
        ui.onNodeWithText("Compatibilité · 0 %").assertIsDisplayed()
    }
}
