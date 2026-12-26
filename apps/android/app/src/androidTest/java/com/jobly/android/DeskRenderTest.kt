package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.key
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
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
        val requests=java.util.concurrent.CopyOnWriteArrayList<String>()
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
            if(path=="/auth/username/login")return JSONObject().put("access_token","test")
            check(method=="GET" && bearer=="test")
            requests.add(path)
            if(path=="/partner/native-referral?view=/partner/payment&page=1")return JSONObject("""{"route":"/partner/payment","history":[],"totals":{"payable":0,"pending":0,"paid":0},"page":1,"hasNext":false,"hasPrevious":false}""")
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

    @Test fun verificationPurposesAreNotInterchangeable(){
        val h="https://jobly.test"
        val token="b".repeat(64)
        val reset=h+"/auth/reset-password?type=recovery&token_hash="+token
        val signup=h+"/auth/callback?token_hash="+token+"&type=email"
        assertEquals(token,proofFromLink(reset,true,h))
        assertEquals(token,proofFromLink(signup,false,h))
        assertNull(proofFromLink(reset,false,h))
        assertNull(proofFromLink(signup,true,h))
        for(bad in listOf(signup+"&next=/admin",signup+"#token",signup.replace("jobly.test","jobly.test.attacker.invalid"),signup.replace("https:","http:"),signup.replace("type=email","type=recovery"),signup.replace("token_hash","code")))
            assertNull(proofFromLink(bad,false,h))
    }

    @Test fun registrationRequiresVerifiedAccountAndCannotReplay(){
        var mismatch=true
        var writes=0
        var reads=0
        val gateway=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                if(path=="/auth/android-signup"){
                    check(bearer.isEmpty())
                    return if(body?.field("action")=="start")JSONObject().put("requested",true)
                    else JSONObject().put("access_token","qa")
                }
                check(bearer=="qa")
                if(path=="/auth/complete-signup"){
                    check(method=="POST" && body?.field("username")=="JB-TEST")
                    writes++
                    return JSONObject().put("ok",true).put("userId","one").put("username","JB-TEST")
                }
                check(path=="/auth/identity-status" && method=="GET")
                reads++
                return JSONObject().put("userId",if(mismatch)"two" else "one").put("hasUsername",true).put("needsSetup",false)
            }
        }
        val flow=Enrolment(gateway)
        val fields=listOf("firstName","lastName","phone","country").associateWith{"test"}+("username" to "jb-test")
        runBlocking{
            flow.start("test@example.invalid")
            assertTrue(runCatching{flow.complete(fields)}.isFailure)
            assertTrue(runCatching{flow.confirm("123456","Example-password-21","",false)}.isFailure)
            flow.confirm("123456","Example-password-21","",true)
            assertTrue(runCatching{flow.complete(fields)}.isFailure)
            assertTrue(flow.awaitingReadback)
            assertEquals(1,writes)
            assertEquals(1,reads)
            mismatch=false
            // Recovery must re-read the approved identity and never repeat the POST.
            assertTrue(runCatching{flow.complete(fields)}.isFailure)
            assertEquals("JB-TEST",flow.verifyProfile())
            assertTrue(runCatching{flow.complete(fields)}.isFailure)
            assertTrue(runCatching{flow.verifyProfile()}.isFailure)
            assertEquals(1,writes)
            assertEquals(2,reads)
        }
    }

    @Test fun offlineReadRecoversWithoutRepeatingAWrite(){
        var reads=0
        val gateway=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                if(path=="/auth/username/login")return JSONObject().put("access_token","qa")
                check(method=="GET" && bearer=="qa")
                if(path=="/me")return JSONObject().put("user",JSONObject().put("role","talent").put("authUserId","qa"))
                check(path.startsWith("/jobs?"))
                if(++reads==1)throw java.io.IOException("Offline")
                return JSONObject().put("jobs",org.json.JSONArray())
            }
        }
        runBlocking{
            val session=JoblySession(gateway)
            session.login("fixture","local")
            assertTrue(runCatching{session.readDesk(Desk.JOBS)}.exceptionOrNull() is java.io.IOException)
            assertTrue(session.readDesk(Desk.JOBS).rows("jobs").isEmpty())
            assertEquals(2,reads)
        }
    }

    @Test fun publicRegistrationOpensWithoutAWebSession(){
        val fixture=ReadOnly("talent")
        val session=JoblySession(fixture)
        ui.setContent{AlphaDesignTheme("light",motion=false){JoblyDesk(session){}}}
        ui.onNodeWithTag("native/join").performScrollTo().performClick()
        ui.onNodeWithTag("native-signup-email").assertIsDisplayed()
        ui.onNodeWithTag("native-signup-close").performClick()
        ui.onNodeWithTag("desk-user").assertExists()
        ui.runOnIdle{assertTrue(fixture.requests.isEmpty());assertEquals("",session.role)}
    }

    @Test fun portraitIsPrivateAndOwned(){
        val owner="12345678-1234-1234-1234-123456789123"
        val url="https://ofqqrryamslxoqkklraw.supabase.co/storage/v1/object/sign/profile-photos-private/"+owner+"/"+owner+".png.hero.png?token=abc.def.xyz"
        assertEquals(url,ownerPortrait(url,owner).toString())
        assertTrue(runCatching{ownerPortrait(url,"other")}.isFailure)
        for(bad in listOf(url.replace("https:","http:"),url.replace("private","public"),url+"#foreign",url.replace(".co/",".co.example.invalid/"),url.replace(".png.hero.png","/bad.png")))
            assertTrue(runCatching{ownerPortrait(bad,owner)}.isFailure)
    }

    @Test fun talentDashboardLoadsRealSessionSources(){
        val fixture=ReadOnly("talent")
        val session=JoblySession(fixture)
        runBlocking{session.login("fixture","local")}
        ui.setContent{AlphaDesignTheme("light",motion=false){JoblyDesk(session){}}}
        ui.waitUntil(10000){ui.onAllNodesWithTag("native-talent-direct").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithTag("native-talent-direct").assertIsDisplayed()
        ui.waitUntil(10000){listOf("/profile","/jobs?page=1&limit=20","/applications").all{it in fixture.requests}}
        ui.onNodeWithText("QA",substring=true).assertExists()
    }

    @Test fun homeSearchRequestsAllJobsAndResetsPreviousPage(){
        val fixture=ReadOnly("talent")
        val session=JoblySession(fixture)
        runBlocking{session.login("fixture","local")}
        session.positions[Desk.JOBS]=Triple(4,"stale filter","closed")
        session.listOffsets[Desk.JOBS]=10 to 12
        var top=0
        var bottom=0
        ui.setContent{
            val safe=WindowInsets.safeDrawing
            val density=LocalDensity.current
            SideEffect{
                top=safe.getTop(density)
                bottom=safe.getBottom(density)
            }
            AlphaDesignTheme("light",motion=false){JoblyDesk(session){}}
        }
        ui.waitUntil(10000){"/jobs?page=1&limit=20" in fixture.requests}
        val viewport=ui.onRoot().fetchSemanticsNode().boundsInRoot
        val home=ui.onNodeWithTag("native-talent-direct").assertIsDisplayed().fetchSemanticsNode().boundsInRoot
        assertTrue("Home behind the status bar",home.top>=viewport.top+top-1)
        assertTrue("Tabs behind system navigation",home.bottom<=viewport.bottom-bottom+1)

        ui.onNode(hasSetTextAction()).performScrollTo().performTextReplacement("  Analyste QA  ")
        ui.onNode(hasText("Chercher") or hasText("Search")).performScrollTo().performClick()
        val expected="/jobs?page=1&limit=20&q=Analyste+QA"
        ui.waitUntil(10000){expected in fixture.requests && ui.onAllNodesWithTag("ready/jobs").fetchSemanticsNodes().isNotEmpty()}
        assertEquals(1,fixture.requests.count{it==expected})
        val active=hasText("Recherche active · Analyste QA") or hasText("Active search · Analyste QA")
        ui.onNodeWithTag("ready/jobs").performScrollToNode(active)
        ui.onNode(active).assertIsDisplayed()
        ui.onNodeWithText("stale filter").assertDoesNotExist()
    }

    @Test fun publicPassActionsAreReachableInShortViewportAtDoubleFontScale(){
        val english=mutableStateOf(false)
        val code="JOBLY-MOB-"+"a".repeat(32)
        var retries=0
        var exits=0
        ui.setContent{
            val enlarged=Density(LocalDensity.current.density,fontScale=2f)
            CompositionLocalProvider(LocalDensity provides enlarged){
                AlphaDesignTheme("light",motion=false){
                    Box(Modifier.fillMaxWidth().height(280.dp)){
                        PublicPassDetails("/pass/"+code,PublicPassResult.Valid(2),DeskLanguage(english.value),
                            {retries++},{exits++})
                    }
                }
            }
        }
        fun reach(text:String)=ui.onNodeWithText(text).performScrollTo().assertIsDisplayed()
        reach(code)
        reach("Utilisations restantes · 2")
        reach("Vérifier à nouveau").performClick()
        reach("Retour à JOBLY").performClick()
        ui.runOnIdle{english.value=true}
        reach("Remaining uses · 2")
        reach("Check again").performClick()
        reach("Back to JOBLY").performClick()
        ui.runOnIdle{
            assertEquals(2,retries)
            assertEquals(2,exits)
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
