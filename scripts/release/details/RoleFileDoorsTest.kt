package com.jobly.android

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

/** Isolated responses only. No dispatch to JoblyApi, device accounts or external intents. */
private class RoleDoorTransport(private val role:String):JoblyTransport {
    val actions=mutableListOf<String>()
    fun login():JoblySession=runBlocking {
        JoblySession(this@RoleDoorTransport).also{it.login("fixture","local")}
    }
    override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
        if(path=="/auth/username/login")return JSONObject().put("access_token","fixture-token")
        check(bearer=="fixture-token")
        if(path=="/me")return JSONObject().put("user",JSONObject().put("authUserId","door-owner").put("role",role))
        return when("$method $path"){
            "GET /admin/accounts/ac1","GET /admin/accounts/ac2"->{
                check(role=="admin")
                // The second request intentionally receives the previous account.
                JSONObject("""{"context":{"principal":"ADMIN_MASTER","selectedAccountId":"ac1","writeAsPartner":false},
                    "account":{"id":"ac1","organizationName":"Atlas QA","city":"Douala","status":"ACTIVE","accountType":"PARTNER"}}""")
            }
            "DELETE /admin/workspaces"->{
                check(role=="admin" && body?.field("code")=="DESK_QA")
                actions.add("disable")
                JSONObject("""{"workspace":{"code":"DESK_QA","enabled":false}}""")
            }
            "GET /jobs/job1?source=recruiter"->{
                check(role=="talent")
                JSONObject("""{"source":"recruiter","job":{"id":"job1","companyName":"Atlas QA","location":"Douala","description":"Quality review"}}""")
            }
            "POST /jobs/job1"->{
                val request=checkNotNull(body)
                check(role=="talent" && request.field("owner")=="door-owner" && request.field("source")=="recruiter")
                val action=request.field("action")
                actions.add(action)
                when(action){
                    "prepare"->JSONObject("""{"state":"READY","file":"Sample.pdf","version":"2026-12-24","revision":"rev1"}""")
                    "render"->{
                        check(request.opt("rendered")==true && request.field("revision")=="rev1")
                        JSONObject().put("state","RECORDED")
                    }
                    "apply"->{
                        check(request.opt("consent")==true && request.field("revision")=="rev1" && request.field("version")=="2026-12-24")
                        JSONObject("""{"state":"RECEIVED","reference":"receipt1","submittedAt":"2026-12-25"}""")
                    }
                    else->error("Unexpected offer action")
                }
            }
            "PATCH /recruiter/jobs/job1"->{
                val data=checkNotNull(body)
                check(role=="recruiter" && data.field("title")=="Senior Analyst" && data.field("description")=="Quality review")
                check(!data.has("joblyCvOnly") && !data.has("status"))
                actions.add("edit")
                JSONObject().put("job",JSONObject(data.toString()).put("id","job1"))
            }
            "GET /recruiter/talents/profile?userId=p1","GET /recruiter/talents/profile?userId=p2"->{
                check(role=="recruiter")
                val visible=path.endsWith("=p1")
                val profile=JSONObject().put("userId",path.substringAfter("=")).put("publicDiscoverable",visible)
                    .put("headline",if(visible)"Public analyst" else "Hidden analyst")
                JSONObject("""{"skills":[{"name":"Kotlin"}],"experiences":[{"title":"Engineer","company":"Atlas QA","startDate":"2024-05-01"}]}""")
                    .put("profile",profile)
            }
            else->error("Unexpected request in isolated role test")
        }
    }
}

