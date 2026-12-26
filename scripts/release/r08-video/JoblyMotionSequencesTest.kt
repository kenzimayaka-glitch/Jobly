package com.jobly.android

import android.os.SystemClock
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.io.File

/** Private in-memory responses. Reject every operation outside the six recorded journeys. */
private class MovieTransport(val recruiter: Boolean = false) : JoblyTransport {
    val submitted = mutableListOf<String>()
    private fun listing(id: String, title: String) = JSONObject().put("id", id).put("title", title)
        .put("companyName", "Atelier QA").put("source", "recruiter").put("status", "published")
        .put("description", "Mission de test").put("location", "Douala")
    fun session() = JoblySession(this).also { runBlocking { it.login("fixture", "local") } }
    override suspend fun request(path: String, method: String, body: JSONObject?, bearer: String): JSONObject {
        if (method == "POST" && path == "/auth/username/login" && bearer.isEmpty())
            return JSONObject().put("access_token", "fixture")
        check(bearer == "fixture")
        if (method == "GET") return when (path) {
            "/me" -> JSONObject().put("user", JSONObject().put("role", if (recruiter) "recruiter" else "talent")
                .put("authUserId", "person01"))
            "/jobs?page=1&limit=20", Desk.OFFERS.api -> JSONObject().put("jobs", JSONArray()
                .put(listing("offer01","Analyste QA").put("views",0))
                .put(listing("offer02","Autre poste")))
            "/jobs/offer01?source=recruiter" -> JSONObject().put("source","recruiter")
                .put("job", listing("offer01", "Analyste QA"))
            Desk.INBOX.api -> throw JoblyFailure(503)
            "/recruitment360/decisions?applicationId=app52" -> JSONObject("""{"workspace":{
                "application":{"id":"app52","recruitment360Status":"HIRED"},
                "recruitment":{"id":"rec52","currentState":"CLOSED"}}}""")
            "/recruitment360/reports?recruitmentId=rec52&applicationId=app52&candidate=1" -> JSONObject("""{
                "reviews":[{"id":"r52","applicationId":"app52","status":"PENDING","comment":"Commentaire QA",
                "processRating":4,"experienceRating":3,"joblyRating":5,"recommendation":true}]}""")
            "/events/payments/ref64/manual" -> JSONObject("""{"payment":{
                "id":"ref64","status":"PENDING","amount":2500,"currency":"XAF","createdAt":"2026-12-19T09:00:00Z"}}""")
            else -> error("Unexpected synthetic read")
        }
        check(method == "POST" && path == "/jobs/offer01" && !recruiter)
        val data = checkNotNull(body)
        val action = data.getString("action")
        submitted.add(action)
        return when (action) {
            "prepare" -> JSONObject("""{"state":"READY","file":"CV-QA.pdf","version":"2026-12-21T00:00:00Z","revision":"rev1"}""")
            "render" -> JSONObject("""{"state":"RECORDED"}""")
            "apply" -> {
                check(data.getBoolean("consent") && data.getString("revision") == "rev1")
                JSONObject("""{"state":"RECEIVED","reference":"REF-041","submittedAt":"2026-12-25T10:25:00Z","revision":"rev1"}""")
            }
            else -> error("Unexpected synthetic operation")
        }
    }
}

class JoblyMotionSequencesTest {
    @get:Rule val ui = createComposeRule()
    private val files get() = InstrumentationRegistry.getInstrumentation().targetContext.filesDir
    private val language = DeskLanguage(false)
    private fun signal(name: String, ack: String) {
        ui.waitForIdle()
        File(files, name).writeText("ready")
        val deadline = SystemClock.elapsedRealtime() + 40000
        while (!File(files, ack).exists()) {
            check(SystemClock.elapsedRealtime() < deadline) { "No host acknowledgement for $name" }
            SystemClock.sleep(120)
        }
    }
    private fun start() { signal("movieReady", "movieGo"); hold() }
    private fun hold() { ui.waitForIdle(); SystemClock.sleep(1150) }
    private fun end() { hold(); signal("movieDone", "movieStop") }
    private val night = mutableStateOf(false)
    private fun switchTheme(dark: Boolean) {
        ui.runOnIdle { night.value = dark }
        ui.waitForIdle()
    }
    private fun show(content: @Composable () -> Unit) {
        ui.setContent { AlphaDesignTheme(if (night.value) "dark" else "light", motion = true) {
            Surface(Modifier.fillMaxSize()) { Box(Modifier.safeDrawingPadding()) { content() } }
        } }
    }
    private fun visible(label: String): SemanticsNodeInteraction {
        ui.waitUntil(12000) { ui.onAllNodesWithText(label).fetchSemanticsNodes().isNotEmpty() }
        return ui.onNodeWithText(label).performScrollTo().assertIsDisplayed()
    }
    private fun row(page: Desk, label: String): SemanticsNodeInteraction {
        val tag = "ready" + page.route
        ui.waitUntil(12000) { ui.onAllNodes(hasTestTag(tag) and hasScrollToIndexAction()).fetchSemanticsNodes().isNotEmpty() }
        ui.onNodeWithTag(tag).performScrollToNode(hasText(label))
        return ui.onNodeWithText(label).assertIsDisplayed()
    }

