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

    @Test fun receiptTimeUsesDeviceZoneAndSelectedLanguage(){
        val douala=java.time.ZoneId.of("Africa/Douala")
        val instant="2026-12-26T23:30:00.123Z"
        assertEquals("27 décembre 2026 à 00:30",deskLocalDate(instant,DeskLanguage(false),zone=douala))
        assertEquals("27 December 2026 at 00:30",deskLocalDate(instant,DeskLanguage(true),zone=douala))
        assertEquals("27 décembre 2026",deskLocalDate(instant,DeskLanguage(false),showTime=false,zone=douala))
    }

    @Test fun calendarDatesStayFixedAndOffsetsRespectSummerTime(){
        val fr=DeskLanguage(false)
        val paris=java.time.ZoneId.of("Europe/Paris")
        val west=java.time.ZoneId.of("America/Los_Angeles")
        assertEquals("1 janvier 2027",deskLocalDate("2027-01-01",fr,zone=west))
        assertEquals("31 décembre 2026 à 13:30",deskLocalDate("2027-01-01T00:30:00+03:00",fr,zone=west))
        assertEquals("29 mars 2026 à 01:45",deskLocalDate("2026-03-29T00:45:00Z",fr,zone=paris))
        assertEquals("29 mars 2026 à 03:15",deskLocalDate("2026-03-29T01:15:00Z",fr,zone=paris))
    }

    @Test fun undatedAndInvalidValuesDoNotInventAnInstant(){
        val fr=DeskLanguage(false)
        assertEquals("",deskLocalDate("  ",fr))
        assertEquals("Date indisponible",deskLocalDate("2026-02-29",fr))
        assertEquals("Date unavailable",deskLocalDate("not an instant",DeskLanguage(true)))
        assertEquals("15 mai 2026 à 09:25",deskLocalDate("2026-05-15T09:25",fr))
        assertEquals("revision-1",deskCvVersion("revision-1",fr))
        assertEquals("20 décembre 2026",deskCvVersion("2026-12-20",fr))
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