class RoleFileDoorsTest {
    @get:Rule val ui=createComposeRule()
    private val t=DeskLanguage(true)
    private val expired:()->Unit={error("Unexpected expiry")}
    private val write:(suspend ()->Unit)->Unit={operation->runBlocking{operation()}}
    private fun show(content:@Composable ()->Unit){
        ui.setContent{AlphaDesignTheme("light",motion=false){
            Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())){content()}
        }}
    }
    private fun visible(value:String){
        ui.waitUntil(10000){ui.onAllNodesWithText(value).fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithText(value).performScrollTo().assertIsDisplayed()
    }

    @Test fun j003ManagedAccountRejectsMismatchedSelection(){
        val session=RoleDoorTransport("admin").login()
        val row=mutableStateOf(JSONObject().put("id","ac1"))
        show{ManagedAccount(t,session,row.value,expired)}
        visible("Atlas QA")
        visible("Partner")
        visible("Active")
        ui.onNodeWithText("ACTIVE").assertDoesNotExist()
        visible("Douala")
        ui.runOnIdle{row.value=JSONObject().put("id","ac2")}
        visible("No response available. Check your connection.")
        ui.onNodeWithText("Atlas QA").assertDoesNotExist()
    }

    @Test fun j018WorkspaceRequiresConfirmation(){
        val transport=RoleDoorTransport("admin")
        val session=transport.login()
        val row=JSONObject("""{"label":"Workspace QA","code":"DESK_QA","enabled":true,"updatedAt":"2026-12-25"}""")
        show{DeskDetail(session,t,Desk.SPACES,row,false,write,expired,{error("Unexpected navigation")})}
        visible("Workspace QA")
        visible("DESK_QA")
        ui.onNodeWithText("Disable").performClick()
        ui.onNodeWithText("Cancel").performClick()
        ui.runOnIdle{assertTrue(transport.actions.isEmpty())}
        ui.onNodeWithText("Disable").performClick()
        ui.onNodeWithText("Confirm").performClick()
        ui.runOnIdle{assertEquals(listOf("disable"),transport.actions)}
    }

    @Test fun j072OfferNeedsConsentBeforeReceipt(){
        val transport=RoleDoorTransport("talent")
        val session=transport.login()
        val row=JSONObject("""{"id":"job1","source":"recruiter"}""")
        show{DetailOffer(session,t,row,expired)}
        visible("Atlas QA")
        visible("This PDF will be sent to the recruiter for this job.")
        ui.runOnIdle{assertEquals(listOf("prepare","render"),transport.actions)}
        ui.onNodeWithTag("desk-apply").assertIsEnabled().performScrollTo().performClick()
        visible("Application received · receipt1 · 25 December 2026")
        ui.onNodeWithTag("desk-apply").assertDoesNotExist()
        ui.runOnIdle{assertEquals(listOf("prepare","render","apply"),transport.actions)}
    }

    @Test fun j080OfferLinkRejectsForeignOriginAndSelectsLocalJob(){
        var selected:JSONObject?=null
        show{OfferLink(t){selected=it}}
        val input=ui.onNode(hasSetTextAction())
        input.performTextReplacement("https://outside.invalid/jobs/job1?source=recruiter")
        ui.onNodeWithText("View job").performScrollTo().assertIsDisplayed().performClick()
        val invalid=ui.onNodeWithText("Check the link and its source.")
        ui.waitUntil(10000){ui.onAllNodesWithText("Check the link and its source.").fetchSemanticsNodes().isNotEmpty()}
        invalid.performScrollTo()
        ui.waitUntil(10000){invalid.isDisplayed()}
        invalid.assertIsDisplayed()
        ui.runOnIdle{assertNull(selected)}
        input.performTextReplacement(BuildConfig.JOBLY_BASE_URL.trimEnd('/')+"/jobs/job1?source=recruiter")
        ui.onNodeWithText("View job").performScrollTo().assertIsDisplayed().performClick()
        ui.runOnIdle{
            assertEquals("job1",selected?.field("id"))
            assertEquals("recruiter",selected?.field("source"))
        }
    }

    @Test fun j100EditJobPreservesApplicationChannel(){
        val transport=RoleDoorTransport("recruiter")
        val session=transport.login()
        val row=JSONObject("""{"id":"job1","title":"Analyst","location":"Douala","description":"Quality review","status":"published",
            "applicationReady":true,"applicationProfile":{"channel":"JOBLY","adapterKey":"JOBLY_ATS_CV_ONLY"}}""")
        show{JobForm(session,t,row,false,write)}
        visible("One-click application · PDF CV only")
        ui.onNodeWithTag("jobly-cv-only").assertDoesNotExist()
        ui.onAllNodes(hasSetTextAction())[0].performScrollTo().performTextReplacement("Senior Analyst")
        ui.onNodeWithText("Save changes").performScrollTo().performClick()
        ui.runOnIdle{assertEquals(listOf("edit"),transport.actions)}
    }

    @Test fun j110RecruiterProfileHidesNonDiscoverableTalent(){
        val session=RoleDoorTransport("recruiter").login()
        val row=mutableStateOf(JSONObject().put("userId","p1"))
        show{ProfileDetails(session,t,row.value,expired)}
        visible("Public analyst")
        visible("Kotlin")
        visible("Engineer · Atlas QA")
        ui.runOnIdle{row.value=JSONObject().put("userId","p2")}
        visible("No response available. Check your connection.")
        ui.onNodeWithText("Public analyst").assertDoesNotExist()
        ui.onNodeWithText("Hidden analyst").assertDoesNotExist()
    }
}
