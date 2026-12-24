package com.jobly.android

import android.view.View
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.platform.LocalView
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.performImeAction
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasTestTag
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
import java.util.concurrent.atomic.AtomicInteger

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
    private fun submit(stage:String, requireDisplayed:Boolean=false) {
        awaitTag("recovery-submit-"+stage)
        val action = compose.onNodeWithTag("recovery-submit-"+stage).performScrollTo().assertIsEnabled()
        if (requireDisplayed) action.assertIsDisplayed()
        action.performClick()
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
        val attempts = AtomicInteger(0)
        val completed = AtomicInteger(0)
        val gateway=object:NativeRecoveryGateway{
            override fun clear(){}
            override suspend fun request(payload:JSONObject):NativeRecoveryReply{
                assertEquals("request",payload.getString("action"))
                assertEquals("test@example.org",payload.getString("email"))
                val attempt = attempts.incrementAndGet()
                delay(150)
                val reply = if(attempt==1)NativeRecoveryReply(200,JSONObject())
                else NativeRecoveryReply(200,JSONObject().put("message","accepted"))
                completed.incrementAndGet()
                return reply
            }
        }
        lateinit var recoveryView: View
        compose.setContent {
            val view = LocalView.current
            SideEffect { recoveryView = view }
            AlphaDesignTheme("light") {
                NativeRecoveryScreen(gateway,false,{},{},presentation=NativeIdentityPresentation(language="fr"))
            }
        }
        enter("recovery-email","test@example.org")
        compose.onNodeWithTag("recovery-email").assertTextContains("test@example.org")
        // IME show/hide changes the scroll viewport independently of Compose's test clock.
        // Dismiss using the actual keyboard action and wait for the window insets before tapping.
        compose.onNode(hasTestTag("recovery-email") and hasSetTextAction()).performImeAction()
        compose.waitUntil(timeoutMillis = 15_000) {
            compose.runOnIdle {
                ViewCompat.getRootWindowInsets(recoveryView)?.isVisible(WindowInsetsCompat.Type.ime()) == false
            }
        }
        compose.waitForIdle()
        assertEquals("Dismissing the keyboard must not request a code",0,attempts.get())
        submit("request", requireDisplayed=true)
        compose.waitUntil(timeoutMillis = 10_000) { attempts.get() == 1 && completed.get() == 1 }
        awaitText("Demande non confirmée.")
        compose.onNodeWithTag("recovery-message").performScrollTo().assertIsDisplayed().assertTextContains("Demande non confirmée.")
        compose.onNodeWithTag("recovery-stage-request").assertExists()
        compose.onNodeWithTag("recovery-stage-verify").assertDoesNotExist()
        compose.onNodeWithTag("recovery-code").assertDoesNotExist()
        submit("request", requireDisplayed=true)
        compose.waitUntil(timeoutMillis = 10_000) { attempts.get() == 2 && completed.get() == 2 }
        awaitTag("recovery-stage-verify")
        awaitTag("recovery-code")
        compose.runOnIdle{assertEquals(2,attempts.get());assertEquals(2,completed.get())}
    }
}
