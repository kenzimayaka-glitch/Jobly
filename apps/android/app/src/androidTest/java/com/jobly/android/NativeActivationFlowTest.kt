package com.jobly.android
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTextReplacement
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeActivationFlowTest {
    @get:Rule val compose = createComposeRule()
    @Test fun configurationNeverEqualsFinalActivationAndSetupContainsExactlyThreeFields() {
        val actions = mutableListOf<ActivationAction>()
        var cleared = false
        val gateway = object : NativeActivationGateway {
            override fun clear() { cleared = true }
            override suspend fun request(action: ActivationAction, body: JSONObject): NativeRecoveryReply {
                actions.add(action)
                return when(action) {
                    ActivationAction.VERIFY_TEMP -> {
                        assertEquals("123456", body.getString("code"))
                        NativeRecoveryReply(200, JSONObject().put("verified", true).put("identifier", "JB-TEST"))
                    }
                    ActivationAction.SETUP -> {
                        assertEquals(setOf("identifier", "password", "confirmation"), body.keys().asSequence().toSet())
                        assertEquals("testpass123",body.getString("password"))
                        assertEquals("testpass123",body.getString("confirmation"))
                        NativeRecoveryReply(200, JSONObject().put("configured", true).put("emailVerificationRequired", true).put("identifier", "JB-TEST"))
                    }
                    ActivationAction.REQUEST_EMAIL -> NativeRecoveryReply(200, JSONObject().put("message", "accepted"))
                    ActivationAction.VERIFY_EMAIL -> {
                        assertEquals("12345678", body.getString("code"))
                        NativeRecoveryReply(200, JSONObject().put("activated", true))
                    }
                }
            }
        }
        compose.setContent { AlphaDesignTheme("light") { NativeActivationScreen(gateway, false, {}, {}) } }
        compose.onNode(hasText("Identifiant") and hasSetTextAction()).performScrollTo().performTextInput("JB-TEST")
        compose.onNodeWithText("Code temporaire (6 chiffres)").performScrollTo().performTextInput("123456")
        compose.onNodeWithText("Continuer").performScrollTo().performClick()
        compose.onNodeWithText("Activez votre accès").assertExists()
        compose.onNodeWithTag("activation-new-password").performScrollTo().performClick().performTextReplacement("testpass123")
        compose.onNodeWithTag("activation-confirm-password").performScrollTo().performClick().performTextReplacement("testpass123")
        compose.onNodeWithText("Configurer mon compte").performScrollTo().performClick()
        compose.waitUntil(5_000) { compose.onAllNodes(hasText("Confirmez votre e-mail", substring = false)).fetchSemanticsNodes().size == 1 }
        compose.onNodeWithText("Confirmez votre e-mail").assertExists()
        compose.onNodeWithText("Compte activé").assertDoesNotExist()
        compose.onNodeWithText("Recevoir le code").performScrollTo().performClick()
        compose.onNodeWithText("Code reçu par e-mail (6 à 10 chiffres)").performScrollTo().performTextInput("12345678")
        compose.onNodeWithText("Confirmer", substring = false).performScrollTo().performClick()
        compose.onNodeWithText("Compte activé", substring = false).assertExists()
        compose.runOnIdle { assertEquals(ActivationAction.values().toList(), actions); assertTrue(cleared) }
    }
}
