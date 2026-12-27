package com.jobly.android

import androidx.activity.BackEventCompat
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class JoblyResumeGestureTest {
    @get:Rule val ui = createAndroidComposeRule<ComponentActivity>()

    private class Files : JoblyTransport {
        var reads = 0
        private fun row(id: String, title: String, status: String) =
            JSONObject().put("id", id).put("status", status).put(
                "job", JSONObject().put("title", title).put("companyName", "Atelier")
            )

        override suspend fun request(path: String, method: String, body: JSONObject?, bearer: String): JSONObject {
            if (path == "/auth/username/login") return JSONObject().put("access_token", "fixture")
            check(method == "GET" && bearer == "fixture")
            if (path == "/me") return JSONObject().put(
                "user", JSONObject().put("role", "talent").put("authUserId", "fixture")
            )
            check(path == Desk.FILES.api)
            reads++
            return JSONObject().put("applications", JSONArray()
                .put(row("offer1", "Énergie solaire", "OPEN"))
                .put(row("offer2", "Énergie marine", "CLOSED"))
                .put(row("offer3", "Transport", "OPEN")))
        }
    }

    private val fixture = Files()
    private val session = JoblySession(fixture)
    private val mounted = mutableStateOf(true)
    private var parentReturns = 0
    private val list = "ready" + Desk.FILES.route
    private val count = "Results on this page · 1 / 3"

    private fun openFilteredList() {
        runBlocking { session.login("fixture", "local") }
        val language = DeskLanguage(true)
        ui.setContent {
            AlphaDesignTheme("light", motion = false) {
                BackHandler { parentReturns++ }
                if (mounted.value) DeskContent(session, language, Desk.FILES, { error("Unexpected route") }) {
                    error("Unexpected expiry")
                }
            }
        }
        ui.onNodeWithTag(list).performScrollToNode(hasSetTextAction())
        ui.onNode(hasSetTextAction()).performTextReplacement("energie")
        ui.runOnIdle { ui.activity.currentFocus?.clearFocus() }
        val chip = hasText("Open") and (isToggleable() or isSelectable())
        ui.onNodeWithTag(list).performScrollToNode(chip)
        ui.onNode(chip).performClick()
        checkFilteredList()
    }

    private fun checkFilteredList() {
        ui.onNodeWithTag(list).performScrollToNode(hasText(count))
        ui.onNodeWithText(count).assertExists()
        ui.onNode(hasSetTextAction()).assertTextContains("energie")
        ui.onNode(hasText("Open") and (isToggleable() or isSelectable())).assert(isOn() or isSelected())
    }

    @Test fun cancelledThenCommittedBackKeepsSearchAndStatus() {
        openFilteredList()
        ui.onNodeWithTag(list).performScrollToNode(hasText("Énergie solaire"))
        ui.onNodeWithText("Énergie solaire").performClick()
        ui.onNodeWithText("Reference · offer1").assertExists()
        // Exercise AndroidX's back dispatcher without requiring the emulator's edge gesture mode.
        ui.runOnIdle {
            val dispatcher = ui.activity.onBackPressedDispatcher
            dispatcher.dispatchOnBackStarted(BackEventCompat(0f, 120f, 0f, BackEventCompat.EDGE_LEFT))
            dispatcher.dispatchOnBackProgressed(BackEventCompat(130f, 120f, 0.5f, BackEventCompat.EDGE_LEFT))
            dispatcher.dispatchOnBackCancelled()
        }
        ui.onNodeWithText("Reference · offer1").assertExists()
        ui.runOnIdle { ui.activity.onBackPressedDispatcher.onBackPressed() }
        ui.onNodeWithText("Back to list").assertDoesNotExist()
        checkFilteredList()
        ui.runOnIdle {
            assertEquals(0, parentReturns)
            assertEquals(1, fixture.reads)
            ui.activity.onBackPressedDispatcher.onBackPressed()
            assertEquals(1, parentReturns)
        }
    }

    @Test fun remountRestoresFiltersOnlyInsideCurrentSession() {
        openFilteredList()
        ui.runOnIdle { mounted.value = false }
        ui.onNodeWithTag(list).assertDoesNotExist()
        ui.runOnIdle { mounted.value = true }
        checkFilteredList()
        ui.runOnIdle {
            assertEquals(2, fixture.reads)
            mounted.value = false
        }
        ui.onNodeWithTag(list).assertDoesNotExist()
        runBlocking { session.login("fixture", "local") }
        ui.runOnIdle { mounted.value = true }
        ui.onNodeWithTag(list).performScrollToNode(hasSetTextAction())
        ui.onNodeWithText("Clear search and filters").assertDoesNotExist()
        ui.onNode(hasText("All") and (isToggleable() or isSelectable())).assert(isOn() or isSelected())
        ui.runOnIdle { assertEquals(3, fixture.reads) }
    }
}
