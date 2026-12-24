package com.jobly.android

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class DirectJoblyTest {
    @get:Rule val ui=createComposeRule()
    private class Fixture(val role:String="TALENT"):JoblyTransport {
        val calls=mutableListOf<String>()
        var submitted=0
        var seen=false
        var receipt=true
        var uploads=0
        override suspend fun upload(bytes:ByteArray,bearer:String):JSONObject {
            check(bearer=="test-session")
            uploads++
            return JSONObject().put("stored",receipt).put("ok",true).put("fileName","CV.pdf")
        }
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
            calls.add(path)
            val result=JSONObject()
            if(path=="/auth/username/login"){
                check(bearer.isBlank() && method=="POST")
                return result.put("access_token","test-session")
            }
            check(bearer=="test-session")
            return when(path){
                "/talent/discoverability"->{
                    check(method=="POST")
                    result.put("ok",true).put("publicDiscoverable",receipt && body!!.getBoolean("publicDiscoverable"))
                }
                "/recruiter/applications/ab"->{
                    check(method=="PATCH")
                    result.put("application",JSONObject().put("id",if(receipt)"ab" else "ba").put("status",body!!.getString("status")))
                }
                "/me"->result.put("user",JSONObject().put("role",role).put("authUserId","owner1").put("firstName","QA"))
                "/notifications?limit=50"->JSONObject("""{"notifications":[{"id":"n1","title":"Entretien QA","body":"Vendredi"}]}""")
                "/notifications"->{
                    check(method=="PATCH" && body?.field("id")=="n1")
                    seen=true
                    JSONObject("""{"notification":{"id":"n1","readAt":"2026-12-24"}}""")
                }
                "/jobs/abc"->{
                    require(body!=null && body.field("owner")=="owner1" && body.field("source")=="recruiter")
                    when(body.field("action")){
                        "prepare"->result.put("state","READY").put("revision","rev").put("file","CV.pdf").put("version","v1")
                        "apply"->{
                            check(body.getBoolean("consent") && body.field("revision")=="rev" && body.field("version")=="v1")
                            submitted++
                            if(receipt)result.put("reference","R1").put("submittedAt","2026-12-24")
                            result.put("state","RECEIVED")
                        }
                        else->error("Unexpected operation")
                    }
                }
                else->error("Unexpected request")
            }
        }
    }
    private fun authenticated(f:Fixture)=JoblySession(f).also{runBlocking{it.login("fixture","local")}}
    @Test fun uniqueDestinationsForEachRole(){
        val all=mutableSetOf<Desk>()
        for(role in listOf("talent","recruiter","admin","partner")){
            val tabs=Desk.allowed(role)
            assertTrue(tabs.size>=5)
            assertEquals(tabs.size,tabs.map{it.route}.distinct().size)
            all.addAll(tabs)
        }
        assertEquals(Desk.entries.toSet(),all)
        assertTrue(Desk.allowed("guest").isEmpty())
        assertFalse(Desk.OFFERS in Desk.allowed("talent"))
        assertFalse(Desk.ACCOUNTS in Desk.allowed("recruiter"))
    }
    @Test fun wrongRoleAndSignedOutRequestsFailBeforeTransport()=runBlocking {
        val f=Fixture()
        val session=authenticated(f)
        assertTrue(runCatching{session.readDesk(Desk.FINANCE)}.isFailure)
        session.close()
        assertTrue(runCatching{session.call("/me")}.isFailure)
        assertEquals(2,f.calls.size)
    }
    @Test fun onlySubmitThePreparedRoleSpecificCv()=runBlocking {
        val f=Fixture()
        val session=authenticated(f)
        val ready=session.internalOffer("abc","prepare")
        assertEquals(0,f.submitted)
        assertTrue(runCatching{session.internalOffer("def","apply",ready)}.isFailure)
        assertTrue(runCatching{session.internalOffer("../abc","prepare")}.isFailure)
        assertEquals("R1",session.internalOffer("abc","apply",ready).getString("reference"))
        assertEquals(1,f.submitted)
    }
    @Test fun aMissingReceiptNeverConfirmsSubmission()=runBlocking {
        val f=Fixture().apply{receipt=false}
        val session=authenticated(f)
        val ready=session.internalOffer("abc","prepare")
        assertTrue(runCatching{session.internalOffer("abc","apply",ready)}.isFailure)
    }
    @Test fun rejectMismatchedAcknowledgements()=runBlocking {
        val talent=Fixture()
        val employer=Fixture("RECRUITER")
        val t=authenticated(talent)
        val e=authenticated(employer)
        assertTrue(runCatching{e.changeVisibility(true)}.isFailure)
        assertTrue(runCatching{t.changeApplication("ab","INTERVIEW")}.isFailure)
        assertTrue(runCatching{e.changeApplication("ab","CLOSED")}.isFailure)
        assertEquals(2,talent.calls.size)
        assertEquals(2,employer.calls.size)
        t.changeVisibility(true)
        e.changeApplication("ab","INTERVIEW")
        talent.receipt=false
        employer.receipt=false
        assertTrue(runCatching{t.changeVisibility(true)}.isFailure)
        assertTrue(runCatching{e.changeApplication("ab","INTERVIEW")}.isFailure)
    }
    @Test fun cvIsRestrictedToTalentAndAcknowledged()=runBlocking {
        val f=Fixture()
        val talent=authenticated(f)
        val pdf="%PDF-1.4".toByteArray()
        assertTrue(runCatching{authenticated(Fixture("RECRUITER")).uploadCv(pdf)}.isFailure)
        assertTrue(runCatching{talent.uploadCv("invalid".toByteArray())}.isFailure)
        assertTrue(runCatching{talent.uploadCv(pdf.copyOf(PDF_LIMIT+1))}.isFailure)
        assertEquals(0,f.uploads)
        talent.uploadCv(pdf)
        f.receipt=false
        assertTrue(runCatching{talent.uploadCv(pdf)}.isFailure)
        talent.close()
        assertTrue(runCatching{talent.uploadCv(pdf)}.isFailure)
        assertEquals(2,f.uploads)
    }
    @Test fun notificationReadIsExplicit(){
        val f=Fixture()
        val session=authenticated(f)
        ui.setContent{AlphaDesignTheme("light",motion=false){JoblyDesk(session){}}}
        ui.onNodeWithText("Menu").performClick()
        ui.onNodeWithTag("menu/notifications").performScrollTo().performClick()
        ui.waitUntil(15000){ui.onAllNodesWithText("Entretien QA").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithText("Entretien QA").performClick()
        assertFalse(f.seen)
        ui.onNode(hasText("Marquer comme lue") or hasText("Mark as read")).performScrollTo().performClick()
        ui.waitUntil(15000){f.seen && f.calls.count{it=="/notifications?limit=50"}==2}
        assertEquals(1,f.calls.count{it=="/notifications"})
    }
}
