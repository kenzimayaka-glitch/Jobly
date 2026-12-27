package com.jobly.android

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Surface
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

/** Scripted Android clients only. All identities and records are synthetic. */
class JoblyProfileStatesTest {
    @get:Rule val ui = createComposeRule()
    private var opened: Desk? = null
    private val populated = mutableStateOf(false)
    @Volatile private var saved = ""

    private inner class Local(val page: Desk) : JoblyTransport {
        val role = if (page == Desk.ATS) "recruiter" else "talent"
        override suspend fun request(path: String, method: String, body: JSONObject?, bearer: String): JSONObject {
            val reply = JSONObject()
            if (path == "/auth/username/login") return reply.put("access_token", "local")
            check(bearer == "local")
            if (path == "/me") return reply.put("user", JSONObject().put("role", role).put("authUserId", "demo01"))
            if (method != "GET") {
                val data = requireNotNull(body)
                when (page) {
                    Desk.MATCH -> {
                        check(path == "/opportunities" && method == "POST")
                        check(data.getString("jobId") == "job01" && data.getString("source") == "discovery")
                        saved = data.getString("feedback")
                    }
                    Desk.ATS -> {
                        check(path == "/recruiter/applications/file01" && method == "PATCH")
                        saved = data.getString("status")
                        reply.put("application", JSONObject().put("id", "file01").put("status", saved))
                    }
                    Desk.PROFILE -> {
                        check(path == "/profile" && method == "PUT" && data.getString("section") == "profil")
                        saved = data.getString("headline")
                    }
                    else -> error("Unexpected write")
                }
                return reply.put("ok", true)
            }
            if (path != page.api) throw JoblyFailure(404)
            val profile = JSONObject()
            val full = populated.value
            if (full) profile.put("headline", saved.ifBlank { "Analyste de données" })
                .put("location", "Douala").put("summary", "Études et tableaux de bord")
            fun rows(obj: JSONObject) = JSONArray().also { if (full) it.put(obj) }
            return when (page) {
                Desk.CV, Desk.PROFILE -> reply.put("profile", profile)
                    .put("user", JSONObject().put("displayName", "Camille Demo"))
                    .put("experiences", rows(JSONObject().put("title", "Analyste").put("company", "Atelier Atlas")))
                    .put("education", rows(JSONObject().put("degree", "Master statistique")))
                    .put("skills", rows(JSONObject().put("name", "SQL").put("level", "Avancé")))
                Desk.MATCH -> reply.put("opportunities", rows(JSONObject().put("id", "job01")
                    .put("title", "Chargé des études").put("matchPercent", 91).put("location", "Douala")
                    .put("description", "Pilotage des études").put("source", "discovery")))
                Desk.ATS -> reply.put("applications", rows(JSONObject().put("id", "file01")
                    .put("candidateName", "Camille Demo").put("jobTitle", "Chargé des études")
                    .put("location", "Douala").put("status", saved.ifBlank { "SUBMITTED" })))
                else -> error("Unexpected desk")
            }
        }
    }

    private fun ready(page: Desk) {
        ui.waitUntil(15000) { ui.onAllNodesWithTag("ready" + page.route).fetchSemanticsNodes().isNotEmpty() }
        ui.waitForIdle()
    }

    private fun mount(page: Desk, id: String, empty: String) {
        val session = JoblySession(Local(page))
        runBlocking { session.login("fixture", "local") }
        val mounted = mutableStateOf(true)
        ui.setContent {
            AlphaDesignTheme("light", motion = false) {
                Surface(Modifier.fillMaxSize()) {
                    if (mounted.value) key(populated.value) {
                        DeskContent(session, DeskLanguage(false), page, { opened = it }, { error("Expired") })
                    }
                }
            }
        }
        ready(page)
        ui.onAllNodesWithText(empty, useUnmergedTree = true)[0].assertExists()
        saveFrame016(id + "-empty-fr")
        ui.runOnIdle { mounted.value = false }
        ui.waitForIdle()
        ui.runOnIdle { populated.value = true; mounted.value = true }
        ready(page)
    }

    private fun frame(name: String) {
        ui.waitForIdle()
        saveFrame016(name)
    }

    private fun expectWrite(value: String) {
        ui.waitUntil(15000) { saved.isNotBlank() }
        assertEquals(value, saved)
    }

    @Test fun cvSectionsAndProfileLink() {
        mount(Desk.CV, "J-055", "Aucun élément")
        ui.onNodeWithText("Analyste · Atelier Atlas").assertExists()
        ui.onNodeWithText("Master statistique").assertExists()
        ui.onNodeWithText("SQL · Avancé").performScrollTo().assertIsDisplayed()
        frame("J-055-sections-fr")
        ui.onNodeWithText("Profil professionnel").performScrollTo().performClick()
        ui.runOnIdle { assertEquals(Desk.PROFILE, opened) }
    }

    @Test fun editTalentProfile() {
        mount(Desk.PROFILE, "J-116", "Modifier le profil")
        ui.onNodeWithText("Analyste de données").assertExists()
        frame("J-116-profile-fr")
        ui.onNodeWithText("Modifier le profil").performScrollTo().performClick()
        ui.onAllNodes(hasSetTextAction())[0].performScrollTo().performTextReplacement("Analyste senior")
        frame("J-116-edit-fr")
        ui.onNodeWithText("Enregistrer").performScrollTo().performClick()
        expectWrite("Analyste senior")
    }

    @Test fun matchAndFeedback() {
        mount(Desk.MATCH, "J-082", "Aucun résultat.")
        ui.onNodeWithText("Compatibilité · 91 %").performScrollTo().assertIsDisplayed()
        frame("J-082-match-fr")
        ui.onNodeWithText("Chargé des études").performClick()
        ui.onNodeWithText("Pilotage des études").assertExists()
        frame("J-082-detail-fr")
        ui.onNodeWithText("Ce poste m’intéresse").performScrollTo().performClick()
        expectWrite("INTERESTED")
    }

    @Test fun atsReviewAndDecision() {
        mount(Desk.ATS, "J-097", "Les candidatures reçues apparaîtront ici.")
        ui.onNodeWithText("Camille Demo").performScrollTo().assertIsDisplayed()
        frame("J-097-board-fr")
        ui.onNodeWithText("Camille Demo").performClick()
        ui.onNodeWithText("Référence · file01").assertExists()
        ui.onNodeWithText("Entretien").performScrollTo().performClick()
        ui.onNodeWithText("Confirmer").assertExists()
        frame("J-097-decision-fr")
        ui.onNodeWithText("Confirmer").performClick()
        expectWrite("INTERVIEW")
    }
}
