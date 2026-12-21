package com.jobly.android

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.onNode
import androidx.compose.ui.test.performTextReplacement
import kotlinx.coroutines.delay
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeRecoveryFlowTest {
    @get:Rule val compose = createComposeRule()
    private fun awaitTag(tag:String) {
        try {
            compose.waitUntil(timeoutMillis = 10_000) { compose.onAllNodesWithTag(tag).fetchSemanticsNodes().size == 1 }
        } catch (failure: androidx.compose.ui.test.ComposeTimeoutException) {
            throw AssertionError("Recovery stage or control not found: $tag", failure)
        }
        compose.onNodeWithTag(tag).assertExists()
    }
    private fun awaitText(text:String, substring:Boolean=false) {
        try {
            compose.waitUntil(timeoutMillis = 10_000) { compose.onAllNodesWithText(text,substring=substring).fetchSemanticsNodes().isNotEmpty() }
        } catch (failure: androidx.compose.ui.test.ComposeTimeoutException) {
            throw AssertionError("Recovery message not found: $text", failure)
        }
        compose.onNodeWithText(text,substring=substring).assertExists()
    }
    private fun submit(stage:String) {
        awaitTag("recovery-submit-"+stage)
        compose.onNodeWithTag("recovery-submit-"+stage).performScrollTo().assertIsEnabled().performClick()
    }
    private fun enter(tag:String,value:String) {
        awaitTag(tag)
        compose.onNode(hasTestTag(tag) and hasSetTextAction()).performScrollTo().performClick().performTextReplacement(value)
        compose.waitForIdle()
    }
    @Test fun passwordRecoveryRequiresVerifiedAndChangedResponses() {
        val actions = mutableListOf<String>()
        var verificationAttempts = 0
        var resetAttempts = 0
        var cleared = false
        val fake = object : NativeRecoveryGateway {
            override fun clear() { cleared = true }
            override suspend fun request(payload: JSONObject): NativeRecoveryReply {
                val action = payload.getString("action")
                actions.add(action)
                delay(150) // Exercise the real asynchronous stage transition, not an immediate fake response.
                return when(action) {
                    "request" -> NativeRecoveryReply(200, JSONObject().put("message", "accepted"))
                    "verify" -> { assertEquals("123456", payload.getString("code")); verificationAttempts++
                        if (verificationAttempts == 1) NativeRecoveryReply(400, JSONObject().put("message", "Code invalide"))
                        else NativeRecoveryReply(200, JSONObject().put("verified", true))
                    }
                    "reset" -> { assertEquals("testpass123", payload.getString("password")); assertEquals("testpass123", payload.getString("confirmation")); resetAttempts++
                        if (resetAttempts == 1) NativeRecoveryReply(200, JSONObject().put("changed", false))
                        else NativeRecoveryReply(200, JSONObject().put("changed", true).put("revocationConfirmed", false))
                    }
                    else -> error("unexpected action")
                }
            }
        }
        compose.setContent { AlphaDesignTheme("light") { NativeRecoveryScreen(fake, false, {}, {}) } }
        enter("recovery-email","test@example.org")
        compose.onNodeWithTag("recovery-email").assertTextContains("test@example.org")
        submit("request")
        awaitTag("recovery-stage-verify")
        awaitText("Code reçu par e-mail (6 à 10 chiffres)")
        enter("recovery-code","123456")
        submit("verify")
        awaitText("Code invalide")
        compose.onNodeWithTag("recovery-password").assertDoesNotExist()
        submit("verify")
        awaitTag("recovery-stage-reset")
        enter("recovery-password","testpass123")
        enter("recovery-confirmation","testpass123")
        submit("reset")
        awaitText("Modification non confirmée.")
        compose.onNodeWithTag("recovery-stage-done").assertDoesNotExist()
        submit("reset")
        awaitTag("recovery-stage-done")
        awaitText("Récupération terminée")
        awaitText("La révocation complète",substring=true)
        compose.runOnIdle { assertEquals(listOf("request","verify","verify","reset","reset"), actions); assertTrue(cleared) }
    }
    @Test fun unconfirmedRequestCannotOpenVerification() {
        var attempts=0
        val gateway=object:NativeRecoveryGateway{
            override fun clear(){}
            override suspend fun request(payload:JSONObject):NativeRecoveryReply{
                assertEquals("request",payload.getString("action"))
                attempts++
                delay(150)
                return if(attempts==1)NativeRecoveryReply(200,JSONObject())
                else NativeRecoveryReply(200,JSONObject().put("message","accepted"))
            }
        }
        compose.setContent{AlphaDesignTheme("light"){NativeRecoveryScreen(gateway,false,{},{})}}
        enter("recovery-email","test@example.org")
        submit("request")
        awaitText("Demande non confirmée.")
        compose.onNodeWithTag("recovery-code").assertDoesNotExist()
        submit("request")
        awaitTag("recovery-stage-verify")
        awaitTag("recovery-code")
        compose.runOnIdle{assertEquals(2,attempts)}
    }
}
