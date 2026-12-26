package com.jobly.android

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.util.concurrent.CopyOnWriteArrayList

class DeskAdminDeepTest {
    @get:Rule val ui=createComposeRule()
    private val calls=CopyOnWriteArrayList<String>()

    private fun login(role:String="admin",bootstrap:Boolean=false,reply:(String)->String):JoblySession {
        val user=JoblySession(object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                if(path=="/auth/username/login")return JSONObject().put("access_token","local-session")
                assertEquals("local-session",bearer)
                if(path=="/me")return JSONObject()
                    .put("user",JSONObject().put("role",role).put("authUserId","owner1"))
                    .put("capabilities",JSONObject().put("canBootstrap",bootstrap))
                calls.add(method+" "+path)
                if(method=="POST")assertEquals(0,requireNotNull(body).length())
                return JSONObject(reply(path))
            }
        })
        runBlocking{user.login("fixture","local")}
        return user
    }

    private fun show(user:JoblySession,page:Desk){
        ui.setContent{
            AlphaDesignTheme("light",motion=false){
                DeskContent(user,DeskLanguage(true),page,{error("Unexpected route")},{error("Expired session")})
            }
        }
        ui.waitUntil(8000){ui.onAllNodesWithTag("ready"+page.route).fetchSemanticsNodes().isNotEmpty()}
    }
    private fun tap(label:String){ui.onNodeWithText(label).performScrollTo().performClick()}
    private fun confirm(){
        ui.onNodeWithText("Confirm").performClick()
        ui.waitForIdle()
    }

    @Test fun j002NoCapabilityOrRoleCannotReachPrivilegedEndpoints(){
        val user=login("talent"){error("Unexpected call")}
        show(user,Desk.SETUP)
        ui.onNodeWithText("Restricted access").assertExists()
        ui.onNodeWithText("Activate admin account").assertDoesNotExist()
        runBlocking{
            for(tab in listOf(Desk.FINANCE,Desk.TRANSVERSAL,Desk.INDEX,Desk.AMOB)){
                assertTrue(runCatching{user.readDesk(tab)}.exceptionOrNull() is IllegalArgumentException)
            }
        }
        assertTrue(calls.isEmpty())
    }

    @Test fun j002BootstrapRequiresConsentAndNeverGrantsLocalAdmin(){
        val user=login("talent",true){"""{"ok":true,"mode":"ADMIN"}"""}
        show(user,Desk.SETUP)
        tap("Activate admin account")
        ui.onNodeWithText("Cancel").performClick()
        assertTrue(calls.isEmpty())
        tap("Activate admin account")
        confirm()
        ui.onNodeWithText("Activated. Sign back in.").assertExists()
        ui.onNodeWithText("Activate admin account").assertIsNotEnabled()
        assertEquals("POST /admin/bootstrap",calls.single())
        assertEquals("talent",user.role)
        assertFalse(Desk.FINANCE in Desk.allowed(user.role))
    }

    @Test fun j002WrongServerModeCannotConfirmActivation(){
        val user=login("talent",true){"""{"ok":true,"mode":"TALENT"}"""}
        show(user,Desk.SETUP)
        tap("Activate admin account")
        confirm()
        ui.onNodeWithText("Unconfirmed.",substring=true).assertExists()
        ui.onNodeWithText("Activated. Sign back in.").assertDoesNotExist()
        ui.onNodeWithText("Activate admin account").assertIsEnabled()
        assertEquals("talent",user.role)
    }

    @Test fun j008ZeroIsDistinctFromUnavailableAndRowsAreNotTotals(){
        val user=login{"""{"snapshotAt":"2026-12-25T07:00:00Z","sources":{
            "payments":{"available":true,"total":15,"items":[{"amount":85000,"currency":"XAF"}]},
            "manualProofs":{"available":false,"total":null},
            "subscriptions":{"available":true,"total":0},
            "commissions":{"available":true,"total":7},
            "mobilityTransactions":{"available":true,"total":11},
            "smsReceipts":{"available":true,"total":4}}}"""}
        show(user,Desk.FINANCE)
        for(value in listOf("15","Unavailable","0","7","11","4"))ui.onNodeWithText(value).assertExists()
        ui.onNodeWithText("85000",substring=true).assertDoesNotExist()
        assertEquals("GET /admin/finance/overview",calls.single())
    }

    @Test fun j010RefreshRemovesStaleInsights(){
        val user=login{
            if(calls.size==1)"""{"generatedAt":"2026-12-24","layers":[{"layer":"Recruitment","summary":"Fixture insight","confidence":0.82}]}"""
            else """{"generatedAt":"2026-12-25","layers":[]}"""
        }
        show(user,Desk.TRANSVERSAL)
        ui.onNodeWithText("Fixture insight").assertExists()
        ui.onNodeWithText("Confidence · 0.82").assertExists()
        tap("Refresh")
        ui.waitUntil(8000){ui.onAllNodesWithText("No insights are available yet.").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithText("Fixture insight").assertDoesNotExist()
        ui.onNodeWithText("24 December 2026").assertDoesNotExist()
        ui.onNodeWithText("25 December 2026").assertExists()
        assertEquals(List(2){"GET /admin/jia/intelligence"},calls.toList())
    }

    @Test fun j011OneConsentPerBatchAndStopAtLastOffset(){
        val path="/jobs/ingest/sources?mode=reprocess-all&limit=10&offset="
        val user=login{
            when(it){
                path+"0"->"""{"ok":true,"mode":"reprocess-all","offset":0,"processed":10,"updated":8,"skipped":1,"deactivated":1,"nextOffset":10,"hasMore":true}"""
                path+"10"->"""{"ok":true,"mode":"reprocess-all","offset":10,"processed":3,"updated":2,"skipped":1,"deactivated":0,"nextOffset":13,"hasMore":false}"""
                else->error(it)
            }
        }
        show(user,Desk.INDEX)
        val label="Reindex up to 10 jobs from "
        tap(label+"0")
        ui.onNodeWithText("Cancel").performClick()
        assertTrue(calls.isEmpty())
        tap(label+"0")
        confirm()
        assertEquals("POST "+path+"0",calls.single())
        ui.onNodeWithText("10 · 8 · 1 · 1",substring=true).assertExists()
        tap(label+"10")
        confirm()
        ui.onNodeWithText("3 · 2 · 1 · 0",substring=true).assertExists()
        ui.onNodeWithText(label+"13").assertIsNotEnabled()
        assertEquals(listOf("POST "+path+"0","POST "+path+"10"),calls.toList())
    }

    @Test fun j011NonAdvancingCursorDoesNotMoveOrLoop(){
        val user=login{"""{"ok":true,"mode":"reprocess-all","offset":0,"nextOffset":0,"hasMore":true}"""}
        show(user,Desk.INDEX)
        tap("Reindex up to 10 jobs from 0")
        confirm()
        ui.onNodeWithText("Unconfirmed.",substring=true).assertExists()
        ui.onNodeWithText("Reindex up to 10 jobs from 0").assertIsEnabled()
        assertEquals(1,calls.size)
    }

    @Test fun j012BudgetAmountCurrencyAndCommitmentStayWithSelectedProgram(){
        val user=login{"""{"programs":[
            {"name":"Local program","id":"p1","code":"CM1","budgetTotal":950000,"currency":"XAF","commitmentReference":"CM-2026"},
            {"name":"Exchange program","id":"p2","code":"EX2","budgetTotal":"315.90","currency":"EUR","commitmentReference":"EX-2026"}]}"""}
        show(user,Desk.AMOB)
        tap("Local program")
        ui.onNodeWithText("950000 XAF").assertExists()
        ui.onNodeWithText("CM-2026").assertExists()
        ui.onNodeWithText("315.90 EUR").assertDoesNotExist()
        tap("Back to list")
        tap("Exchange program")
        ui.onNodeWithText("315.90 EUR").assertExists()
        ui.onNodeWithText("EX-2026").assertExists()
        ui.onNodeWithText("CM-2026").assertDoesNotExist()
        ui.onNodeWithText("950000 XAF").assertDoesNotExist()
        assertEquals("GET /mobility/admin/programs",calls.single())
    }
}
