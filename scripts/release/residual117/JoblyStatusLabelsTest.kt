package com.jobly.android

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

/** Verify what the candidate sees while the API continues to use the original codes. */
class JoblyStatusLabelsTest {
    @get:Rule val ui=createComposeRule()

    private fun review(english:Boolean){
        val calls=java.util.concurrent.CopyOnWriteArrayList<String>()
        val session=JoblySession(object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
                if(path=="/auth/username/login")return JSONObject().put("access_token","fixture")
                assertEquals("GET",method)
                assertEquals("fixture",bearer)
                assertNull(body)
                if(path=="/me")return JSONObject("""{"user":{"role":"talent","authUserId":"qaUser"}}""")
                calls.add(path)
                return when(path){
                    "/recruitment360/decisions?applicationId=app52"->JSONObject("""{"workspace":{
                        "application":{"id":"app52","recruitment360Status":"HIRED"},
                        "recruitment":{"id":"rec52","currentState":"CLOSED"}}}""")
                    "/recruitment360/reports?recruitmentId=rec52&applicationId=app52&candidate=1"->JSONObject(
                        """{"reviews":[{"id":"r52","status":"PENDING","comment":"QA"}]}""")
                    else->error("Unexpected request")
                }
            }
        })
        runBlocking{session.login("fixture","local")}
        val language=DeskLanguage(english)
        val row=JSONObject().put("id","app52")
        ui.setContent{
            AlphaDesignTheme(if(english)"dark" else "light",motion=false){
                Column(Modifier.verticalScroll(rememberScrollState())){
                    RecruitmentFile(language,session,row){error("Unexpected expiry")}
                }
            }
        }
        ui.onNodeWithText(if(english)"View 360 file" else "Consulter le dossier 360").performClick()
        val labels=if(english)listOf("Closed","Hired","Pending") else listOf("Clôturé","Embauche confirmée","En attente")
        ui.waitUntil(10000){ui.onAllNodesWithText(labels.last()).fetchSemanticsNodes().isNotEmpty()}
        for(label in labels)ui.onNodeWithText(label).performScrollTo().assertIsDisplayed()
        for(code in listOf("CLOSED","HIRED","PENDING"))ui.onNodeWithText(code).assertDoesNotExist()
        assertEquals(2,calls.size)
    }

    @Test fun j052FrenchReview()=review(false)
    @Test fun j052EnglishReview()=review(true)

    @Test fun paymentAndOfferLabelsFollowTheSelectedLanguage(){
        val fr=DeskLanguage(false)
        val en=DeskLanguage(true)
        for((code,label) in mapOf(
            "PENDING" to ("En attente" to "Pending"),
            "PENDING_PAYMENT" to ("En attente de paiement" to "Awaiting payment"),
            "SUCCESSFUL" to ("Réussi" to "Successful"),
            "FAILED" to ("Échec" to "Failed"),
            "REFUNDED" to ("Remboursé" to "Refunded"),
            "NEGOTIATION" to ("Négociation" to "Negotiation"),
            "OFFER" to ("Proposition d’embauche" to "Job offer")
        )){
            assertEquals(label.first,statusLabel(code,fr))
            assertEquals(label.second,statusLabel(code.lowercase(),en))
        }
        assertEquals("",statusLabel("",fr))
    }

    @Test fun partnerIdentityCodesAreIndependentOfApplicationLabels(){
        val fr=DeskLanguage(false)
        val en=DeskLanguage(true)
        assertEquals("Dossier transmis",partnerKycLabel("SUBMITTED",fr))
        assertEquals("Envoyée",statusLabel("SUBMITTED",fr))
        assertEquals("Verified",partnerKycLabel("verified",en))
        assertEquals("Identité vérifiée",partnerKycLabel("VERIFIED",fr))
        assertEquals("Under review",partnerKycLabel("PENDING",en))
        assertEquals("État indisponible",partnerKycLabel("UNKNOWN",fr))
        assertEquals("Status unavailable",partnerKycLabel("",en))
    }
}
