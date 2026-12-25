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
import java.io.ByteArrayOutputStream
import java.net.URL
import java.security.cert.Certificate
import javax.net.ssl.HttpsURLConnection

/** No real network, contact, legal acceptance, document or account. */
class DeskPartnerRecruiterTest {
    @get:Rule val ui=createComposeRule()
    private class SessionFixture(val role:String,val handler:(String,String,JSONObject?)->JSONObject):JoblyTransport{
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
            if(path=="/auth/username/login")return JSONObject().put("access_token","fixture")
            check(bearer=="fixture")
            if(path=="/me")return JSONObject().put("user",JSONObject().put("role",role).put("authUserId","qa"))
            return handler(path,method,body)
        }
        fun login()=runBlocking{JoblySession(this@SessionFixture).also{it.login("fixture","local")}}
    }

    private class Sink:HttpsURLConnection(URL("https://fixture.invalid/")){
        val bytes=ByteArrayOutputStream()
        override fun connect()=error("No network")
        override fun disconnect()=Unit
        override fun usingProxy()=false
        override fun getCipherSuite()="fixture"
        override fun getLocalCertificates():Array<Certificate> = emptyArray()
        override fun getServerCertificates():Array<Certificate> = emptyArray()
        override fun getOutputStream()=bytes
    }

    @Test fun j087MultipartBindsTwoSidesAndRejectsDuplicates(){
        val fields=mapOf("consentSecurity" to "true","locationText" to "Fixture")
        val first="image/png" to "abstract-front".toByteArray()
        val second="application/pdf" to "abstract-back".toByteArray()
        val sink=Sink()
        PartnerKycUpload(fields,first,second).writeTo(sink)
        val form=String(sink.bytes.toByteArray(),Charsets.UTF_8)
        assertTrue(form.contains("name=\"identityFront\"; filename=\"identityFront.png\""))
        assertTrue(form.contains("name=\"identityBack\"; filename=\"identityBack.pdf\""))
        assertTrue(form.contains("name=\"consentSecurity\"\r\n\r\ntrue"))
        assertTrue(form.indexOf("abstract-front") in 1 until form.indexOf("abstract-back"))
        val rejected=Sink()
        for(bad in listOf(first,"image/png" to ByteArray(0),"text/plain" to "bad".toByteArray(),"image/png" to ByteArray(2_097_153))){
            assertTrue(runCatching{PartnerKycUpload(fields,first,bad).writeTo(rejected)}.isFailure)
        }
        assertEquals(0,rejected.bytes.size())
    }

    @Test fun j104ChangingMonthsResetsConsentAndCancelNeverWrites(){
        val sent=mutableListOf<JSONObject>()
        val session=SessionFixture("recruiter"){path,method,payload->
            check(path==Desk.AGREEMENT.api && method=="POST")
            val p=requireNotNull(payload)
            sent.add(p)
            JSONObject().put("agreement",JSONObject(p.toString()).put("accepted",true))
        }.login()
        val data=JSONObject().put("terms","Fixture only").put("termsVersion","test-1")
        ui.setContent{
            Column(Modifier.verticalScroll(rememberScrollState())){
                AgreementConsent(session,DeskLanguage(true),data,false){action->runBlocking{action()}}
            }
        }
        val accept=ui.onNodeWithText("Accept agreement")
        accept.assertIsNotEnabled()
        ui.onNode(hasSetTextAction()).performTextInput("Fixture")
        ui.onNodeWithText("2").performClick()
        val checks=ui.onAllNodes(isToggleable())
        checks[0].performClick()
        checks[1].performClick()
        accept.assertIsEnabled()
        ui.onNodeWithText("3").performClick()
        checks[1].assertIsOff()
        accept.assertIsNotEnabled()
        checks[1].performClick()
        accept.performScrollTo().performClick()
        ui.onNodeWithText("Cancel").performClick()
        ui.runOnIdle{assertTrue(sent.isEmpty())}
        accept.performClick()
        ui.onNodeWithText("Confirm").performClick()
        ui.runOnIdle{
            val p=sent.single()
            assertEquals("Fixture",p.getString("companyName"))
            assertEquals(3,p.getInt("payrollDeductionMonths"))
            assertEquals("test-1",p.getString("termsVersion"))
            assertTrue(p.getBoolean("authorizedRepresentative") && p.getBoolean("acceptTerms"))
        }
    }

    @Test fun j109SearchKeepsEncodedTermsBeyondFirstPage(){
        val requests=mutableListOf<String>()
        val session=SessionFixture("recruiter"){path,method,_->
            check(method=="GET")
            requests.add(path)
            JSONObject().put("talents",org.json.JSONArray().put(JSONObject().put("name","Fixture")))
        }.login()
        runBlocking{
            for(page in 1..2)assertEquals("Fixture",session.readDesk(Desk.PEOPLE,page,"Énergie Douala").rows("talents").single().getString("name"))
            assertTrue(runCatching{session.readDesk(Desk.PEOPLE,0)}.isFailure)
        }
        assertEquals(listOf("/recruiter/talents?nativePage=1&search=%C3%89nergie+Douala","/recruiter/talents?nativePage=2&search=%C3%89nergie+Douala"),requests)
    }

    @Test fun j117WrongAcknowledgementAndWrongRoleAreRejected(){
        var count=0
        val talent=SessionFixture("talent"){path,method,body->
            check(path=="/talent/discoverability" && method=="POST")
            check(requireNotNull(body).getBoolean("publicDiscoverable")==false)
            count++
            JSONObject().put("ok",true).put("publicDiscoverable",count==1)
        }.login()
        val recruiter=SessionFixture("recruiter"){_,_,_->count++;error("must not send")}.login()
        runBlocking{
            assertTrue(runCatching{talent.changeVisibility(false)}.isFailure)
            talent.changeVisibility(false)
            assertTrue(runCatching{recruiter.changeVisibility(false)}.isFailure)
        }
        assertEquals(2,count)
    }

    @Test fun j113HideInternalNotesAndNeverRetryLostReply(){
        var writes=0
        val session=SessionFixture("talent"){path,method,body->
            if(method=="GET"){
                check(path=="/support/tickets")
                JSONObject("""{"tickets":[{"id":"ticket1","subject":"Access issue","status":"OPEN","messages":[{"body":"Staff only","isInternal":true},{"body":"Public answer","authorRole":"SUPPORT","isInternal":false}]}]}""")
            }else{
                check(path=="/support/tickets/ticket1/messages" && method=="POST")
                check(body?.field("body")=="Retry later")
                writes++
                throw java.io.IOException("Offline")
            }
        }.login()
        ui.setContent{DeskContent(session,DeskLanguage(true),Desk.SUPPORT,{}, {error("Unexpected expiry")})}
        ui.waitUntil(8000){ui.onAllNodesWithTag("ready/support").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithTag("ready/support").performScrollToNode(hasText("Access issue"))
        ui.onNodeWithText("Access issue").performClick()
        ui.onNodeWithText("Public answer").assertExists()
        ui.onNodeWithText("Staff only").assertDoesNotExist()
        ui.onNodeWithText("Reply").assertIsNotEnabled()
        ui.onNode(hasSetTextAction()).performScrollTo().performTextInput("Retry later")
        ui.onNodeWithText("Reply").performScrollTo().performClick()
        ui.onNodeWithText("Unconfirmed. Check before retrying.",substring=true).assertExists()
        ui.onNodeWithText("Retry later").assertExists()
        ui.runOnIdle{assertEquals(1,writes)}
    }
}

