package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Surface
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

/** Actual Compose forms, JoblySession and JoblyApi. Only the handoff to a disposable
 * GoTrue identity is a fixture. All offer requests use HTTPS and the repository routes. */
class RecruiterPublicationWireTest {
    @get:Rule val ui = createComposeRule()
    private val session = JoblySession()
    private val first = "Mission QA"
    private val revised = "Mission design QA"

    private fun waitFor(matcher: SemanticsMatcher) {
        ui.waitUntil(18000) { ui.onAllNodes(matcher).fetchSemanticsNodes().isNotEmpty() }
    }
    private fun entry(label: String): SemanticsNodeInteraction {
        val list = hasTestTag("ready" + Desk.OFFERS.route) and hasScrollToIndexAction()
        waitFor(list)
        ui.onNode(list).performScrollToNode(hasText(label))
        return ui.onNodeWithText(label).assertIsDisplayed()
    }
    private fun visible(label: String): SemanticsNodeInteraction {
        waitFor(hasText(label))
        return ui.onNodeWithText(label).performScrollTo().assertIsDisplayed()
    }
    private fun confirm(label: String, accept: Boolean) {
        visible(label).assertIsEnabled().performClick()
        val button = hasText(if (accept) label else "Cancel") and hasAnyAncestor(isDialog())
        waitFor(button)
        ui.onNode(button).assertIsDisplayed().assertIsEnabled().performClick()
        ui.waitForIdle()
    }
    private fun fill(index: Int, value: String) {
        val field = ui.onAllNodes(hasSetTextAction())[index].performScrollTo()
        field.performTextReplacement(value)
        field.assertTextContains(value)
    }
    private fun readOffer(id: String, status: String, expectedTitle: String = revised) {
        val row = runBlocking { session.call("/recruiter/jobs/"+id).getJSONObject("job") }
        assertEquals(id, row.field("id"))
        assertEquals(status, row.field("status"))
        assertEquals(expectedTitle, row.field("title"))
        assertEquals("Atelier QA", row.field("companyName"))
        assertEquals("Douala", row.field("location"))
        assertEquals("CM", row.field("countryCode"))
        assertEquals("LOCAL", row.field("distributionScope"))
        assertTrue(acceptsJoblyPdf(row))
    }
    private fun assertDenied(call: suspend () -> Unit) {
        try { runBlocking { call() }; fail("Other recruiter unexpectedly authorized") }
        catch (e: JoblyFailure) { assertEquals(404, e.status) }
    }

    @Test fun nativeRecruiterPublishesAndCloses() {
        check(BuildConfig.DEBUG && BuildConfig.JOBLY_BASE_URL == "https://127.0.0.1:18777")
        val context = runBlocking { JoblyApi.request("/qa/context","GET",null,"") }
        runBlocking { session.login("fixture", context.getString("ticket"), "recruiter") }
        assertEquals("recruiter", session.role)
        val page = mutableStateOf(Desk.OFFERS)
        ui.setContent {
            AlphaDesignTheme("light", motion=false) {
                Surface(Modifier.fillMaxSize()) {
                    Box(Modifier.safeDrawingPadding()) {
                        key(page.value) {
                            DeskContent(session, DeskLanguage(true), page.value,
                                { page.value = it }, { error("Expired fixture session") })
                        }
                    }
                }
            }
        }
        entry("No results.")
        entry("Create job").performClick()
        visible("Save draft").assertIsNotEnabled()
        fill(0, first)
        fill(1, "Douala")
        fill(2, "Maquette de recette")
        ui.onNodeWithTag("jobly-cv-only").performScrollTo().assertIsOff().performClick().assertIsOn()
        visible("Save draft").assertIsEnabled().performClick()
        entry(first)
        entry("Views · 0")
        val id = runBlocking { session.call("/recruiter/jobs").rows("jobs").single().getString("id") }
        readOffer(id,"draft",first)
        val stranger = context.getString("stranger")
        val path = "/recruiter/jobs/"+id
        assertDenied { JoblyApi.request(path,"GET",null,stranger) }
        assertDenied { JoblyApi.request(path,"PATCH",JSONObject().put("status","published"),stranger) }
        readOffer(id,"draft",first)

        entry(first).performClick()
        visible("One-click application · PDF CV only")
        fill(0,revised)
        visible("Save changes").performClick()
        entry(revised)
        readOffer(id,"draft")
        entry(revised).performClick()
        confirm("Publish job", false)
        readOffer(id,"draft")
        confirm("Publish job", true)
        entry("Views · 0")
        readOffer(id,"published")

        // One qualified view is needed only to observe the recruiter refresh.
        // No application is submitted and the other VUE/APPLY scenarios are not run.
        val visitor = context.getString("token")
        fun payload(action: String) = JSONObject().put("source","recruiter")
            .put("owner",context.getString("owner")).put("action",action)
        fun visit(body: JSONObject) = runBlocking { JoblyApi.request("/jobs/"+id,"POST",body,visitor) }
        val prepared = visit(payload("prepare"))
        assertEquals("READY",prepared.getString("state"))
        val rendered = visit(payload("render").put("revision",prepared.getString("revision")).put("rendered",true))
        assertEquals("RECORDED",rendered.getString("state"))
        entry("Refresh").performClick()
        waitFor(hasText("Views · 1"))
        entry("Views · 1")
        entry("Applications · 0")
        entry(revised).performClick()
        visible("Views · 1")
        confirm("Close job",false)
        readOffer(id,"published")
        confirm("Close job",true)
        entry("Views · 1")
        readOffer(id,"closed")
        assertEquals("CLOSED",visit(payload("prepare")).getString("state"))
        entry(revised).performClick()
        confirm("Publish job",true)
        entry("Views · 1")
        readOffer(id,"published")
        entry(revised).performClick()
        confirm("Close job",true)
        entry("Views · 1")
        readOffer(id,"closed")
        session.close()
        assertTrue(session.recent.isEmpty())
    }
}
