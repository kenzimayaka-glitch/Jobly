package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class TalentOfferPresentationTest {
    @get:Rule val ui=createComposeRule()

    @Test fun offerSectionsAndSource(){
        val t=DeskLanguage(false)
        val data=JSONObject("""{"id":"fixture","displayTitle":"Recrutement : <b>Responsable achats</b>","displayCompanyName":"Société test","salaryMin":100,"salaryMax":250,"salaryCurrency":"XAF","sourceUrl":"https://jobs.example.test/opening","detailSections":{"missions":["Négocier","Négocier"],"profile":["Autonomie"],"formation":["Master"],"experience":["Deux ans"],"skills":["Achats"],"qualities":["Écoute"],"benefits":["Transport"],"application":["Consulter le site"]}}""")
        val name=offerHeadline(data,JSONObject())
        assertEquals("Responsable achats",name)
        assertEquals("100 – 250 XAF",offerSalary(data,t))
        val parts=offerParts(data,name)
        assertEquals(8,parts.size)
        assertEquals(listOf("Négocier"),parts["missions"])
        assertEquals(listOf("Master"),parts["education"])
        listOf("javascript:alert(1)","http://example.test/","https://a@b.example/","https://localhost","https://127.0.0.1","https://example.test:8888/").forEach{assertNull(offerSource(it))}
        ui.setContent{AlphaDesignTheme("light",false){
            Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())){
                TalentOfferContent(data,JSONObject(),t,"discovery",false){false}
            }
        }}
        ui.onNodeWithText("Responsable achats").assertExists()
        ui.onNodeWithTag("offer-source").performScrollTo().performClick()
        ui.onNodeWithText("Annuler").performClick()
        ui.onNodeWithText("Master").assertDoesNotExist()
        ui.onNodeWithTag("offer-section-education").performScrollTo().performClick()
        ui.onNodeWithText("Master").performScrollTo().assertIsDisplayed()
        ui.onNodeWithTag("offer-section-education").performClick()
        ui.onNodeWithText("Master").assertDoesNotExist()
    }

    @Test fun expiredSourceOnly(){
        val data=JSONObject("""{"sourceUrl":"https://jobs.example.test/opening","offerStatus":"EXPIRED"}""")
        ui.setContent{AlphaDesignTheme("dark",false){
            Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())){
                TalentOfferContent(data,JSONObject(),DeskLanguage(true),"discovery",true){error("no external call")}
            }
        }}
        ui.onNodeWithText("Expired job").assertExists()
        ui.onNodeWithTag("offer-source").assertIsNotEnabled()
        ui.onNodeWithTag("desk-apply").assertDoesNotExist()
    }

    @Test fun countryChoicesAreExplicitAndReversible(){
        val selection=androidx.compose.runtime.mutableStateOf(TalentRegion())
        ui.setContent{AlphaDesignTheme("dark",false){
            Column{TalentRegionPicker(DeskLanguage(false),selection.value){selection.value=it}}
        }}
        ui.onNodeWithTag("market-africa").performClick()
        ui.runOnIdle{assertEquals("africa",selection.value.scope)}
        ui.onNodeWithTag("market-countries").performClick()
        ui.onNodeWithTag("market-apply").assertIsNotEnabled()
        for(code in listOf("CM","SN")){
            ui.onNodeWithTag("market-search").performTextReplacement(code)
            ui.onNodeWithTag("market-country-"+code).performScrollTo().performClick()
        }
        ui.onNodeWithTag("market-apply").assertIsEnabled().performClick()
        ui.runOnIdle{assertEquals(TalentRegion("countries",listOf("CM","SN")),selection.value)}
        ui.onNodeWithTag("market-local").performClick()
        ui.runOnIdle{assertEquals(TalentRegion(),selection.value)}
    }
}
