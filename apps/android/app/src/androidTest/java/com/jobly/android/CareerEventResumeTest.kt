package com.jobly.android

import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class CareerEventResumeTest {
    @get:Rule val ui=createComposeRule()
    private class ReadOnly:JoblyTransport{
        var writes=0
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
            if(path=="/auth/username/login")return JSONObject().put("access_token","fixture")
            if(method!="GET")writes++
            check(bearer=="fixture" && method=="GET")
            if(path=="/me")return JSONObject().put("user",JSONObject().put("authUserId","fixture48").put("role","talent"))
            check(path=="/career-os")
            val steps=JSONArray()
            for(i in 1..24)steps.put(JSONObject().put("title","Step "+i).put("action","Plan "+i))
            return JSONObject().put("roadmap",steps).put("gap",JSONArray().put("Training"))
        }
    }

    private val transport=ReadOnly()
    private val session=JoblySession(transport)
    private val page=mutableStateOf(Desk.GPS)
    private fun show(){
        runBlocking{session.login("fixture","local")}
        ui.setContent{
            key(page.value){
                DeskContent(session,DeskLanguage(true),page.value,{page.value=it},{error("Unexpected logout")})
            }
        }
    }

    @Test fun j048ScrollIsRestoredAfterViewingDevelopmentAreas(){
        show()
        ui.onNodeWithText("Development areas").performScrollTo().performClick()
        ui.onNodeWithText("Training",substring=true).assertExists()
        ui.runOnIdle{
            val offset=requireNotNull(session.listOffsets[Desk.GPS])
            assertTrue(offset.first>0 || offset.second>0)
            page.value=Desk.GPS
        }
        ui.onNodeWithText("Development areas").assertIsDisplayed()
        ui.onNodeWithText("Plan 1").assertIsNotDisplayed()
        ui.runOnIdle{assertEquals(0,transport.writes)}
    }

    @Test fun j062DraftSurvivesLeavingButNeverRestoresConsent(){
        page.value=Desk.PUBLISH
        show()
        ui.onNodeWithText("Title").performScrollTo().performTextReplacement("Career open day")
        ui.onNodeWithText("Venue").performScrollTo().performTextReplacement("Hall B")
        ui.runOnIdle{page.value=Desk.GAP}
        ui.runOnIdle{
            val draft=JSONObject(requireNotNull(session.eventDraft))
            assertEquals("Hall B",draft.getJSONObject("fields").getString("venue"))
            assertFalse(draft.has("rightsAccepted"))
            assertFalse(draft.has("safetyAccepted"))
            page.value=Desk.PUBLISH
        }
        ui.onNodeWithText("Career open day").assertExists()
        ui.onNodeWithText("Hall B").assertExists()
        ui.onNodeWithText("Create").assertIsNotEnabled()
        ui.runOnIdle{assertEquals(0,transport.writes)}
    }

    @Test fun j062UncertainCreationIsNeverReplayed(){
        page.value=Desk.PUBLISH
        runBlocking{session.login("fixture","local")}
        session.eventDraft=JSONObject().put("fields",JSONObject().put("title","Previous event")).put("pending",true).toString()
        ui.setContent{DeskContent(session,DeskLanguage(true),Desk.PUBLISH,{},{error("Expired")})}
        ui.onNodeWithText("Previous event").assertExists()
        ui.onNodeWithText("Submission unconfirmed",substring=true).assertExists()
        ui.onNodeWithText("I have checked").performScrollTo().performClick()
        ui.onNodeWithText("Cancel").performClick()
        ui.runOnIdle{
            assertTrue(JSONObject(requireNotNull(session.eventDraft)).getBoolean("pending"))
            assertEquals(0,transport.writes)
        }
    }
}
