package com.jobly.android

import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.CompletableDeferred
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.io.IOException
import java.util.concurrent.atomic.AtomicInteger

class JoblyAccessStatesTest {
    @get:Rule val ui = createComposeRule()

    private class AccessFixture : JoblyTransport {
        val firstLogin = CompletableDeferred<Unit>()
        val firstList = CompletableDeferred<Unit>()
        val signIns = AtomicInteger()
        val lists = AtomicInteger()
        override suspend fun request(path:String, method:String, body:JSONObject?, bearer:String):JSONObject {
            if(path == "/auth/username/login") {
                check(method == "POST" && bearer.isEmpty())
                if(signIns.incrementAndGet() == 1) {
                    firstLogin.await()
                    throw IOException()
                }
                return JSONObject().put("access_token","fixture")
            }
            check(method == "GET" && bearer == "fixture")
            return when(path) {
                "/me" -> JSONObject().put("user",JSONObject().put("role","talent")
                    .put("authUserId","test307").put("firstName","Test"))
                Desk.INSTITUTE.api -> JSONObject().put("institutions",JSONArray())
                Desk.FILES.api -> JSONObject().put("applications",JSONArray())
                Desk.PROFILE.api -> JSONObject().put("profile",JSONObject())
                "/jobs?page=1&limit=20" -> {
                    if(lists.incrementAndGet() == 1) {
                        firstList.await()
                        throw IOException()
                    }
                    val job = JSONObject().put("id","qa307").put("title","Technicien solaire")
                        .put("source","recruiter").put("companyName","Atelier").put("location","Douala")
                    JSONObject().put("totalAvailable",1).put("jobs",JSONArray().put(job))
                }
                else -> error("Unexpected read")
            }
        }
    }

    private val fixture = AccessFixture()
    private val session = JoblySession(fixture)
    private fun frame(key:String) { ui.waitForIdle(); saveFrame016(key) }
    private fun text(value:String) = ui.onNodeWithText(value)
    private fun tag(value:String) = ui.onNodeWithTag(value)
    private fun see(value:String) {
        ui.waitUntil(15000) { ui.onAllNodesWithText(value).fetchSemanticsNodes().isNotEmpty() }
        text(value).performScrollTo().assertIsDisplayed()
    }
    private fun blankSecret() {
        assertTrue(tag("desk-password").fetchSemanticsNode().config[SemanticsProperties.EditableText].text.isEmpty())
        text("Sign in").assertIsNotEnabled()
    }
    private fun submit() {
        tag("desk-password").performScrollTo().performTextReplacement("Fixture-307")
        tag("terms-accept").performScrollTo().performClick()
        text("Sign in").performScrollTo().assertIsEnabled().performClick()
    }

    private fun interruptedSignIn(id:String, space:String?) {
        ui.setContent { AlphaDesignTheme("light",motion=false) { JoblyDesk(session) {} } }
        if(ui.onAllNodesWithText("English").fetchSemanticsNodes().isNotEmpty())
            text("English").performScrollTo().performClick()
        tag("desk-user").performScrollTo().performTextReplacement("fixture")
        if(space!=null) {
            tag("desk-password").performScrollTo().performTextReplacement("Temporary-307")
            tag("native/ecosystem").performScrollTo().performClick()
            text(space).performClick()
            tag("native/ecosystem").assertTextContains(space)
            blankSecret()
        }
        submit()
        try {
            see("Signing in…")
            text("Signing in…").assertIsNotEnabled()
            tag("native/ecosystem").assertIsNotEnabled()
            tag("native/join").assertIsNotEnabled()
            frame(id+"-waiting")
        } finally { fixture.firstLogin.complete(Unit) }
        see("No response available. Check your connection.")
        blankSecret()
        assertEquals(1,fixture.signIns.get())
        assertTrue(session.role.isEmpty())
        frame(id+"-offline")
        submit()
        if(space!=null) {
            see("Access denied. Check permissions and activation.")
            blankSecret()
            assertTrue(session.role.isEmpty())
            assertTrue(session.owner.isEmpty())
            assertFalse(session.institutionOnly)
            assertEquals(0,fixture.lists.get())
            tag("native-talent-direct").assertDoesNotExist()
            frame(id+"-role-denied")
            tag("native/ecosystem").performScrollTo().performClick()
            text("Talent").performClick()
            tag("native/ecosystem").assertTextContains("Talent")
            blankSecret()
            frame(id+"-switch")
        }
        assertEquals(2,fixture.signIns.get())
    }

    @Test fun j060RecruiterRetry() = interruptedSignIn("J-060","Recruiter")
    @Test fun j065InstitutionRetry() = interruptedSignIn("J-065","Institution")
    @Test fun j086PartnerRetry() = interruptedSignIn("J-086","Partner")

    @Test fun j084SignInThenJ057RetryJobs() {
        try {
            interruptedSignIn("J-084",null)
            see("Loading…")
            tag("native-talent-direct").assertIsDisplayed()
            assertEquals("talent",session.role)
            frame("J-057-list-waiting")
        } finally { fixture.firstList.complete(Unit) }
        see("Recommendations unavailable")
        text("Technicien solaire").assertDoesNotExist()
        see("Try again")
        frame("J-057-list-offline")
        text("Try again").assertIsEnabled().performClick()
        see("Technicien solaire")
        text("Recommendations unavailable").assertDoesNotExist()
        assertEquals(2,fixture.lists.get())
        assertEquals(2,fixture.signIns.get())
        frame("J-057-list-recovered")
    }
}
