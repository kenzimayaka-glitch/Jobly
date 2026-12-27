package com.jobly.android

import androidx.compose.runtime.*
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class JoblyDirectStatesTest {
    @get:Rule val ui=createComposeRule()
    private val gate=kotlinx.coroutines.CompletableDeferred<Unit>()
    @Volatile private var calls=0

    private fun setup(role:String,page:Desk,pathExpected:String,response:String){
        val session=JoblySession(object:JoblyTransport {
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
                if(path=="/auth/username/login")return JSONObject().put("access_token","fixture")
                if(path=="/me")return JSONObject().put("user",JSONObject().put("role",role).put("authUserId","test1"))
                    .put("capabilities",JSONObject().put("canBootstrap",true))
                assertEquals(pathExpected,path)
                assertEquals(if(path.contains("payments"))"GET" else "POST",method)
                if(++calls==1){gate.await();throw java.net.UnknownHostException()}
                assertEquals(2,calls)
                return JSONObject(response)
            }
        })
        runBlocking{session.login("fixture","local")}
        ui.setContent{AlphaDesignTheme("light",motion=false){
            DeskContent(session,DeskLanguage(true),page,{fail()},{fail()})
        }}
        ui.waitUntil(12000){ui.onAllNodesWithTag("ready"+page.route).fetchSemanticsNodes().isNotEmpty()}
    }
    private fun see(label:String):SemanticsNodeInteraction{
        ui.waitUntil(12000){ui.onAllNodesWithText(label,substring=true).fetchSemanticsNodes().isNotEmpty()}
        return ui.onAllNodesWithText(label,substring=true)[0].performScrollTo().assertIsDisplayed()
    }
    private fun confirm(label:String){
        see(label).performClick()
        ui.onNodeWithText("Confirm").performClick()
    }
    private fun offline(id:String){
        ui.waitUntil(12000){calls==1}
        ui.waitForIdle()
        if(id.startsWith("J-062")){
            see("Submitting…")
            ui.onNodeWithText("Submission unconfirmed.",substring=true).assertDoesNotExist()
            ui.onNodeWithText("I have checked").assertDoesNotExist()
        }
        saveFrame016(id+"-busy")
        gate.complete(Unit)
        see("No response available.")
        if(id.startsWith("J-062")){
            ui.onNodeWithText("Submitting…").assertDoesNotExist()
            see("Submission unconfirmed.")
        }
        saveFrame016(id+"-offline")
    }
    @Test fun setupTalent()=bootstrap("talent")
    @Test fun setupRecruiter()=bootstrap("recruiter")
    @Test fun setupPartner()=bootstrap("partner")
    private fun bootstrap(role:String){
        setup(role,Desk.SETUP,"/admin/bootstrap","""{"ok":true,"mode":"ADMIN"}""")
        val label="Activate admin account"
        confirm(label)
        offline("J-002-"+role)
        confirm(label)
        see("Activated. Sign back in.")
        see(label).assertIsNotEnabled()
        saveFrame016("J-002-"+role+"-resumed")
    }
    @Test fun paymentRead(){
        setup("talent",Desk.PUBLISH,"/events/payments/ref64/manual","""{"payment":{"id":"ref64","status":"PENDING","amount":2500,"currency":"XAF","createdAt":"2026-12-19T09:00:00Z"}}""")
        see("Find a payment").performClick()
        ui.onNodeWithText("View").assertIsNotEnabled()
        ui.onNode(hasSetTextAction()).performTextReplacement("ref64")
        ui.onNodeWithText("View").performScrollTo().performClick()
        offline("J-064")
        ui.onNode(hasSetTextAction()).assertTextContains("ref64")
        ui.onNodeWithText("View").performScrollTo().performClick()
        see("2500 · XAF")
        saveFrame016("J-064-resumed")
    }
    @Test fun talentEvent()=publish("talent")
    @Test fun recruiterEvent()=publish("recruiter")
    private fun publish(role:String){
        setup(role,Desk.PUBLISH,"/events","""{"eventId":"qa","status":"PUBLISHED"}""")
        listOf("Forum","Employment fair and networking session","Douala","Local","2035-10-12T08:00","2035-10-12T11:00").forEachIndexed{i,value->
            ui.onAllNodes(hasSetTextAction())[i].performScrollTo().performTextReplacement(value)
        }
        val boxes=ui.onAllNodes(isToggleable())
        for(i in 1..2)boxes[i].performScrollTo().performClick()
        ui.onNodeWithText("Create").performScrollTo().performClick()
        ui.onNodeWithText("Confirm").performClick()
        offline("J-062-"+role)
        ui.onNodeWithText("Create").assertIsNotEnabled()
        confirm("I have checked")
        see("Draft unlocked.")
        ui.onAllNodes(hasSetTextAction())[0].assertTextContains("Forum")
        ui.onNodeWithText("Create").assertIsNotEnabled()
        assertEquals(1,calls)
        saveFrame016("J-062-"+role+"-unlocked")
    }

    @Test fun absentProvider()=missing(Desk.PROVIDER,"030","partner")
    @Test fun absentRoadmap()=missing(Desk.CAREER,"050")
    @Test fun absentReadiness()=missing(Desk.READY,"095")
    @Test fun absentVisibility()=missing(Desk.VISIBILITY,"117")
    private fun missing(page:Desk,id:String,role:String="talent"){
        val session=JoblySession(object:JoblyTransport {
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                if(path=="/auth/username/login")return JSONObject().put("access_token","fixture")
                if(path=="/me")return JSONObject().put("user",JSONObject().put("role",role).put("authUserId","sample"))
                assertEquals("GET",method)
                assertTrue(path.startsWith(page.api))
                return JSONObject("""{"roadmap":[],"dimensions":{}}""")
            }
        })
        runBlocking{session.login("fixture","local")}
        ui.setContent{AlphaDesignTheme("dark",motion=false){
            androidx.compose.material3.Surface {
                DeskContent(session,DeskLanguage(true),page,{fail()},{fail()})
            }
        }}
        see(if(page==Desk.PROVIDER)"Operations require" else "Unavailable")
        ui.onNodeWithText("Show my profile").assertDoesNotExist()
        ui.onNodeWithText("/ 100").assertDoesNotExist()
        saveFrame016("J-$id-missing")
    }
}
