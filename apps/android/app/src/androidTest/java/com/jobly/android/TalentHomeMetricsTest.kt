package com.jobly.android

import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class TalentHomeMetricsTest {
    @get:Rule val ui=createComposeRule()

    @Test fun unavailableCounterIsNeverPresentedAsZeroOrAsTheSizeOfTheList(){
        val reply=JSONObject("""{"applications":[{"status":"USER_REVIEW"}]}""")
        assertNull(talentSentCount(reply))
        val counters=JSONObject()
        reply.put("counters",counters)
        for(invalid in listOf(JSONObject.NULL,"1",-1,1.5,4294967296L,true)){
            counters.put("envoyees",invalid)
            assertNull(talentSentCount(reply))
        }
        counters.put("envoyees",0)
        assertEquals(0,talentSentCount(reply))
    }

    @Test fun profileUsesTheSameNineChecksAsTheDashboard(){
        val data=JSONObject("""{"user":{},"profile":{},"skills":[{"name":"  "}],"experiences":[],"education":[]}""")
        assertNull(talentProfileCompletion(JSONObject()))
        assertEquals(0,talentProfileCompletion(data))
        data.getJSONObject("user").put("displayName","QA")
        data.getJSONObject("profile").put("headline","Test").put("summary","Local").put("location","Douala")
            .put("targetRoles",org.json.JSONArray().put("QA"))
        assertEquals(56,talentProfileCompletion(data))
        data.getJSONObject("profile").put("preferredSectors",org.json.JSONArray().put("IT"))
        data.getJSONArray("skills").put(JSONObject().put("name","Kotlin"))
        data.getJSONArray("experiences").put(JSONObject())
        data.getJSONArray("education").put(JSONObject())
        assertEquals(100,talentProfileCompletion(data))
        data.remove("skills")
        assertNull(talentProfileCompletion(data))
    }

    @Test fun returningHomeAfterSubmissionReplacesZeroWithOne(){
        val submitted=mutableStateOf(false)
        val session=JoblySession(object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
                if(path=="/auth/username/login")return JSONObject().put("access_token","fixture")
                check(method=="GET" && bearer=="fixture")
                return when(path){
                    "/me"->JSONObject("""{"user":{"authUserId":"u1","role":"talent","firstName":"QA"}}""")
                    "/profile"->JSONObject("""{"user":{"displayName":"QA"},"profile":{"headline":"Tester"},"skills":[],"experiences":[],"education":[]}""")
                    "/jobs?page=1&limit=20"->JSONObject("""{"jobs":[],"totalAvailable":8}""")
                    "/applications"->{
                        if(submitted.value)JSONObject("""{"applications":[{"status":"SUBMITTED"}],"counters":{"envoyees":1}}""")
                        else JSONObject("""{"applications":[{"status":"USER_REVIEW"}],"counters":{"envoyees":0}}""")
                    }
                    else->error("Unexpected route")
                }
            }
        })
        runBlocking{session.login("fixture","local")}
        ui.setContent{
            AlphaDesignTheme("light",motion=false){
                key(submitted.value){
                    DirectTalent(session,DeskLanguage(false),Desk.allowed("talent"),{},{},{},{error("Unexpected session expiry")})
                }
            }
        }
        fun visible(label:String){
            ui.waitUntil(10000){ui.onAllNodesWithText(label).fetchSemanticsNodes().isNotEmpty()}
            ui.onNodeWithText(label).performScrollTo().assertIsDisplayed()
        }
        visible("Candidatures envoyées")
        visible("0")
        visible("22%")
        ui.runOnIdle{submitted.value=true}
        visible("1")
        ui.onNodeWithText("0").assertDoesNotExist()
        visible("22%")
        ui.runOnIdle{session.close()}
    }
}
