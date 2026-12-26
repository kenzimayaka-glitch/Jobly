package com.jobly.android

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class CommercialDeskActionsTest {
    @get:Rule val ui=createComposeRule()
    private val t=DeskLanguage(true)
    private data class Call(val path:String,val method:String,val body:JSONObject)
    private val calls=java.util.concurrent.CopyOnWriteArrayList<Call>()
    private val write:(suspend ()->Unit)->Unit={task->runBlocking{task()}}
    private fun logged(role:String="admin",reply:(Call)->String):JoblySession {
        val session=JoblySession(object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                if(path=="/auth/username/login")return JSONObject().put("access_token","fixture")
                assertEquals("fixture",bearer)
                if(path=="/me")return JSONObject().put("user",JSONObject().put("role",role).put("authUserId","u1"))
                val call=Call(path,method,body?:JSONObject())
                calls.add(call)
                return JSONObject(reply(call))
            }
        })
        runBlocking{session.login("fixture","local")}
        return session
    }
    private fun show(content:@Composable ()->Unit){
        ui.setContent{AlphaDesignTheme("light",motion=false){Column(Modifier.verticalScroll(rememberScrollState())){content()}}}
    }
    private fun page(session:JoblySession,desk:Desk){
        ui.setContent{AlphaDesignTheme("light",motion=false){DeskContent(session,t,desk,{error("Unexpected navigation")},{error("Expired")})}}
        ui.waitUntil(8000){ui.onAllNodesWithTag("ready"+desk.route).fetchSemanticsNodes().isNotEmpty()}
    }
    private fun tap(label:String){ui.onNodeWithText(label).performScrollTo().performClick()}
    private fun confirm(){ui.onNodeWithText("Confirm").performClick();ui.waitForIdle()}
    private fun replace(index:Int,text:String){
        ui.onAllNodes(hasSetTextAction())[index].performScrollTo().performTextReplacement(text)
    }
    private val active="""{"subscription":{"id":"s1","productType":"TALENT","status":"ACTIVE","plan":"START"},"options":[{"code":"PRO","currency":"XAF","monthly":800,"annual":7200},{"code":"PREMIUM","currency":"EUR","monthly":1}]}"""
    private val pending="""{"subscription":{"id":"s1","productType":"TALENT","status":"PENDING","requestedPlan":"PRO"},
        "payment":{"id":"pay1","provider":"SMS_ORANGE","currency":"XAF","amount":7200,"status":"PENDING"},
        "checkout":{"paymentReference":"pay1","provider":"SMS_ORANGE","currency":"XAF","amount":7200,"paymentCode":"QA-TEST","merchantAccount":"FIXTURE"}}"""

    @Test fun j001NoMerchantDoesNotInviteAnOrderOrDisablePromo(){
        val session=logged("talent"){JSONObject(active).put("paymentProviders",org.json.JSONArray()).toString()}
        show{TalentRenewal(session,t){error("Expired")}}
        tap("Renew or track my payment")
        ui.onNodeWithText("Mobile Money is currently unavailable",substring=true).assertExists()
        ui.onNodeWithText("Redeem code").assertExists()
        ui.onNodeWithText("Annual billing").assertDoesNotExist()
        ui.onNodeWithText("Prepare payment").assertDoesNotExist()
        assertEquals("GET",calls.single().method)
    }

    @Test fun j001AnnualQuoteNeedsConsentThenValidatesBothReceipts(){
        var verified=false
        val session=logged("talent"){call->
            when(call.path){
                "/subscription?productType=TALENT"->if(verified)active.replace("START","PRO") else JSONObject(active).put("paymentProviders",org.json.JSONArray().put("SMS_ORANGE")).toString()
                "/subscription"->pending
                "/payments/pay1/verify"->{verified=true;"""{"accepted":true,"matched":true,"payment":{"id":"pay1","subscriptionId":"s1","status":"SUCCESSFUL","amount":7200,"currency":"XAF","provider":"SMS_ORANGE","smsMerchantAccount":"FIXTURE"}}"""}
                else->error(call.path)
            }
        }
        show{TalentRenewal(session,t){error("Expired")}}
        tap("Renew or track my payment")
        ui.onNodeWithText("PREMIUM · 1 XAF").assertDoesNotExist()
        tap("Annual billing")
        tap("PRO · 7200 XAF")
        ui.onNodeWithText("MTN MoMo").assertDoesNotExist()
        tap("Orange Money")
        ui.onNodeWithText("Prepare payment").assertIsNotEnabled()
        replace(1,"600 000 000")
        tap("Prepare payment")
        ui.onNodeWithText("Cancel").performClick()
        assertEquals(1,calls.size)
        tap("Prepare payment")
        confirm()
        val order=calls[1]
        assertEquals("POST",order.method)
        assertEquals("ANNUAL",order.body.field("interval"))
        assertEquals("SMS_ORANGE",order.body.field("provider"))
        assertEquals("600000000",order.body.field("phone"))
        assertEquals(7200,order.body.getInt("quotedXaf"))
        assertTrue(order.body.field("requestId").isNotBlank())
        ui.onNodeWithText("Jobly reference · pay1").assertExists()
        replace(0,"QA123")
        tap("Check payment")
        ui.waitForIdle()
        assertTrue(verified)
        assertEquals("QA123",calls[2].body.field("transactionId"))
        assertEquals("/subscription?productType=TALENT",calls.last().path)
        ui.onNodeWithText("Payment confirmed. Refresh entitlements.").assertExists()
    }

    @Test fun j001MismatchedMerchantOrderCannotShowCodeOrVerify(){
        val bad=JSONObject(pending)
        bad.getJSONObject("checkout").put("paymentReference","other")
        val session=logged("talent"){bad.toString()}
        show{TalentRenewal(session,t){error("Expired")}}
        tap("Renew or track my payment")
        ui.onNodeWithText("Unverified order. Reload before paying.").assertExists()
        ui.onNodeWithText("FIXTURE",substring=true).assertDoesNotExist()
        ui.onNodeWithText("Prepare payment").assertDoesNotExist()
        ui.onNodeWithText("QA-TEST",substring=true).assertDoesNotExist()
        ui.onNodeWithText("Check payment").assertDoesNotExist()
        assertEquals("GET",calls.single().method)
    }

    @Test fun j001NoConfirmationOnPaymentForDifferentAccount(){
        var read=false
        val session=logged("talent"){
            if(it.method=="POST")"""{"payment":{"id":"other","status":"SUCCESSFUL"}}"""
            else if(read)active else {read=true;pending}
        }
        show{TalentRenewal(session,t){error("Expired")}}
        tap("Renew or track my payment")
        tap("Check payment")
        ui.onNodeWithText("Verification requested.",substring=true).assertExists()
        ui.onNodeWithText("Payment confirmed.",substring=true).assertDoesNotExist()
        assertEquals(listOf("GET","POST","GET"),calls.map{it.method})
    }

    @Test fun j001PromoNeedsExplicitConsentAndReload(){
        val session=logged("talent"){
            if(it.path=="/promo/redeem")"""{"activated":true,"productType":"TALENT"}""" else active
        }
        show{TalentRenewal(session,t){error("Expired")}}
        tap("Renew or track my payment")
        ui.onNodeWithText("Redeem code").assertIsNotEnabled()
        replace(0," TEST-2026 ")
        tap("Redeem code")
        assertEquals(1,calls.size)
        confirm()
        assertEquals("TEST-2026",calls[1].body.field("code"))
        assertEquals("TALENT",calls[1].body.field("productType"))
        assertEquals(listOf("GET","POST","GET"),calls.map{it.method})
        ui.onNodeWithText("Code accepted. Refresh entitlements.").assertExists()
    }

    @Test fun j003j004PaginationAndOwnedDetails(){
        val session=logged{
            when(it.path){
                "/admin/accounts?nativePage=1"->"""{"accounts":[{"id":"a1","organizationName":"First QA"}],"pagination":{"page":1,"hasPrevious":false,"hasNext":true}}"""
                "/admin/accounts?nativePage=2"->"""{"accounts":[{"id":"a2","organizationName":"Second QA"}],"pagination":{"page":2,"hasPrevious":true,"hasNext":false}}"""
                "/admin/accounts/a2"->"""{"context":{"principal":"ADMIN_MASTER","selectedAccountId":"a2","writeAsPartner":false},"account":{"id":"a2","city":"Douala","organizationName":"Second QA"}}"""
                else->error(it.path)
            }
        }
        page(session,Desk.ACCOUNTS)
        ui.onNodeWithText("First QA").assertExists()
        ui.onNodeWithTag("ready"+Desk.ACCOUNTS.route).performScrollToNode(hasText("Next"))
        tap("Next")
        ui.onNodeWithText("First QA").assertDoesNotExist()
        tap("Second QA")
        ui.onNodeWithText("Douala").assertExists()
        assertEquals("/admin/accounts/a2",calls.last().path)
        assertTrue(calls.all{it.method=="GET"})
    }

    @Test fun j006ModerationRequiresExplicitDecision(){
        val session=logged{"""{"report":{"id":"r1","status":"RESOLVED"}}"""}
        val row=JSONObject("""{"id":"r1","post":{"content":"QA content","status":"PUBLISHED"}}""")
        show{AdminActions(session,t,Desk.MODERATION,row,false,write)}
        tap("Hide post")
        ui.onNodeWithText("Cancel").performClick()
        assertTrue(calls.isEmpty())
        tap("Hide post")
        confirm()
        assertEquals("/admin/moderation/community/r1",calls.single().path)
        assertEquals("HIDE_POST",calls.single().body.field("action"))
        assertEquals("PATCH",calls.single().method)
    }

    @Test fun j013UnavailableCountsAreNeverShownAsZero(){
        val session=logged{"""{"current":{"roleCounts":[{"role":"TALENT","available":true,"count":4},{"role":"PARTNER","available":false,"count":0}]}}"""}
        show{AdminCounts(session,t)}
        assertTrue(calls.isEmpty())
        tap("Load metrics")
        ui.onNodeWithText("Talents · 4").assertExists()
        ui.onNodeWithText("Partners · Unavailable").assertExists()
        ui.onNodeWithText("Partners · 0").assertDoesNotExist()
        assertEquals("/admin/analytics",calls.single().path)
    }

    @Test fun j014PartnerCreationBindsTargetAndType(){
        val session=logged{"""{"partner":{"partnerUserId":"user14","type":"HOUSING","code":"QA14"},"code":"QA14"}"""}
        page(session,Desk.CREATE_PARTNER)
        tap("Housing")
        replace(0,"douala")
        replace(1,"bad/target")
        ui.onNodeWithText("Create partner").assertIsNotEnabled()
        replace(1,"user14")
        tap("Create partner")
        assertTrue(calls.isEmpty())
        confirm()
        val request=calls.single()
        assertEquals("/admin/partners/create",request.path)
        assertEquals("user14",request.body.field("userId"))
        assertEquals("DOUALA",request.body.field("city"))
        assertEquals("HOUSING",request.body.field("type"))
    }

    @Test fun j015MerchantSearchFiltersByAccount(){
        val session=logged{"""{"configs":[{"provider":"SMS_MTN","active":true,"merchantAccount":"777123"},{"provider":"SMS_ORANGE","active":false,"merchantAccount":"998812"}]}"""}
        page(session,Desk.SMS)
        replace(0,"8812")
        ui.onNodeWithText("SMS_ORANGE").assertExists()
        ui.onNodeWithText("SMS_MTN").assertDoesNotExist()
        replace(0,"777")
        ui.onNodeWithText("SMS_MTN").assertExists()
        ui.onNodeWithText("SMS_ORANGE").assertDoesNotExist()
        assertEquals("GET",calls.single().method)
    }

    @Test fun j016CreateAndRevokeScopedPromotion(){
        val session=logged{
            if(it.method=="POST")"""{"generatedCode":"JOBLY16","promoCode":{"id":"c16"}}"""
            else """{"promoCode":{"id":"c16","active":false}}"""
        }
        val activeCode=JSONObject("""{"id":"c16","active":true,"code":"JOBLY16"}""")
        show{
            AdminPromo(session,t,false,write)
            AdminActions(session,t,Desk.CODES,activeCode,false,write)
        }
        replace(0,"jobly16")
        replace(1,"0")
        ui.onNodeWithText("Create code").assertIsNotEnabled()
        replace(1,"30")
        tap("Create code")
        confirm()
        assertEquals("TALENT",calls.single().body.field("scope"))
        assertEquals(30,calls.single().body.getInt("durationDays"))
        tap("Revoke code")
        confirm()
        assertEquals(listOf("POST","PATCH"),calls.map{it.method})
        assertEquals("c16",calls.last().body.field("id"))
        assertFalse(calls.last().body.getBoolean("active"))
    }

    @Test fun j017SupportPreventsClosingWithUnsentReply(){
        val session=logged{
            if(it.method=="POST")"""{"message":{"ticketId":"ticket1"},"ticketStatus":"WAITING_USER"}"""
            else """{"ticket":{"id":"ticket1","assignedToUserId":"u1","status":"CLOSED"}}"""
        }
        val row=JSONObject("""{"id":"ticket1","status":"OPEN","subject":"Help"}""")
        show{AdminActions(session,t,Desk.CASES,row,false,write)}
        tap("Assign to me")
        assertTrue(calls.single().body.getBoolean("assignToMe"))
        replace(0,"Response QA")
        ui.onNodeWithText("Close ticket").assertIsNotEnabled()
        tap("Reply")
        confirm()
        assertEquals("/admin/support/tickets/ticket1/messages",calls.last().path)
        assertFalse(calls.last().body.getBoolean("isInternal"))
        assertEquals("Response QA",calls.last().body.field("body"))
        replace(0,"")
        tap("Close ticket")
        confirm()
        assertEquals("CLOSED",calls.last().body.field("status"))
        assertEquals(listOf("PATCH","POST","PATCH"),calls.map{it.method})
    }

    @Test fun j018j019SearchByCodeAndConfirmActivation(){
        var enabled=false
        val session=logged{
            if(it.method=="POST"){
                enabled=true
                """{"workspace":{"code":"W-19","enabled":true}}"""
            }else JSONObject().put("workspaces",org.json.JSONArray().put(JSONObject().put("code","W-19").put("label","Operations QA").put("enabled",enabled))).toString()
        }
        page(session,Desk.SPACES)
        replace(0,"W-19")
        tap("Operations QA")
        tap("Enable")
        ui.onNodeWithText("Cancel").performClick()
        assertFalse(enabled)
        tap("Enable")
        confirm()
        assertTrue(enabled)
        assertEquals(listOf("GET","POST","GET"),calls.map{it.method})
        assertEquals("W-19",calls[1].body.field("code"))
    }

    @Test fun j102CountsRequireCompleteAndAvailableInbox(){
        fun offer(inbox:String):JSONObject {
            val user=logged("recruiter"){ call->
                assertEquals("GET",call.method)
                when(call.path){
                    Desk.OFFERS.api->"""{"jobs":[{"id":"demo","title":"Fixture"}]}"""
                    "/recruiter/applications?markViewed=0"->inbox
                    else->error(call.path)
                }
            }
            return runBlocking{user.readDesk(Desk.OFFERS)}.getJSONArray("jobs").getJSONObject(0)
        }
        assertFalse(offer("{}").has("received"))
        assertFalse(offer("""{"applications":[],"pagination":{"hasNext":true}}""").has("received"))
        assertEquals(0,offer("""{"applications":[]}""").getInt("received"))
        assertFalse(offer("""{"applications":[{"recruiterJobId":"demo"}]}""").has("openedCount"))
        val full=offer("""{"applications":[{"recruiterJobId":"demo","viewedAt":"2026-12-25T12:00:00Z"},{"recruiterJobId":"demo","viewedAt":null}]}""")
        assertEquals(2,full.getInt("received"))
        assertEquals(1,full.getInt("openedCount"))
    }
}
