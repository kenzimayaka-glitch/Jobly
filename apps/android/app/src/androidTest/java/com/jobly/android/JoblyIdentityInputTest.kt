package com.jobly.android

import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

class JoblyIdentityInputTest {
    @get:Rule val ui = createComposeRule()

    @Test fun registrationAdvancesThenDismissesWithoutSending() {
        ui.setContent { AlphaDesignTheme("light") { JoinJobly(DeskLanguage(true), close = {}) } }
        val email = ui.onNodeWithTag("native-signup-email")
        email.performScrollTo().performClick().performTextReplacement("invalid")
        email.assert(SemanticsMatcher.keyIsDefined(SemanticsProperties.Error))
        email.performImeAction()
        val referral = ui.onNodeWithTag("native-signup-referral")
        referral.assertIsFocused().performImeAction()
        referral.assertIsNotFocused()
        ui.onNodeWithTag("native-signup-proof").assertDoesNotExist()
    }

    @Test fun recoveryProofIsMaskedAndDoneDoesNotVerify() {
        val actions = mutableListOf<String>()
        val gateway = object : NativeRecoveryGateway {
            override fun clear() {}
            override suspend fun request(payload: JSONObject): NativeRecoveryReply {
                actions.add(payload.getString("action"))
                return NativeRecoveryReply(200, JSONObject().put("message","accepted"))
            }
        }
        ui.setContent {
            AlphaDesignTheme("dark") {
                NativeRecoveryScreen(gateway, false, {}, {}, presentation = NativeIdentityPresentation(language="fr"))
            }
        }
        ui.onNodeWithTag("recovery-email").performScrollTo().performClick()
            .performTextReplacement("test@example.org")
        ui.onNodeWithTag("recovery-email").performImeAction()
        ui.onNodeWithTag("recovery-submit-request").performScrollTo().performClick()
        ui.waitUntil(5000) { ui.onAllNodesWithTag("recovery-code").fetchSemanticsNodes().isNotEmpty() }
        val proof = ui.onNodeWithTag("recovery-code")
        proof.performScrollTo().performClick().performTextReplacement("123456")
        proof.assert(SemanticsMatcher.keyIsDefined(SemanticsProperties.Password))
        proof.performImeAction()
        proof.assertIsNotFocused()
        ui.onNodeWithTag("recovery-password").assertDoesNotExist()
        ui.runOnIdle { assertEquals(listOf("request"), actions) }
    }
}