    @Test fun welcome() {
        show { JoblyDesk(onExit = {}) }
        ui.onNodeWithTag("desk-user").assertExists()
        if (ui.onAllNodesWithText("English").fetchSemanticsNodes().isNotEmpty()) visible("English").performClick()
        visible("Sign in with your username")
        start()
        ui.onNodeWithTag("native/ecosystem").performScrollTo().performClick()
        ui.onNodeWithText("Recruiter").assertIsDisplayed()
        hold()
        ui.onNodeWithText("Recruiter").performClick()
        ui.onNodeWithTag("native/ecosystem").assertTextContains("Recruiter")
        hold()
        ui.onNodeWithTag("native/pass").performScrollTo().performClick()
        ui.onNodeWithText("View").assertIsDisplayed().assertIsNotEnabled()
        hold()
        ui.onNodeWithText("Back").performClick()
        ui.onNodeWithTag("desk-user").assertExists()
        end()
    }

    @Test fun talent() {
        val dark = mutableStateOf(false)
        val searches = mutableListOf<String>()
        val pages = mutableListOf<String>()
        ui.setContent {
            AlphaDesignTheme(if (dark.value) "dark" else "light", motion = true) {
                Surface(Modifier.fillMaxSize()) {
                    NativeTalentHomeScreen(NativeTalentHomeData(firstName="Sam", offers=3, applications=1,
                        completion=87, recommendations=listOf(NativeTalentOffer("job01","recruiter","Analyste","Atelier","Douala",93))),
                        "fr", { pages.add(it) }, { searches.add(it) }, {}, modifier = Modifier.safeDrawingPadding())
                }
            }
        }
        ui.onNodeWithContentDescription("Candidatures").assertIsDisplayed()
        start()
        ui.runOnIdle { dark.value = true }
        hold()
        ui.onNode(hasSetTextAction()).performScrollTo().performTextReplacement("Douala")
        visible("Chercher").performClick()
        ui.runOnIdle { assertEquals(listOf("Douala"), searches) }
        hold()
        visible("Analyste").assertTextContains("93%").performClick()
        ui.runOnIdle { assertEquals(listOf("/jobs/job01?source=recruiter"), pages) }
        end()
    }

    @Test fun application() {
        val transport = MovieTransport()
        val session = transport.session()
        show { DeskContent(session, language, Desk.JOBS, {}, { error("Expired") }) }
        row(Desk.JOBS, "Analyste QA")
        start()
        row(Desk.JOBS, "Analyste QA").performClick()
        visible("Atelier QA")
        hold()
        switchTheme(true)
        visible("Atelier QA")
        hold()
        switchTheme(false)
        visible("CV · CV-QA.pdf · " + deskLocalDate("2026-12-21T00:00:00Z", language, showTime = false))
        visible("Ce PDF sera envoyé au recruteur de cette offre.")
        assertFalse("apply" in transport.submitted)
        val button = ui.onNodeWithTag("desk-apply").performScrollTo().assertIsDisplayed().assertIsEnabled()
        hold()
        button.performClick()
        visible("Candidature reçue · REF-041 · " + deskLocalDate("2026-12-25T10:25:00Z", language))
        assertEquals(listOf("prepare", "render", "apply"), transport.submitted)
        end()
    }

    @Test fun recruiter() {
        val session = MovieTransport(true).session()
        show { DeskContent(session, language, Desk.OFFERS, {}, { error("Expired") }) }
        row(Desk.OFFERS, "Vues · 0")
        start()
        row(Desk.OFFERS, "Vues · 0").performClick()
        visible("Candidatures · Indisponible")
        hold()
        switchTheme(true)
        visible("Vues · 0")
        hold()
        switchTheme(false)
        visible("Retour à la liste").performClick()
        row(Desk.OFFERS, "Vues · Indisponible")
        hold()
        row(Desk.OFFERS, "Vues · Indisponible").performClick()
        visible("Vues · Indisponible")
        ui.onNodeWithText("Vues · 0").assertDoesNotExist()
        end()
    }

    @Test fun review() {
        val session = MovieTransport().session()
        val record = JSONObject().put("id", "app52")
        show { Column(Modifier.verticalScroll(rememberScrollState())) {
            RecruitmentFile(language, session, record) { error("Expired") }
        } }
        visible("Consulter le dossier 360")
        start()
        visible("Consulter le dossier 360").performClick()
        visible("Avis de clôture")
        visible("Commentaire QA")
        hold()
        visible("Modifier mon avis").performClick()
        visible("Processus · 4/5")
        visible("Expérience · 3/5")
        hold()
        switchTheme(true)
        visible("Jobly · 5/5")
        ui.onNode(hasSetTextAction()).assertTextContains("Commentaire QA")
        visible("Envoyer mon avis").assertIsEnabled()
        hold()
        switchTheme(false)
        ui.onNode(hasSetTextAction()).assertTextContains("Commentaire QA")
        visible("Envoyer mon avis").assertIsEnabled()
        end()
    }

    @Test fun payment() {
        val session = MovieTransport().session()
        val data = JSONObject()
        show { Column(Modifier.verticalScroll(rememberScrollState())) {
            DirectTools(Desk.PUBLISH, data, language, session, {}, { error("Expired") })
        } }
        visible("Créer").assertIsNotEnabled()
        start()
        visible("Retrouver un paiement").performClick()
        visible("Consulter").assertIsNotEnabled()
        hold()
        ui.onNode(hasSetTextAction()).performTextReplacement("ref64")
        visible("Consulter").assertIsEnabled().performClick()
        visible("2500 · XAF")
        visible("En attente")
        visible(deskLocalDate("2026-12-19T09:00:00Z", language, showTime = false))
        hold()
        switchTheme(true)
        visible("2500 · XAF")
        visible("En attente")
        hold()
        switchTheme(false)
        visible("Revenir au formulaire").performClick()
        visible("Créer").assertIsNotEnabled()
        ui.onNodeWithText("2500 · XAF").assertDoesNotExist()
        end()
    }
}
