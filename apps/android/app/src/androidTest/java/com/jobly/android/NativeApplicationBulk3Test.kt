package com.jobly.android

import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeApplicationBulk3Test {
    @get:Rule val compose = createComposeRule()

    @Test fun cancelDoesNotPublishAndOnlyConfirmedReadbackChangesTimeline() {
        val template = JSONObject("""{"id":"fixture-1","title":"Fixture Engineer","status":"SUBMITTED","statusSource":"CANDIDATE","submittedAt":"2026-12-20T12:00:00.000Z"}""")
        val snapshot = mutableStateOf(requireNotNull(NativeApplicationTimelineContract.parse(template)))
        val visible = mutableStateOf(true)
        val calls = mutableListOf<Pair<String, String>>()
        compose.setContent {
            AlphaDesignTheme("light") {
                if (visible.value) NativeApplicationTimelineScreen(snapshot.value, "en", {}, onAction = { action, value ->
                    calls += action to value
                })
            }
        }
        val list = compose.onNodeWithTag("native-application-timeline")
        fun open() {
            list.performScrollToNode(hasText("Record result"))
            compose.onNodeWithText("Record result").performClick()
        }
        fun selectRefusal() {
            compose.onAllNodes(isSelectable())[1].performClick()
            compose.onNode(isToggleable()).performClick()
        }
        open()
        compose.onNodeWithText("Save").assertIsNotEnabled()
        selectRefusal()
        compose.onNodeWithText("Cancel").performClick()
        compose.runOnIdle { assertTrue(calls.isEmpty()) }

        open()
        compose.onNodeWithText("Save").assertIsNotEnabled()
        selectRefusal()
        compose.onNodeWithText("Save").assertIsEnabled().performClick()
        compose.runOnIdle { assertEquals(listOf("timelineDecision" to "REJECTED"), calls) }
        list.performScrollToNode(hasText("Submitted"))
        check(compose.onAllNodesWithText("Submitted", substring = false).fetchSemanticsNodes().isNotEmpty()) { "Expected exact timeline text: Submitted" }

        // Simulate interruption by disposing the screen before authoritative readback.
        compose.runOnIdle { visible.value = false }
        list.assertDoesNotExist()
        compose.runOnIdle { visible.value = true }
        list.performScrollToNode(hasText("Submitted"))
        check(compose.onAllNodesWithText("Submitted", substring = false).fetchSemanticsNodes().isNotEmpty())
        compose.runOnIdle { assertEquals(listOf("timelineDecision" to "REJECTED"), calls) }

        val authoritative = JSONObject(template.toString()).put("status", "REJECTED").put("statusSource", "RECRUITER")
        val result = requireNotNull(NativeApplicationTimelineContract.parse(authoritative))
        assertFalse(NativeApplicationTimelineContract.permits(result, "timelineDecision", "OFFER"))
        assertFalse(NativeApplicationTimelineContract.permits(
            requireNotNull(NativeApplicationTimelineContract.parse(JSONObject(template.toString()).put("statusSource", "RECRUITER"))),
            "timelineDecision", "OFFER"))
        compose.runOnIdle { snapshot.value = result }
        list.performScrollToNode(hasText("Rejected"))
        check(compose.onAllNodesWithText("Rejected", substring = false).fetchSemanticsNodes().isNotEmpty()) { "Expected exact timeline text: Rejected" }
        compose.onNodeWithText("Record result").assertDoesNotExist()
        assertEquals(listOf("timelineDecision" to "REJECTED"), calls)
    }

    @Test fun onlyEligibleExistingReviewCanSubmit() {
        val review = NativeApplicationReviewData("fixture-1", "Fixture Engineer", null, "USER_REVIEW", "EMAIL", true, true, true)
        val editor = NativeApplicationEditorData(review, "Fixture letter", "Fixture CV", "qa@example.test", "Fixture", true)
        assertTrue(NativeApplicationEditorContract.canConfirm(editor, editor.letter))
        assertFalse(NativeApplicationEditorContract.canConfirm(editor.copy(eligible = false), editor.letter))
        assertFalse(NativeApplicationEditorContract.canConfirm(editor.copy(review = review.copy(status = "SUBMITTED")), editor.letter))
        assertFalse(NativeApplicationEditorContract.canConfirm(editor.copy(review = review.copy(hasRecipient = false)), editor.letter))
        assertFalse(NativeApplicationEditorContract.canConfirm(editor, " "))
    }
}
