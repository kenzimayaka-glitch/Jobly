package com.jobly.android

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class DeskCareerEventTest {
    @get:Rule val ui=createComposeRule()
    private val t=DeskLanguage(true)
    private class Fixture:JoblyTransport {
        var enrolled=false
        var changes=0
        var edit:JSONObject?=null
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
            if(path=="/auth/username/login")return JSONObject().put("access_token","fixture")
            check(bearer=="fixture")
            if(path=="/me")return JSONObject().put("user",JSONObject().put("authUserId","owner").put("role","talent"))
            if(path=="/career-journey"){
                check(method=="POST")
                edit=body
                return JSONObject().put("ok",true).put("goal",JSONObject().put("id","goal"))
            }
            check(path=="/events/event/registration")
            if(method=="POST"){
                enrolled=body!!.getString("action")=="REGISTER"
                changes++
            }
            return JSONObject().put("eventId","event").put("registered",enrolled).put("open",true).put("remaining",if(enrolled)0 else 1)
        }
    }
    @Test fun goalVersionAndClearedHorizon(){
        val fixture=Fixture()
        val session=JoblySession(fixture)
        runBlocking{session.login("fixture","local")}
        val goal=JSONObject().put("title","Old goal").put("id","goal").put("updatedAt","2026-12-01T00:00:00Z").put("horizonMonths",6)
        ui.setContent{Column(Modifier.verticalScroll(rememberScrollState())){
            DeskGoalForm(session,t,false,{task->runBlocking{task()}},goal)
        }}
        ui.onNodeWithText("Old goal").performTextReplacement("New role")
        ui.onNodeWithText("6").performTextReplacement("61")
        ui.onNodeWithText("Save goal").assertIsNotEnabled()
        ui.onNodeWithText("61").performTextClearance()
        ui.onNodeWithText("Save goal").performScrollTo().performClick()
        ui.runOnIdle{
            val edit=requireNotNull(fixture.edit)
            assertEquals("EDIT_GOAL",edit.getString("action"))
            assertEquals(goal.getString("updatedAt"),edit.getString("expectedUpdatedAt"))
            assertEquals("New role",edit.getString("title"))
            assertTrue(edit.has("horizonMonths") && edit.isNull("horizonMonths"))
        }
    }

    @Test fun bookingRequiresConfirmationAndRereadsAfterCancellation(){
        val fixture=Fixture()
        val session=JoblySession(fixture)
        runBlocking{session.login("fixture","local")}
        val event=JSONObject().put("registrationMode","INTERNAL").put("id","event").put("title","Demo")
        ui.setContent{Column(Modifier.verticalScroll(rememberScrollState())){
            DeskEventRegistration(event,t,session){error("unexpected session expiry")}
        }}
        ui.onNodeWithText("Register").performClick()
        ui.onNodeWithText("Cancel").performClick()
        ui.runOnIdle{assertEquals(0,fixture.changes)}
        ui.onNodeWithText("Register").performClick()
        ui.onNodeWithText("Confirm").performClick()
        ui.onNodeWithText("Your registration is confirmed.").assertExists()
        ui.onNodeWithText("Cancel registration").performClick()
        ui.onNodeWithText("Confirm").performClick()
        ui.onNodeWithText("Register").assertExists()
        ui.runOnIdle{assertEquals(2,fixture.changes);assertFalse(fixture.enrolled)}
    }
}
