package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.net.UnknownHostException

/** No device credentials or network. Only synthetic replies can reach these components. */
class JoblyAdminStatesTest {
    @get:Rule val ui=createComposeRule()
    private val t=DeskLanguage(true)
    private val denied=t.error(JoblyFailure(403))
    private val offline=t.error(UnknownHostException())
    private val expired:()->Unit={error("Unexpected expiry")}
    private val blocked:(Desk)->Unit={error("Unexpected navigation")}
    private fun session(role:String="admin",answer:(String,String,JSONObject?)->JSONObject):JoblySession {
        val transport=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
                if(path=="/auth/username/login")return JSONObject().put("access_token","sample")
                assertEquals("sample",bearer)
                if(path=="/me")return JSONObject().put("user",JSONObject().put("role",role).put("authUserId","sample-user"))
                return answer(path,method,body)
            }
        }
        return runBlocking { JoblySession(transport).also{it.login("sample","local")} }
    }
    private fun show(scroll:Boolean=true,content:@Composable ()->Unit){
        ui.setContent{
            AlphaDesignTheme("light",motion=false){
                Surface(Modifier.fillMaxSize()){
                    if(scroll)Column(Modifier.safeDrawingPadding().verticalScroll(rememberScrollState())){content()}
                    else content()
                }
            }
        }
    }
    private fun visible(label:String):SemanticsNodeInteraction {
        ui.waitUntil(10000){ui.onAllNodesWithText(label).fetchSemanticsNodes().isNotEmpty()}
        return ui.onNodeWithText(label).assertIsDisplayed()
    }
    private fun tap(label:String){visible(label).performClick()}
    private fun capture(name:String,label:String){
        visible(label)
        ui.waitForIdle()
        saveFrame016(name)
    }
    @Test fun j003DeniedOfflineAndReselected(){
        var reads=0
        val session=session{path,method,_->
            assertEquals("GET",method)
            assertEquals("/admin/accounts/ac"+(++reads),path)
            when(reads){
                1->throw JoblyFailure(403)
                2->throw UnknownHostException()
                else->JSONObject("""{"context":{"principal":"ADMIN_MASTER","selectedAccountId":"ac3","writeAsPartner":false},"account":{"id":"ac3","organizationName":"Sample 307","accountType":"PARTNER","status":"ACTIVE"}}""")
            }
        }
        val row=mutableStateOf(JSONObject().put("id","ac1"))
        show{ManagedAccount(t,session,row.value,expired)}
        capture("J-003-denied",denied)
        ui.runOnIdle{row.value=JSONObject().put("id","ac2")}
        capture("J-003-offline",offline)
        ui.runOnIdle{row.value=JSONObject().put("id","ac3")}
        capture("J-003-reselected","Sample 307")
        ui.onNodeWithText(offline).assertDoesNotExist()
        assertEquals(3,reads)
    }
    @Test fun j004EmptyAfterReadRetry(){
        var calls=0
        val session=session{path,method,_->
            assertEquals("GET",method)
            assertEquals("/admin/accounts?nativePage=1",path)
            when(++calls){
                1->throw JoblyFailure(403)
                2->throw UnknownHostException()
                else->JSONObject("""{"accounts":[]}""")
            }
        }
        show(false){DeskContent(session,t,Desk.ACCOUNTS,blocked,expired)}
        capture("J-004-denied","Restricted access")
        tap("Retry")
        capture("J-004-offline","Can’t connect")
        tap("Retry")
        capture("J-004-empty","No results.")
        assertEquals(3,calls)
    }
    @Test fun j011RetryOnlyOnExplicitConfirmation(){
        var calls=0
        val session=session{path,method,_->
            assertEquals("POST",method)
            assertEquals("/jobs/ingest/sources?mode=reprocess-all&limit=10&offset=0",path)
            when(++calls){
                1->throw JoblyFailure(403)
                2->throw UnknownHostException()
                else->JSONObject("""{"ok":true,"mode":"reprocess-all","offset":0,"nextOffset":4,"hasMore":false,"processed":4,"updated":2,"skipped":2,"deactivated":0}""")
            }
        }
        val action="Reindex up to 10 jobs from 0"
        show{DirectTools(Desk.INDEX,JSONObject(),t,session,blocked,expired)}
        tap(action);tap("Cancel")
        ui.runOnIdle{assertEquals(0,calls)}
        tap(action);tap("Confirm")
        capture("J-011-denied","Unconfirmed. Refresh before retrying. "+denied)
        tap(action);tap("Confirm")
        capture("J-011-offline","Unconfirmed. Refresh before retrying. "+offline)
        assertEquals(2,calls)
        tap(action);tap("Confirm")
        capture("J-011-complete","Reindex up to 10 jobs from 4")
        ui.onNodeWithText("Reindex up to 10 jobs from 4").assertIsNotEnabled()
        assertEquals(3,calls)
    }
    @Test fun j013EmptyMissingAndZeroAreDistinct(){
        var calls=0
        val session=session{path,method,_->
            assertEquals("GET",method)
            assertEquals("/admin/analytics",path)
            when(++calls){
                1->throw UnknownHostException()
                2->JSONObject("""{"current":{"roleCounts":[]}}""")
                else->JSONObject("""{"current":{"roleCounts":[{"role":"PARTNER","available":false,"count":80},{"role":"TALENT","available":true,"count":0}]}}""")
            }
        }
        show{AdminCounts(session,t)}
        tap("Load metrics")
        capture("J-013-offline","Metrics unavailable")
        tap("Refresh")
        capture("J-013-empty","No metrics returned.")
        tap("Refresh")
        visible("Partners · Unavailable")
        capture("J-013-resumed","Talents · 0")
        ui.onNodeWithText("Partners · 80").assertDoesNotExist()
        assertEquals(3,calls)
    }
    @Test fun j014InvalidDeniedOfflineAndExplicitResubmit(){
        var calls=0
        val session=session{path,method,body->
            assertEquals("POST",method)
            assertEquals("/admin/partners/create",path)
            assertEquals("DLA",body?.field("city"))
            assertEquals("qa307",body?.field("userId"))
            assertEquals("FINANCE",body?.field("type"))
            when(++calls){
                1->throw JoblyFailure(403)
                2->throw UnknownHostException()
                else->JSONObject("""{"code":"QA307","partner":{"code":"QA307","partnerUserId":"qa307","type":"FINANCE"}}""")
            }
        }
        show(false){DeskContent(session,t,Desk.CREATE_PARTNER,blocked,expired)}
        val action="Create partner"
        visible(action).assertIsNotEnabled()
        val fields=ui.onAllNodes(hasSetTextAction())
        fields[0].performTextReplacement("dla")
        fields[1].performTextReplacement("bad/id")
        visible(action).assertIsNotEnabled()
        fields[1].performTextReplacement("qa307")
        tap(action);tap("Cancel")
        ui.runOnIdle{assertEquals(0,calls)}
        tap(action);tap("Confirm")
        capture("J-014-denied","Unconfirmed. Check before retrying. "+denied)
        tap(action);tap("Confirm")
        capture("J-014-offline","Unconfirmed. Check before retrying. "+offline)
        assertEquals(2,calls)
        tap(action);tap("Confirm")
        capture("J-014-resumed","Saved.")
        assertEquals(3,calls)
    }
    @Test fun j018NoOptimisticDisableOnFailure(){
        var writes=0
        val session=session{path,method,body->
            assertEquals("/admin/workspaces",path)
            if(method=="GET"){
                JSONObject("""{"workspaces":[{"code":"QA307","label":"Sample workspace","enabled":${writes<4}}]}""")
            }else{
                assertEquals("DELETE",method)
                assertEquals("QA307",body?.field("code"))
                when(++writes){
                    1->throw JoblyFailure(403)
                    2->throw UnknownHostException()
                    3->JSONObject("""{"workspace":{"code":"QA307","enabled":true}}""")
                    else->JSONObject("""{"workspace":{"code":"QA307","enabled":false}}""")
                }
            }
        }
        show(false){DeskContent(session,t,Desk.SPACES,blocked,expired)}
        tap("Sample workspace")
        tap("Disable");tap("Cancel")
        ui.runOnIdle{assertEquals(0,writes)}
        tap("Disable");tap("Confirm")
        capture("J-018-denied","Unconfirmed. Check before retrying. "+denied)
        tap("Disable");tap("Confirm")
        capture("J-018-offline","Unconfirmed. Check before retrying. "+offline)
        tap("Disable");tap("Confirm")
        ui.runOnIdle{assertEquals(3,writes)}
        visible("Disable")
        ui.onNodeWithText("Saved.").assertDoesNotExist()
        tap("Disable");tap("Confirm")
        capture("J-018-resumed","Inactive")
        assertEquals(4,writes)
    }
    @Test fun j088PartnerTotalsAfterOffline(){
        var calls=0
        var opened:Desk?=null
        val session=session("partner"){path,method,_->
            assertEquals("GET",method)
            assertEquals(Desk.PAY.api+"&page=1",path)
            if(++calls==1)throw UnknownHostException()
            JSONObject("""{"route":"/partner/payment","history":[],"page":1,"hasNext":false,"hasPrevious":false,"totals":{"pending":0,"paid":320}}""")
        }
        show{RoleIndicators(session,t){opened=it}}
        tap("Show my metrics")
        capture("J-088-offline",offline)
        tap("Refresh my metrics")
        visible("Pending · 0")
        visible("Payable · —")
        capture("J-088-resumed","Paid · 320")
        tap("Payments")
        ui.runOnIdle{assertEquals(Desk.PAY,opened)}
    }
    @Test fun j106RecruiterEmptyAndRecovered(){
        var calls=0
        var opened:Desk?=null
        val session=session("recruiter"){path,method,_->
            assertEquals("GET",method)
            assertEquals(Desk.INBOX.api,path)
            when(++calls){
                1->throw JoblyFailure(403)
                2->throw UnknownHostException()
                3->JSONObject("""{"applications":[]}""")
                else->JSONObject("""{"applications":[{"status":"INTERVIEW"},{"status":"OFFER"},{"status":"PENDING"}]}""")
            }
        }
        show{RoleIndicators(session,t){opened=it}}
        tap("Show my metrics")
        capture("J-106-denied",denied)
        tap("Refresh my metrics")
        capture("J-106-offline",offline)
        tap("Refresh my metrics")
        capture("J-106-empty","Applications loaded · 0")
        tap("Refresh my metrics")
        visible("Interviews · 1")
        visible("Offers · 1")
        capture("J-106-resumed","Applications loaded · 3")
        tap("Applications")
        ui.runOnIdle{assertEquals(Desk.INBOX,opened)}
    }
}
