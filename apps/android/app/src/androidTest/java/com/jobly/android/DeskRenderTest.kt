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

/** Isolated rendering only. No assertion of parity, backend availability or production data. */
class DeskRenderTest {
    @get:Rule val ui=createComposeRule()

    private class ReadOnly(val role:String):JoblyTransport {
        val requests=mutableListOf<String>()
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
            if(path=="/auth/username/login")return JSONObject().put("access_token","test")
            check(method=="GET" && bearer=="test")
            requests.add(path)
            val response=JSONObject().put("user",JSONObject().put("authUserId","u1").put("role",role).put("firstName","QA"))
            for(name in listOf("jobs","events","communities","items","programs","topMatches","goals","recruitments","applications","reports","promoCodes","submissions","configs","opportunities","talents","tickets","devices","notifications","accounts","workspaces","layers","expenses","messages","roadmap","experiences","commissions","skills","education","gap"))
                response.put(name,org.json.JSONArray())
            return response.put("publicDiscoverable",false).put("profile",JSONObject()).put("readiness",70)
        }
    }

    @Test fun strictPublicLinks(){
        val h="https://jobly.test"
        assertEquals("/cv-share/t1",shareApi(h+"/cv/share/t1",h))
        assertEquals("/recruiter/discover/k2",shareApi(h+"/recruiter/discover/k2",h))
        assertEquals("job1" to "recruiter",parseJobLink(h+"/offre/job1?source=recruiter",h))
        assertEquals("job2" to "discovery",parseJobLink(h+"/jobs/job2?source=discovery",h))
        assertTrue(runCatching{parseJobLink(h+"/offre/job1?source=foreign",h)}.isFailure)
        assertTrue(runCatching{parseJobLink(h+"/offre/job1",h)}.isFailure)
        val token="a".repeat(44)
        assertEquals("/shared/analytics/"+token,shareApi(h+"/shared/analytics/"+token,h))
        for(url in listOf(h+"@example.org/cv/share/t1",h+"/cv/share/..",h+"/shared/analytics/a",h+"/cv/share/a%2Fb",h+"/cv/share/x?u=t","http://jobly.test/cv/share/x",h+"/admin/accounts/x"))
            assertTrue(runCatching{shareApi(url,h)}.isFailure)
    }

    @Test fun protectedLinksAndDates(){
        val host="https://jobly.test"
        val token="b".repeat(32)
        assertEquals("/public/recruitment-listing/"+token,shareApi(host+"/public/recruitment-listing/"+token,host))
        assertTrue(runCatching{shareApi(host+"/public/recruitment-listing/a",host)}.isFailure)
        assertEquals("QA_1",referralFrom(host+"/join?ref=QA_1",host))
        assertTrue(runCatching{referralFrom(host+".example.org/join?ref=QA_1",host)}.isFailure)
        assertNotNull(eventTime("2028-02-29T13:05"))
        assertNull(eventTime("2027-02-29T13:05"))
        assertNull(eventTime("2027-01-01T25:05"))
    }

    @Test fun wrongScopeAndSessionPurge(){
        val session=JoblySession(ReadOnly("talent"))
        runBlocking{
            for(scope in listOf("partner","institution","invalid")){
                assertTrue(runCatching{session.login("fixture","local",scope)}.isFailure)
                assertEquals("",session.role)
                assertTrue(runCatching{session.call("/me")}.isFailure)
            }
            session.login("fixture","local")
            session.positions[Desk.JOBS]=Triple(2,"developer","open")
            session.close()
            assertTrue(session.positions.isEmpty())
            assertFalse(session.canBootstrap)
        }
    }

    @Test fun talent()=renderRole("talent")
    @Test fun recruiter()=renderRole("recruiter")
    @Test fun admin()=renderRole("admin")
    @Test fun partner()=renderRole("partner")

    private fun renderRole(role:String){
        val fixture=ReadOnly(role)
        val session=JoblySession(fixture)
        runBlocking{session.login("fixture","local")}
        val tabs=Desk.allowed(role)
        val home=tabs.first()
        val state=mutableStateOf(home to false)
        ui.setContent{
            val (tab,english)=state.value
            AlphaDesignTheme(if(english)"dark" else "light",motion=false){
                key(tab,english){
                    val t=DeskLanguage(english)
                    if(tab==home)DeskHome(session,t,tabs,{})
                    else DeskContent(session,t,tab,{},{error("Unexpected session expiry")})
                }
            }
        }
        for(en in listOf(false,true))for(tab in tabs){
            ui.runOnIdle{state.value=tab to en}
            val tag="ready"+tab.route
            ui.waitUntil(10000){ui.onAllNodesWithTag(tag).fetchSemanticsNodes().isNotEmpty()}
            ui.onNodeWithTag(tag).assertIsDisplayed()
            if(tab==home)ui.onNodeWithText("QA").assertIsDisplayed()
            else if(tab!=Desk.NEW)ui.onNodeWithText(if(en)"Refresh" else "Actualiser").assertIsDisplayed()
            if(tab.api.isNotBlank())assertTrue(fixture.requests.any{it.startsWith(tab.api)})
            println("JOBLY_COMPOSE_FIXTURE "+role+" "+tab.route+" "+if(en)"en-dark" else "fr-light")
        }
        ui.runOnIdle{session.close();assertTrue(session.recent.isEmpty())}
    }
}
