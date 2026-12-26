package com.jobly.android

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.UriHandler
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.util.concurrent.CopyOnWriteArrayList

/** Actual Desk UI and session. No external services, credit balance, or browser. */
class DeskTalentDeepTest {
    @get:Rule val ui=createComposeRule()
    private data class Call(val path:String,val method:String,val body:JSONObject)
    private val calls=CopyOnWriteArrayList<Call>()
    private val links=CopyOnWriteArrayList<String>()
    private val routes=CopyOnWriteArrayList<Desk>()
    private val screen=mutableStateOf(0)
    private fun show(page:Desk,reply:(Call)->String):JoblySession{
        val session=JoblySession(object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                if(path=="/auth/username/login")return JSONObject().put("access_token","fixture")
                assertEquals("fixture",bearer)
                if(path=="/me")return JSONObject("""{"user":{"role":"talent","authUserId":"talentdeep"}}""")
                val call=Call(path,method,body?:JSONObject())
                calls.add(call)
                return JSONObject(reply(call))
            }
        })
        runBlocking{session.login("fixture","local")}
        val handler=object:UriHandler{
            override fun openUri(uri:String){links.add(uri)}
        }
        ui.setContent{
            AlphaDesignTheme("light",motion=false){
                CompositionLocalProvider(LocalUriHandler provides handler){
                    key(screen.value){
                        DeskContent(session,DeskLanguage(true),page,{routes.add(it)},{error("Unexpected session expiry")})
                    }
                }
            }
        }
        ui.waitUntil(8000){ui.onAllNodesWithTag("ready"+page.route).fetchSemanticsNodes().isNotEmpty()}
        return session
    }
    private fun tap(label:String){ui.onNodeWithText(label).performScrollTo().performClick()}
    private fun replace(i:Int,s:String){ui.onAllNodes(hasSetTextAction())[i].performScrollTo().performTextReplacement(s)}
    private fun decide(value:String){ui.onNodeWithText(value).performClick();ui.waitForIdle()}
    private fun ask(){tap("Ask J’IA");decide("Confirm")}

    @Test fun j022NextTurnUsesReviewedExchangeAndExcludesCreditMetadata(){
        show(Desk.INTERVIEW){call->
            assertEquals("/ai/INTERVIEW",call.path)
            assertEquals("POST",call.method)
            if(calls.size==1)"""{"ok":true,"operation":"INTERVIEW","output":"Describe the audit","remaining":9}"""
            else """{"ok":true,"operation":"INTERVIEW","output":"Good example","remaining":8}"""
        }
        replace(0,"Quality manager")
        replace(1,"I led a team")
        tap("Hard")
        tap("Ask J’IA")
        decide("Cancel")
        assertTrue(calls.isEmpty())
        ask()
        assertEquals("HARD",calls.single().body.getString("difficulty"))
        assertFalse(calls.single().body.has("jobDescription"))
        ui.onNodeWithText("Remaining credits · 9",substring=true).assertExists()
        tap("Prepare next turn")
        ui.onNodeWithText("Context for the next turn").assertExists()
        ui.runOnIdle{screen.value++}
        ui.waitForIdle()
        ui.onNodeWithText("Context for the next turn").assertExists()
        ui.onNodeWithText("Hard").assertIsSelected()
        replace(1,"We audited 12 sites")
        assertEquals(1,calls.size)
        ask()
        assertEquals(2,calls.size)
        val second=calls.last().body
        assertEquals("HARD",second.getString("difficulty"))
        assertEquals("Quality manager",second.getString("role"))
        assertEquals("We audited 12 sites",second.getString("answer"))
        val context=second.getString("jobDescription")
        assertTrue(context.contains("I led a team"))
        assertTrue(context.contains("Describe the audit"))
        assertFalse(context.contains("Remaining credits"))
        ui.onNodeWithText("Good example",substring=true).assertExists()
        ui.onNodeWithText("Remaining credits · 8",substring=true).assertExists()
    }

    @Test fun j023PlanReopensWithoutAnotherRequestAndResetRemovesIt(){
        val session=show(Desk.LEARN){call->
            assertEquals("/ai/LEARNING",call.path)
            assertEquals("POST",call.method)
            """{"ok":true,"operation":"LEARNING","output":{"weeks":["Study ledgers","Review invoices"]},"remaining":12}"""
        }
        replace(0,"Accounting")
        replace(1,"4 hours")
        ask()
        ui.onNodeWithText("Study ledgers",substring=true).assertExists()
        assertEquals("Accounting",calls.single().body.getString("goal"))
        assertEquals("4 hours",calls.single().body.getString("timePerWeek"))
        ui.runOnIdle{screen.value++}
        ui.waitForIdle()
        ui.onNodeWithText("Review invoices",substring=true).assertExists()
        ui.onNodeWithText("Remaining credits · 12",substring=true).assertExists()
        ui.onNodeWithText("Accounting").assertExists()
        tap("Start over")
        ui.onNodeWithText("Review invoices",substring=true).assertDoesNotExist()
        ui.onNodeWithText("Ask J’IA").assertIsNotEnabled()
        ui.runOnIdle{
            assertEquals(1,calls.size)
            session.close()
            assertTrue(session.coachNotes.isEmpty())
        }
    }

    private val deals="""{"items":[
        {"id":"a","title":"Bus pass","category":"Transit","city":"Douala","country":"CM","description":"Monthly ticket","sourceUrl":"https://offers.example.org/bus"},
        {"id":"b","title":"Expired voucher","category":"Food","city":"Douala","sourceUrl":"https://offers.example.org/old","expiresAt":"2001-01-01T00:00:00Z"},
        {"id":"c","title":"Rail pass","category":"Transit","city":"Buea","sourceUrl":"https://offers.example.org/rail"}]}"""
    private fun showDeals(){
        show(Desk.DEALS){call->
            assertEquals("GET",call.method)
            assertEquals("/bon-plans",call.path)
            deals
        }
    }

    @Test fun j042SearchAndCategoryIntersectBeforeOpeningOnlyTheSelectedSource(){
        showDeals()
        tap("Transit")
        replace(0,"douala")
        ui.onNodeWithText("Expired voucher").assertDoesNotExist()
        ui.onNodeWithText("Rail pass").assertDoesNotExist()
        tap("Bus pass")
        ui.onNodeWithText("Monthly ticket").assertExists()
        ui.onNodeWithText("Douala, CM").assertExists()
        assertTrue(links.isEmpty())
        tap("View on offers.example.org")
        ui.runOnIdle{
            assertEquals(listOf("https://offers.example.org/bus"),links.toList())
            assertEquals(1,calls.size)
        }
    }

    @Test fun j042ExpiredDealIsReadableButCannotOpenTheOldSource(){
        showDeals()
        tap("Food")
        tap("Expired voucher")
        ui.onNodeWithText("This deal has expired.").assertExists()
        ui.onNodeWithText("View on offers.example.org").assertDoesNotExist()
        assertTrue(links.isEmpty())
        assertEquals(1,calls.size)
    }

    @Test fun j046MissionTransitionNeedsConfirmationThenReloadsOwnedSummary(){
        var status="PROPOSED"
        show(Desk.BRAIN){call->
            when(call.path){
                "/career-brain"->{
                    assertEquals("GET",call.method)
                    """{"context":{"goals":[{"title":"Learn auditing"}],"missions":[{"title":"Ledger","status":"$status"}],"reviews":[{"label":"Monthly review"}]}}"""
                }
                "/career-journey/missions"->if(call.method=="GET"){
                    """{"ok":true,"missions":[{"id":"m46","title":"Ledger","objective":"Review the entries","status":"$status","progressPercent":0}]}"""
                }else{
                    assertEquals("POST",call.method)
                    assertEquals("m46",call.body.getString("missionId"))
                    assertEquals("UPDATE",call.body.getString("action"))
                    assertEquals("ACCEPT",call.body.getString("missionAction"))
                    assertEquals("PROPOSED",call.body.getString("expectedStatus"))
                    status="ACCEPTED"
                    """{"ok":true,"mission":{"id":"m46","status":"ACCEPTED"}}"""
                }
                else->error(call.path)
            }
        }
        ui.onNodeWithText("Learn auditing").assertExists()
        ui.onNodeWithText("Ledger · Proposed").assertExists()
        ui.onNodeWithText("Ledger · PROPOSED").assertDoesNotExist()
        tap("Manage my missions")
        ui.onNodeWithText("Review the entries").assertExists()
        ui.onNodeWithText("Proposed · 0 %").assertExists()
        tap("Accept")
        decide("Cancel")
        assertEquals(listOf("GET","GET"),calls.map{it.method})
        tap("Accept")
        decide("Confirm")
        ui.waitUntil(8000){ui.onAllNodesWithText("Ledger · Accepted").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithText("Ledger · ACCEPTED").assertDoesNotExist()
        assertEquals(listOf("GET","GET","POST","GET"),calls.map{it.method})
        assertEquals("/career-brain",calls.last().path)
        tap("Career journey")
        ui.runOnIdle{assertEquals(listOf(Desk.JOURNEY),routes.toList())}
    }
}
