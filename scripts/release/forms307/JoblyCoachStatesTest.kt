package com.jobly.android

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Surface
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.net.UnknownHostException
import java.util.concurrent.CopyOnWriteArrayList

/** UI and request contract only. The transport cannot call an AI provider. */
class JoblyCoachStatesTest {
    @get:Rule val ui = createComposeRule()

    private class CoachFixture : JoblyTransport {
        val gate = CompletableDeferred<Unit>()
        val attempts = CopyOnWriteArrayList<Pair<String, JSONObject>>()
        override suspend fun request(path: String, method: String, body: JSONObject?, bearer: String): JSONObject {
            if (path == "/auth/username/login") return JSONObject().put("access_token", "local")
            check(bearer == "local")
            if (path == "/me") return JSONObject().put("user", JSONObject()
                .put("role", "talent").put("authUserId", "coach01"))
            check(method == "POST")
            attempts.add(path to JSONObject(requireNotNull(body).toString()))
            return when (attempts.size) {
                1 -> { gate.await(); throw UnknownHostException() }
                2 -> throw JoblyFailure(403)
                3 -> JSONObject().put("ok", true).put("operation", path.removePrefix("/ai/"))
                    .put("output", "Réponse de recette locale").put("remaining", "7")
                else -> error("Unconfirmed extra request")
            }
        }
    }

    private fun scenario(page: Desk, id: String, operation: String, first: String, second: String) {
        val net = CoachFixture()
        val session = JoblySession(net)
        runBlocking { session.login("fixture", "local") }
        val mounted = mutableStateOf(true)
        val lang = DeskLanguage(false)
        val button = "Demander à J’IA"
        val response = "Réponse de recette locale"
        ui.setContent {
            AlphaDesignTheme("light", motion = false) {
                Surface(Modifier.fillMaxSize()) {
                    if (mounted.value) DeskContent(session, lang, page, {}, { error("Session expired") })
                }
            }
        }
        fun show(text: String) {
            ui.waitUntil(15000) {
                ui.onAllNodesWithText(text, substring = true).fetchSemanticsNodes().isNotEmpty()
            }
            ui.onNodeWithText(text, substring = true).performScrollTo().assertIsDisplayed()
        }
        fun capture(suffix: String) {
            ui.waitForIdle()
            saveFrame016(id + "-coach-" + suffix)
        }
        fun submit(number: Int) {
            ui.onNodeWithText(button).performScrollTo().assertIsEnabled().performClick()
            ui.onNodeWithText("Confirmer").assertIsDisplayed()
            assertEquals(number - 1, net.attempts.size)
            ui.onNodeWithText("Confirmer").performClick()
            ui.waitUntil(15000) { net.attempts.size == number }
            val (path, payload) = net.attempts.last()
            assertEquals("/ai/" + operation, path)
            when (page) {
                Desk.INTERVIEW -> {
                    assertEquals(first, payload.getString("role"))
                    assertEquals(second, payload.getString("answer"))
                    assertEquals("MEDIUM", payload.getString("difficulty"))
                }
                Desk.LEARN -> {
                    assertEquals(first, payload.getString("goal"))
                    assertEquals(second, payload.getString("timePerWeek"))
                }
                Desk.HELPER -> {
                    assertTrue(payload.getString("jobDescription").endsWith(first))
                    assertEquals(second, payload.getString("jobTitle"))
                }
                else -> {
                    assertEquals(first, payload.getString("jobTitle"))
                    assertEquals(second, payload.getString("jobDescription"))
                }
            }
        }
        ui.waitUntil(15000) { ui.onAllNodes(hasSetTextAction()).fetchSemanticsNodes().size == 2 }
        ui.onNodeWithText(button).assertIsNotEnabled()
        ui.onAllNodes(hasSetTextAction())[0].performScrollTo().performTextReplacement(first)
        val field = ui.onAllNodes(hasSetTextAction())[1]
        if (page == Desk.SHARE_JOB) {
            field.performScrollTo().performTextReplacement("http://example.invalid/posting")
            ui.onNodeWithText(button).assertIsNotEnabled()
            assertTrue(net.attempts.isEmpty())
        }
        field.performScrollTo().performTextReplacement(second)
        ui.onNodeWithText(button).performScrollTo().performClick()
        ui.onNodeWithText("Annuler").performClick()
        assertTrue(net.attempts.isEmpty())
        try {
            submit(1)
            ui.onNodeWithText(button).performScrollTo().assertIsNotEnabled()
            capture("pending")
        } finally {
            net.gate.complete(Unit)
        }
        show("Réponse indisponible. Vérifiez votre connexion.")
        capture("offline")
        submit(2)
        show("Accès refusé. Vérifiez vos droits et votre activation.")
        capture("denied")
        submit(3)
        show(response)
        ui.onNodeWithText("Crédits restants · 7", substring = true).assertExists()
        capture("recovered")
        if (page == Desk.INTERVIEW || page == Desk.LEARN) {
            ui.runOnIdle { mounted.value = false }
            ui.waitForIdle()
            ui.runOnIdle { mounted.value = true }
            show(response)
            capture("session")
            ui.onNodeWithText("Recommencer").performScrollTo().performClick()
            ui.onNodeWithText(response, substring = true).assertDoesNotExist()
            ui.onNodeWithText(button).assertIsNotEnabled()
        }
        assertEquals(3, net.attempts.size)
    }

    @Test fun applicationCoach() = scenario(Desk.WRITER, "J-020", "APPLICATION_COPILOT", "Analyste", "Études de marché")
    @Test fun interviewCoach() = scenario(Desk.INTERVIEW, "J-022", "INTERVIEW", "Analyste", "Je vérifie les données")
    @Test fun learningCoach() = scenario(Desk.LEARN, "J-023", "LEARNING", "Apprendre SQL", "Trois heures")
    @Test fun formCoach() = scenario(Desk.HELPER, "J-068", "APPLICATION_COPILOT", "Quelle méthode utilisez-vous ?", "Analyste")
    @Test fun postingCoach() = scenario(Desk.SHARE_JOB, "J-070", "APPLICATION_COPILOT", "Analyste", "Études de marché")
}
