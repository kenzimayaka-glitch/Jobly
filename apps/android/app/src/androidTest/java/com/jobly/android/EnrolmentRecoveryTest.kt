package com.jobly.android

import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test

class EnrolmentRecoveryTest {
    private val profile=mapOf("firstName" to "A","lastName" to "B","country" to "CM","phone" to "000","username" to " jb-teSt ")
    private class Fixture:JoblyTransport {
        var availability=JSONObject().put("available",true)
        var ack=JSONObject("""{"ok":true,"userId":"new","username":"JB-TEST"}""")
        var identity=JSONObject("""{"userId":"new","hasUsername":true,"needsSetup":false}""")
        var checks=0
        var writes=0
        var reads=0
        var disconnected=false
        var onCheck:()->Unit={}
        var onRead:()->Unit={}
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
            if(path=="/auth/android-signup"){
                check(method=="POST" && bearer.isEmpty())
                return if(body?.field("action")=="start")JSONObject().put("requested",true)
                    else JSONObject().put("access_token","fixture")
            }
            check(bearer=="fixture")
            return when(path){
                "/auth/username/check?username=JB-TEST"->{
                    check(method=="GET" && body==null)
                    checks++
                    onCheck()
                    availability
                }
                "/auth/complete-signup"->{
                    check(method=="POST" && body?.field("username")=="JB-TEST")
                    writes++
                    ack
                }
                "/auth/identity-status"->{
                    check(method=="GET" && body==null)
                    reads++
                    onRead()
                    if(disconnected)throw JoblyFailure(503)
                    identity
                }
                else->error("Unexpected request")
            }
        }
    }
    private suspend fun confirmed(io:Fixture):Enrolment {
        val form=Enrolment(io)
        form.start("qa@example.invalid")
        form.confirm("00000000","Demo-Code-59","",true)
        return form
    }

    @Test fun canonicalSignupIdentifier(){
        assertEquals("JB-ALICE-2",signupIdentifier(" ｊｂ－Alice-2 "))
        assertEquals("JB-"+"A".repeat(37),signupIdentifier("jb-"+"a".repeat(37)))
        for(name in listOf("old","JB-A","JB-AA-","JB-A--B","JB-AA&x=1","JB-"+"a".repeat(38)))assertNull(signupIdentifier(name))
    }
    @Test fun invalidAndTakenNamesNeverWrite()=runBlocking{
        val io=Fixture()
        val form=confirmed(io)
        assertTrue(runCatching{form.submitProfile(profile+("username" to "JB-A?"))}.exceptionOrNull() is IllegalArgumentException)
        assertEquals(0,io.checks)
        io.availability=JSONObject("""{"available":false,"reason":"taken"}""")
        val failure=runCatching{form.submitProfile(profile)}.exceptionOrNull()
        assertTrue(failure is JoblyFailure && failure.status==409)
        assertEquals(1,io.checks)
        assertEquals(0,io.writes)
    }
    @Test fun malformedAvailabilityCannotAuthorizeSubmission()=runBlocking{
        val io=Fixture()
        val form=confirmed(io)
        io.availability=JSONObject().put("available","true")
        val failure=runCatching{form.submitProfile(profile)}.exceptionOrNull()
        assertTrue(failure is JoblyFailure && failure.status==503)
        assertEquals(0,io.writes)
    }
    @Test fun readbackRetryDoesNotReplayProfile()=runBlocking{
        val io=Fixture()
        val form=confirmed(io)
        io.disconnected=true
        val failure=runCatching{form.submitProfile(profile)}.exceptionOrNull()
        assertTrue(failure is JoblyFailure && failure.status==503)
        assertTrue(form.awaitingReadback)
        assertTrue(runCatching{form.submitProfile(profile)}.isFailure)
        assertTrue(runCatching{form.complete(profile)}.isFailure)
        io.disconnected=false
        assertEquals("JB-TEST",form.verifyProfile())
        assertFalse(form.awaitingReadback)
        assertTrue(runCatching{form.verifyProfile()}.isFailure)
        assertEquals(1,io.checks)
        assertEquals(1,io.writes)
        assertEquals(2,io.reads)
    }
    @Test fun differentAccountOrIncompleteIdentityCannotConfirm()=runBlocking{
        val io=Fixture()
        val form=confirmed(io)
        io.identity.put("userId","other")
        assertTrue(runCatching{form.submitProfile(profile)}.isFailure)
        assertTrue(form.awaitingReadback)
        io.identity.put("userId","new").put("needsSetup",true)
        assertTrue(runCatching{form.verifyProfile()}.isFailure)
        io.identity.put("needsSetup",false).put("hasUsername","true")
        assertTrue(runCatching{form.verifyProfile()}.isFailure)
        io.identity.put("hasUsername",true)
        assertEquals("JB-TEST",form.verifyProfile())
        assertEquals(1,io.writes)
    }
    @Test fun mismatchedUsernameIsNeverDisplayed()=runBlocking{
        val io=Fixture()
        val form=confirmed(io)
        io.ack.put("username","JB-OTHER")
        assertTrue(runCatching{form.submitProfile(profile)}.isFailure)
        assertFalse(form.awaitingReadback)
        assertEquals(1,io.writes)
        assertEquals(0,io.reads)
    }
    @Test fun lateRepliesCannotReviveClosedEnrolment()=runBlocking{
        val io=Fixture()
        val form=confirmed(io)
        io.onCheck={form.clear()}
        assertTrue(runCatching{form.submitProfile(profile)}.isFailure)
        assertEquals(0,io.writes)
        val other=Fixture()
        val next=confirmed(other)
        other.onRead={next.clear()}
        assertTrue(runCatching{next.submitProfile(profile)}.isFailure)
        assertFalse(next.awaitingReadback)
        assertTrue(runCatching{next.verifyProfile()}.isFailure)
        assertEquals(1,other.reads)
    }
    @Test fun offlineLabelsOnlySeparatePresentValues()=runBlocking{
        val io=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject=when(path){
                "/auth/username/login"->JSONObject().put("access_token","fixture")
                "/me"->JSONObject("""{"user":{"role":"TALENT","authUserId":"person"}}""")
                "/jobs?page=1&limit=20"->JSONObject("""{"jobs":[{"title":"QA"},{"title":"Mobile","status":" "},{"title":"API","status":"OPEN"},{"status":"OPEN"}]}""")
                else->error("Unexpected request")
            }
        }
        val session=JoblySession(io)
        session.login("fixture","local")
        session.readDesk(Desk.JOBS)
        assertEquals(listOf("QA","Mobile","API · OPEN"),session.recent[Desk.JOBS]?.second)
    }
}
