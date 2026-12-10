package com.jobly.android

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTextClearance
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.assertExists
import androidx.compose.ui.test.assertDoesNotExist
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeRecoveryFlowTest {
    @get:Rule val compose = createComposeRule()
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
                return when(action) {
                    "request" -> NativeRecoveryReply(200, JSONObject().put("message", "accepted"))
                    "verify" -> { verificationAttempts++
                        if (verificationAttempts == 1) NativeRecoveryReply(400, JSONObject().put("message", "Code invalide"))
                        else NativeRecoveryReply(200, JSONObject().put("verified", true))
                    }
                    "reset" -> { resetAttempts++
                        if (resetAttempts == 1) NativeRecoveryReply(200, JSONObject().put("changed", false))
                        else NativeRecoveryReply(200, JSONObject().put("changed", true).put("revocationConfirmed", false))
                    }
                    else -> error("unexpected action")
                }
            }
        }
        compose.setContent { AlphaDesignTheme("light") { NativeRecoveryScreen(fake, false, {}, {}) } }
        compose.onNodeWithText("Adresse e-mail").performScrollTo().performTextInput("test@example.org")
        compose.onNodeWithText("Recevoir le code").performScrollTo().performClick()
        compose.onNodeWithText("Code reçu par e-mail (6 à 10 chiffres)").performScrollTo().performTextInput("123456")
        compose.onNodeWithText("Vérifier", substring = false).performScrollTo().performClick()
        compose.onNodeWithText("Code invalide").assertExists()
        compose.onNodeWithText("Nouveau mot de passe").assertDoesNotExist()
        compose.onNodeWithText("Vérifier", substring = false).performScrollTo().performClick()
        compose.onNodeWithText("Nouveau mot de passe").performScrollTo().performTextInput("testpass123")
        compose.onNodeWithText("Confirmer le mot de passe").performScrollTo().performTextInput("testpass123")
        compose.onNodeWithText("Enregistrer").performScrollTo().performClick()
        compose.onNodeWithText("Modification non confirmée.").assertExists()
        compose.onNodeWithText("Récupération terminée").assertDoesNotExist()
        compose.onNodeWithText("Enregistrer").performScrollTo().performClick()
        compose.onNodeWithText("Récupération terminée").assertExists()
        compose.onNodeWithText("La révocation complète", substring = true).assertExists()
        compose.runOnIdle { assertEquals(listOf("request","verify","verify","reset","reset"), actions); assertTrue(cleared) }
    }
}
