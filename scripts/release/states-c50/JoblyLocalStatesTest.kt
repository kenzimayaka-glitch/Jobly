package com.jobly.android

import androidx.compose.runtime.*
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class JoblyLocalStatesTest {
    @get:Rule val ui=createComposeRule()
    @Test fun candidate()=local("talent")
    @Test fun recruiter()=local("recruiter")
    @Test fun partner()=local("partner")
    @Test fun admin()=local("admin")
    private fun local(role:String){
        var unexpected=0
        val session=JoblySession(object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                if(path=="/auth/username/login")return JSONObject().put("access_token","fixture")
                if(path=="/me")return JSONObject().put("user",JSONObject().put("role",role).put("authUserId","test1"))
                unexpected++
                error("Local interaction must not call a service")
            }
        })
        runBlocking{session.login("fixture","local")}
        val visible=mutableStateOf<Desk?>(null)
        val t=DeskLanguage(true)
        var opened:Desk?=null
        ui.setContent{
            AlphaDesignTheme("light",motion=false){
                visible.value?.let{page->key(page){DeskContent(session,t,page,{opened=it},{error("Expiry")})}}
            }
        }
        fun mount(page:Desk){
            ui.runOnIdle{visible.value=null;opened=null}
            ui.waitForIdle()
            ui.runOnIdle{visible.value=page}
            ui.waitUntil(12000){ui.onAllNodesWithTag("ready"+page.route).fetchSemanticsNodes().isNotEmpty()}
        }
        val targets=Desk.allowed(role).drop(1).filter{it.api.isBlank()}
        for(page in targets){
            mount(page)
            when(page){
                Desk.OFFLINE->{
                    ui.onNodeWithText("No lists viewed.").assertExists()
                    val dest=when(role){"talent"->Desk.FILES;"recruiter"->Desk.OFFERS;"partner"->Desk.ALERTS;else->Desk.SPACES}
                    ui.runOnIdle{session.recent[dest]=System.currentTimeMillis() to listOf("Local fixture")}
                    mount(page)
                    ui.onNodeWithText("Local fixture").assertExists()
                    ui.onNodeWithText("Reload online").performScrollTo().performClick()
                    ui.runOnIdle{assertEquals(dest,opened)}
                }
                Desk.SETUP->{
                    ui.onNodeWithText("Restricted access").assertExists()
                    ui.onNodeWithText("Activate admin account").assertDoesNotExist()
                }
                Desk.INDEX->{
                    ui.onNodeWithText("Reindex up to 10 jobs from 0").performClick()
                    ui.onNodeWithText("Cancel").performClick()
                    ui.onNodeWithText("Confirm").assertDoesNotExist()
                }
                Desk.MOBILITY->{
                    ui.onNodeWithText(t.name(Desk.STATUS)).performScrollTo().performClick()
                    ui.runOnIdle{assertEquals(Desk.STATUS,opened)}
                }
                Desk.EXTENSION->ui.onNodeWithText("Share link").assertHasClickAction()
                Desk.CREATE_PARTNER->ui.onNodeWithText("Create partner").assertIsNotEnabled()
                Desk.NEW->ui.onNodeWithText("Save draft").assertIsNotEnabled()
                Desk.PUBLISH->{
                    ui.onNodeWithText("Find a payment").performScrollTo().performClick()
                    ui.onNodeWithText("View").assertIsNotEnabled()
                    ui.onNodeWithText("Back to form").performScrollTo().performClick()
                    ui.onNodeWithText("Find a payment").assertExists()
                }
                Desk.LEARN,Desk.INTERVIEW,Desk.WRITER,Desk.HELPER,Desk.SHARE_JOB->{
                    ui.onNodeWithText("Ask J’IA").assertIsNotEnabled()
                    if(page==Desk.LEARN || page==Desk.INTERVIEW){
                        ui.onAllNodes(hasSetTextAction())[0].performTextReplacement("Analyst")
                        ui.waitForIdle()
                        mount(page)
                        ui.onAllNodes(hasSetTextAction())[0].assertTextContains("Analyst")
                        ui.onNodeWithText("Start over").performScrollTo().performClick()
                        ui.onNodeWithText("Ask J’IA").assertIsNotEnabled()
                    }
                }
                else->error("Unmapped local page")
            }
            ui.runOnIdle{assertEquals(0,unexpected)}
        }
        ui.runOnIdle{visible.value=null}
        ui.waitForIdle()
        session.close()
        assertTrue(session.recent.isEmpty() && session.coachNotes.isEmpty())
    }
}
