package com.jobly.android

import androidx.compose.runtime.*
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

// Public doors and document readers on a network-isolated emulator.
// No identity, session, third-party API or live token is used.
class JoblyEntrySurfaceTest {
    @get:Rule val ui=createComposeRule()
    private val origin=BuildConfig.JOBLY_BASE_URL
    private val pass="q".repeat(48)
    private fun start(){
        ui.setContent{AlphaDesignTheme("light",motion=false){ JoblyDesk(onExit={}) }}
        ui.onNodeWithTag("desk-user").assertExists()
        if(ui.onAllNodesWithText("English").fetchSemanticsNodes().isNotEmpty())
            ui.onNodeWithText("English").performScrollTo().performClick()
        ui.onNodeWithText("Sign in with your username").assertExists()
    }
    private fun open(path:String){
        start()
        ui.onNodeWithTag("native"+path).performScrollTo().assertHasClickAction().performClick()
    }
    private fun page(path:String,title:String){
        open(path)
        ui.onNodeWithText(title).assertExists()
        ui.onNodeWithText("← Back to JOBLY").assertHasClickAction().performClick()
        ui.onNodeWithTag("desk-user").assertExists()
    }
    @Test fun j058Discover()=page("/decouvrir-jobly","This application was prepared with Jobly.")
    @Test fun j059Download()=page("/download","Jobly, wherever you go.")
    @Test fun j075Privacy()=page("/legal/privacy","Privacy policy")
    @Test fun j076Terms()=page("/legal/terms","Terms of use")
    @Test fun j025Activation(){
        open("/auth/activation")
        ui.onNodeWithTag("activation-stage-code").assertExists()
    }
    @Test fun j027Recovery(){
        open("/auth/recovery")
        ui.onNodeWithTag("recovery-stage-request").assertExists()
    }
    @Test fun j074Join(){
        open("/join")
        ui.onNodeWithTag("native-signup-email").assertExists()
        ui.onNodeWithText("Send my code").assertIsNotEnabled()
        ui.onNodeWithTag("native-signup-close").performClick()
        ui.onNodeWithTag("desk-user").assertExists()
    }
    @Test fun j093PassInput(){
        open("/pass")
        ui.onNodeWithText("View").assertIsNotEnabled()
        ui.onNodeWithText("Back").performClick()
        ui.onNodeWithTag("desk-user").assertExists()
    }
    @Test fun j084NoLoginWithoutCredentials(){
        start()
        ui.onNodeWithText("Sign in").assertIsNotEnabled()
        ui.onNodeWithTag("desk-password").assertExists()
    }
    private fun workspace(label:String){
        start()
        ui.onNodeWithTag("desk-password").performScrollTo().performTextInput("fixture")
        ui.onNodeWithTag("native/ecosystem").performScrollTo().performClick()
        ui.onNodeWithText(label).performClick()
        ui.onNodeWithTag("native/ecosystem").assertTextContains(label)
        assertEquals("",ui.onNodeWithTag("desk-password").fetchSemanticsNode().config[androidx.compose.ui.semantics.SemanticsProperties.EditableText].text)
    }
    @Test fun j060Workspace()=workspace("Recruiter")
    @Test fun j086Partner()=workspace("Partner")
    @Test fun j065Institution()=workspace("Institution")
    private fun document(path:String,api:String,json:String){
        val input=origin+path+pass
        assertEquals(api+pass,shareApi(input))
        assertTrue(runCatching{shareApi("https://example.invalid"+path+pass)}.isFailure)
        var calls=0
        val io=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                check(method=="GET" && path==api+pass && bearer.isEmpty() && body==null)
                calls++
                if(calls==2)throw JoblyFailure(404)
                return JSONObject(json)
            }
        }
        ui.setContent{AlphaDesignTheme("dark",motion=false){
           SharedDocument(DeskLanguage(true),io,input){}
        }}
        ui.waitForIdle()
        assertEquals(0,calls)
        ui.onNodeWithText("View").performScrollTo().performClick()
        ui.waitUntil(10000){ui.onAllNodesWithText("Visible sample").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithText("Visible sample").performScrollTo().assertIsDisplayed()
        ui.onNode(hasSetTextAction()).performScrollTo().performTextReplacement(input)
        ui.onNodeWithText("Visible sample").assertDoesNotExist()
        ui.onNodeWithText("View").performScrollTo().performClick()
        ui.waitUntil(10000){ui.onAllNodesWithText("Invalid, expired or revoked link.").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithText("Visible sample").assertDoesNotExist()
        assertEquals(2,calls)
    }
    @Test fun j056PrivateResume()=document("/cv/share/","/cv-share/","""{"user":{"displayName":"Visible sample"}}""")
    @Test fun j094OfficialList()=document("/public/recruitment-listing/","/public/recruitment-listing/","""{"companyName":"Visible sample","posts":[],"errata":[]}""")
    @Test fun j099Shortlist()=document("/recruiter/discover/","/recruiter/discover/","""{"share":{"jobTitle":"Visible sample"},"talents":[]}""")
    @Test fun j112Report()=document("/shared/analytics/","/shared/analytics/","""{"title":"Visible sample","payload":{}}""")
    @Test fun j026SignupProofOnly(){
        val value="a".repeat(56)
        val valid=origin+"/auth/callback?type=signup&token_hash="+value
        assertEquals(value,proofFromLink(valid,false))
        assertNull(proofFromLink(valid,true))
        assertNull(proofFromLink(valid+"&next=/admin",false))
    }
    @Test fun j028RecoveryProofOnly(){
        val value="b".repeat(56)
        val valid=origin+"/auth/reset-password?type=recovery&token_hash="+value
        assertEquals(value,proofFromLink(valid,true))
        assertNull(proofFromLink(valid,false))
        assertNull(proofFromLink(valid+"#fragment",true))
    }
    @Test fun j081ProfileReadback()=runBlocking{
        val io=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                check(method=="POST" || path=="/auth/identity-status")
                if(path=="/auth/android-signup")return if(body?.field("action")=="start")JSONObject().put("requested",true)
                    else JSONObject().put("access_token","fixture")
                check(bearer=="fixture")
                if(path=="/auth/complete-signup"){
                    check(body?.optBoolean("privacyAccepted")==true)
                    return JSONObject("""{"ok":true,"userId":"new","username":"JB-TEST"}""")
                }
                check(path=="/auth/identity-status")
                return JSONObject("""{"userId":"new","hasUsername":true,"needsSetup":false}""")
            }
        }
        val form=Enrolment(io)
        form.start("qa@example.invalid")
        form.confirm("00000000","Demo-Code-59","",true)
        val profile=mapOf("firstName" to "A","lastName" to "B","phone" to "000","country" to "CM","username" to "JB-TEST")
        assertEquals("JB-TEST",form.complete(profile))
        assertTrue(runCatching{form.complete(profile)}.isFailure)
    }
}
