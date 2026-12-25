package com.jobly.android

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class RecruiterCvOnlyTest {
    @get:Rule val ui=createComposeRule()

    @Test fun onlyTheExactProfileAcceptsACvAlone(){
        val profile=JSONObject().put("channel","JOBLY").put("adapterKey","JOBLY_ATS_CV_ONLY")
        val job=JSONObject().put("applicationReady",true).put("applicationProfile",profile)
        assertTrue(acceptsJoblyPdf(job))
        assertFalse(acceptsJoblyPdf(job.put("applicationReady",false)))
        job.put("applicationReady",true)
        profile.put("letter",true)
        assertFalse(acceptsJoblyPdf(job))
        assertFalse(acceptsJoblyPdf(JSONObject()))
    }

    @Test fun directApplicationsAreAnExplicitDraftChoice(){
        val bodies=mutableListOf<JSONObject>()
        val transport=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject=when(path){
                "/auth/username/login"->JSONObject().put("access_token","fixture")
                "/me"->JSONObject().put("user",JSONObject().put("role","recruiter").put("authUserId","employer"))
                "/recruiter/jobs"->{
                    check(method=="POST")
                    bodies.add(checkNotNull(body))
                    val saved=JSONObject(body.toString()).put("id","job1").put("applicationReady",true)
                        .put("applicationProfile",JSONObject().put("channel","JOBLY").put("adapterKey","JOBLY_ATS_CV_ONLY"))
                    JSONObject().put("job",saved)
                }
                else->error("No other transport is allowed")
            }
        }
        val user=JoblySession(transport)
        runBlocking{user.login("employer","fixture")}
        var next:Desk?=null
        ui.setContent{AlphaDesignTheme("light",motion=false){
            DeskContent(user,DeskLanguage(false),Desk.NEW,{next=it},{error("unexpected expiry")})
        }}
        ui.waitUntil(15000){ui.onAllNodesWithTag("jobly-cv-only").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithTag("jobly-cv-only").assertIsOff()
        ui.onAllNodes(hasSetTextAction())[0].performTextInput("Analyste")
        ui.onAllNodes(hasSetTextAction())[2].performTextInput("Dossier de recrutement")
        ui.onNodeWithTag("jobly-cv-only").performScrollTo().performClick().assertIsOn()
        ui.runOnIdle{assertTrue(bodies.isEmpty())}
        ui.onNodeWithText("Enregistrer un brouillon").performScrollTo().performClick()
        ui.waitUntil(10000){next==Desk.OFFERS}
        ui.runOnIdle{
            assertEquals(1,bodies.size)
            assertTrue(bodies.single().getBoolean("joblyCvOnly"))
            assertEquals("draft",bodies.single().getString("status"))
            assertFalse(bodies.single().has("applicationProfile"))
        }
    }
}
