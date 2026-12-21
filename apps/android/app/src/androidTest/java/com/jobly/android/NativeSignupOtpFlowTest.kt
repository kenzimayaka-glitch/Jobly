package com.jobly.android
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.performTextReplacement
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeSignupOtpFlowTest {
    @get:Rule val compose = createComposeRule()
    @Test fun otpSupportsProviderRangeAndSuccessOnlyWhenConfirmed() {
        val state = mutableStateOf(NativeSignupOtpState("test-nonce-1234567890"))
        var submitted = ""
        var continued = false
        compose.setContent {
            AlphaDesignTheme("light") {
                NativeSignupOtpScreen(state.value, false, { submitted = it; state.value = state.value.copy(busy = true) },
                    {}, { continued = true }, {})
            }
        }
        compose.onNodeWithText("Vérifier", substring = false).performScrollTo().assertIsNotEnabled()
        // Select the editable semantics node and set its text without relying on the emulator IME.
        val codeField = compose.onNode(hasSetTextAction() and hasText("Code reçu par e-mail"))
        codeField.performScrollTo().performTextReplacement("1234567890")
        codeField.assertTextContains("1234567890")
        compose.onNodeWithText("Vérifier", substring = false).performScrollTo().assertIsEnabled().performClick()
        compose.onNodeWithText("E-mail vérifié", substring = false).assertDoesNotExist()
        compose.runOnIdle { assertEquals("1234567890", submitted); assertFalse(continued); state.value = state.value.copy(busy = false, message = "Code incorrect ou expiré.") }
        compose.onNodeWithText("Code incorrect ou expiré.").assertExists()
        compose.runOnIdle { state.value = state.value.copy(verified = true, message = "") }
        compose.onNodeWithText("E-mail vérifié", substring = false).assertExists()
        compose.onNodeWithText("Continuer", substring = false).performScrollTo().performClick()
        compose.runOnIdle { assertTrue(continued) }
    }
}
