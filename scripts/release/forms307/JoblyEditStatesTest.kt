package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.net.UnknownHostException

/** Only synthetic records. No device storage, live service, or external navigation. */
class JoblyEditStatesTest {
    @get:Rule val ui=createComposeRule()
    private val t=DeskLanguage(true)
    private val expired:()->Unit={error("Unexpected expiry")}
    private val offline=t.error(UnknownHostException())
    private val denied=t.error(JoblyFailure(403))
    private val warning="Unconfirmed. Check before retrying. "
    private fun session(role:String="recruiter",route:suspend (String,String,JSONObject?)->JSONObject):JoblySession {
        val transport=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                if(path=="/auth/username/login")return JSONObject().put("access_token","fixture")
                assertEquals("fixture",bearer)
                if(path=="/me")return JSONObject().put("user",JSONObject().put("authUserId","test307").put("role",role))
                return route(path,method,body)
            }
        }
        return runBlocking{JoblySession(transport).also{it.login("fixture","local")}}
    }
    private fun show(scroll:Boolean=true,content:@Composable ()->Unit){
        ui.setContent{AlphaDesignTheme("light",motion=false){
            Surface(Modifier.fillMaxSize()){
                if(scroll)Column(Modifier.safeDrawingPadding().verticalScroll(rememberScrollState())){content()}
                else content()
            }
        }}
    }
    private fun visible(label:String):SemanticsNodeInteraction{
        ui.waitUntil(10000){ui.onAllNodesWithText(label).fetchSemanticsNodes().isNotEmpty()}
        val node=ui.onNodeWithText(label)
        node.performScrollTo()
        ui.waitUntil(10000){node.isDisplayed()}
        return node.assertIsDisplayed()
    }
    private fun tap(label:String){visible(label).performClick()}
    private fun capture(id:String,label:String){
        visible(label)
        ui.waitForIdle()
        saveFrame016(id)
    }
    private fun loading(id:String){
        val progress=SemanticsMatcher.keyIsDefined(SemanticsProperties.ProgressBarRangeInfo)
        ui.waitUntil(10000){ui.onAllNodes(progress).fetchSemanticsNodes().isNotEmpty()}
        val node=ui.onNode(progress)
        if(!node.isDisplayed())node.performScrollTo()
        node.assertIsDisplayed()
        saveFrame016(id)
    }
    @Test fun j100EditRetainsTextAndChannelAcrossRefusalAndDisconnect(){
        val first=CompletableDeferred<Unit>()
        var writes=0
        val job=JSONObject("""{"id":"job1","title":"Analyst","location":"Douala","description":"Quality review","status":"published","applicationReady":true,"applicationProfile":{"channel":"JOBLY","adapterKey":"JOBLY_ATS_CV_ONLY"}}""")
        val session=session{path,method,body->
            when(path){
                Desk.OFFERS.api->JSONObject().put("jobs",org.json.JSONArray().put(JSONObject(job.toString())))
                Desk.INBOX.api->JSONObject("""{"applications":[]}""")
                else->{
                    assertEquals("PATCH",method)
                    assertEquals("/recruiter/jobs/job1",path)
                    val payload=checkNotNull(body)
                    assertEquals("Senior Analyst",payload.field("title"))
                    assertFalse(payload.has("joblyCvOnly") || payload.has("status"))
                    when(++writes){
                        1->{first.await();throw JoblyFailure(403)}
                        2->throw UnknownHostException()
                        else->JSONObject().put("job",job.put("title",payload.field("title")))
                    }
                }
            }
        }
        show(false){DeskContent(session,t,Desk.OFFERS,{error("Unexpected navigation")},expired)}
        tap("Analyst")
        visible("One-click application · PDF CV only")
        ui.onNodeWithTag("jobly-cv-only").assertDoesNotExist()
        val title=ui.onAllNodes(hasSetTextAction())[0]
        title.performScrollTo().performTextReplacement("")
        visible("Save changes").assertIsNotEnabled()
        title.performScrollTo().performTextReplacement("Senior Analyst")
        tap("Save changes")
        loading("J-100-saving")
        ui.onNodeWithText("Save changes").assertIsNotEnabled()
        first.complete(Unit)
        capture("J-100-denied",warning+denied)
        title.assertTextContains("Senior Analyst")
        tap("Save changes")
        capture("J-100-offline",warning+offline)
        title.assertTextContains("Senior Analyst")
        assertEquals(2,writes)
        tap("Save changes")
        visible("Saved.")
        capture("J-100-resumed","Senior Analyst")
        assertEquals(3,writes)
    }
    @Test fun j101RestoreDraftWithoutConsentAndNeverAutoResubmit(){
        var writes=0
        var opened by mutableStateOf<Desk?>(null)
        val gate=CompletableDeferred<Unit>()
        val session=session{path,method,body->
            if(method=="GET")return@session when(path){
                Desk.OFFERS.api->JSONObject("""{"jobs":[{"id":"draft307","title":"Quality analyst","status":"draft"}]}""")
                Desk.INBOX.api->JSONObject("""{"applications":[]}""")
                else->error("Unexpected read")
            }
            assertEquals("POST",method)
            assertEquals("/recruiter/jobs",path)
            val draft=checkNotNull(body)
            assertEquals("draft",draft.field("status"))
            assertEquals("Quality analyst",draft.field("title"))
            assertEquals("Review records",draft.field("description"))
            assertEquals("Douala",draft.field("location"))
            assertFalse(draft.has("joblyCvOnly"))
            when(++writes){
                1->{gate.await();throw UnknownHostException()}
                2->throw JoblyFailure(403)
                else->JSONObject().put("job",JSONObject(draft.toString()).put("id","draft307"))
            }
        }
        session.recruiterDraft=Triple("Quality analyst","Review records","Douala")
        show(false){key(opened){DeskContent(session,t,opened?:Desk.NEW,{opened=it},expired)}}
        capture("J-101-draft","Restore text")
        visible("Save draft").assertIsNotEnabled()
        tap("Restore text")
        ui.onNodeWithTag("jobly-cv-only").assertIsOff()
        assertEquals(0,writes)
        tap("Save draft")
        loading("J-101-saving")
        gate.complete(Unit)
        capture("J-101-offline",warning+offline)
        assertNull(opened)
        tap("Save draft")
        capture("J-101-denied",warning+denied)
        assertNull(opened)
        assertEquals(2,writes)
        ui.onNodeWithTag("jobly-cv-only").assertIsOff()
        tap("Save draft")
        capture("J-101-resumed","Quality analyst")
        ui.runOnIdle{
            assertEquals(Desk.OFFERS,opened)
            assertNull(session.recruiterDraft)
            assertEquals(3,writes)
        }
    }
    @Test fun j110ProfileRetryDoesNotRevealPreviousOrHiddenFields(){
        val gate=CompletableDeferred<Unit>()
        var reads=0
        val session=session{path,method,_->
            assertEquals("GET",method)
            val id=path.substringAfter("userId=")
            assertEquals("/recruiter/talents/profile?userId="+id,path)
            when(++reads){
                1->{gate.await();throw JoblyFailure(403)}
                2->throw UnknownHostException()
                else->JSONObject("""{"skills":[],"experiences":[]}""").put("profile",JSONObject()
                    .put("userId",id).put("publicDiscoverable",id!="hidden")
                    .put("headline",if(id=="hidden")"Hidden record" else "Public analyst"))
            }
        }
        val row=mutableStateOf(JSONObject().put("userId","p1"))
        fun select(id:String){ui.runOnIdle{row.value=JSONObject().put("userId",id)}}
        show{ProfileDetails(session,t,row.value,expired)}
        loading("J-110-loading")
        gate.complete(Unit)
        capture("J-110-denied",denied)
        select("p2")
        capture("J-110-offline",offline)
        select("p3")
        capture("J-110-empty-skills","Public analyst")
        select("hidden")
        capture("J-110-hidden",offline)
        ui.onNodeWithText("Hidden record").assertDoesNotExist()
        ui.onNodeWithText("Public analyst").assertDoesNotExist()
        select("p3")
        capture("J-110-resumed","Public analyst")
        assertEquals(5,reads)
    }
    @Test fun j072UncertainSubmissionOnlyReadsBackOnRetry(){
        val gate=CompletableDeferred<Unit>()
        var reads=0
        var applications=0
        val session=session("talent"){path,method,body->
            if(method=="GET"){
                assertEquals("/jobs/job1?source=recruiter",path)
                when(++reads){
                    1->{gate.await();throw UnknownHostException()}
                    2->throw JoblyFailure(403)
                    else->JSONObject("""{"source":"recruiter","job":{"id":"job1","companyName":"Sample 307","description":"Quality review"}}""")
                }
            }else{
                assertEquals("POST",method)
                assertEquals("/jobs/job1",path)
                val payload=checkNotNull(body)
                when(payload.field("action")){
                    "prepare"->when{
                        applications>0->JSONObject("""{"state":"EXISTING"}""")
                        reads==3->JSONObject("""{"state":"STALE"}""")
                        else->JSONObject("""{"state":"READY","file":"Test.pdf","revision":"rev307","version":"2026-12-24"}""")
                    }
                    "render"->JSONObject().put("state","RECORDED")
                    "apply"->{
                        assertTrue(payload.getBoolean("consent"))
                        assertEquals("rev307",payload.field("revision"))
                        applications++
                        throw UnknownHostException()
                    }
                    else->error("Unexpected action")
                }
            }
        }
        val row=JSONObject("""{"id":"job1","source":"recruiter"}""")
        show{DetailOffer(session,t,row,expired)}
        loading("J-072-loading")
        gate.complete(Unit)
        capture("J-072-offline",offline)
        tap("Check again")
        capture("J-072-denied",denied)
        tap("Check again")
        capture("J-072-stale","Refresh application")
        tap("Refresh application")
        visible("Apply in one click")
        assertEquals(0,applications)
        ui.onNodeWithTag("desk-apply").performClick()
        capture("J-072-uncertain","No confirmation. Check your applications before retrying.")
        ui.onNodeWithTag("desk-apply").assertIsNotEnabled()
        tap("Check again")
        capture("J-072-existing","An application exists. Check your applications.")
        ui.onNodeWithTag("desk-apply").assertDoesNotExist()
        assertEquals(1,applications)
        assertEquals(5,reads)
    }
    @Test fun j080ClearRejectedLinkAndRecoverWithoutLaunchingBrowser(){
        var selected:JSONObject?=null
        show{OfferLink(t){selected=it}}
        val input=ui.onNode(hasSetTextAction())
        input.assertIsDisplayed()
        ui.onNodeWithText("View job").assertDoesNotExist()
        saveFrame016("J-080-empty")
        input.performTextReplacement("https://outside.invalid/jobs/job1?source=recruiter")
        tap("View job")
        capture("J-080-invalid","Check the link and its source.")
        assertNull(selected)
        input.performTextReplacement("")
        ui.onNodeWithText("View job").assertDoesNotExist()
        ui.onNodeWithText("Check the link and its source.").assertDoesNotExist()
        input.performTextReplacement(BuildConfig.JOBLY_BASE_URL.trimEnd('/')+"/jobs/job1?source=recruiter")
        tap("View job")
        ui.runOnIdle{
            assertEquals("job1",selected?.field("id"))
            assertEquals("recruiter",selected?.field("source"))
        }
        capture("J-080-corrected","View job")
    }
}
