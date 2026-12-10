package com.jobly.android

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.performTextReplacement
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.performImeAction
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeSignupDetailsFlowTest {
    @get:Rule val compose = createComposeRule()
    @Test fun detailsPreservePrefillAndSubmitOnlyValidInput() {
        var submitted: NativeSignupDetailsInput? = null
        compose.setContent { AlphaDesignTheme("light") {
            NativeSignupDetailsScreen(NativeSignupDetailsState("test-nonce", "CM", initial = NativeSignupDetailsInput("Test","Profil","","CM","test@example.invalid")),false,{submitted=it},{})
        } }
        compose.onNodeWithText("Continuer",substring=false).performScrollTo().assertIsNotEnabled()
        compose.onNode(hasText("Téléphone") and hasSetTextAction()).performScrollTo().performTextReplacement("0612345678")
        compose.onNode(hasText("Adresse e-mail") and hasSetTextAction()).performScrollTo().performClick().performImeAction()
        compose.onNodeWithText("Continuer",substring=false).performScrollTo().assertIsEnabled().assertIsDisplayed().performClick()
        compose.runOnIdle { assertEquals(NativeSignupDetailsInput("Test","Profil","0612345678","CM","test@example.invalid"),submitted) }
        assertEquals("612345678",NativeSignupDetailsContract.nationalDigits("0612345678"))
        assertFalse(NativeSignupDetailsContract.validPhone("CM","123456789"))
        assertTrue(NativeSignupDetailsContract.validPhone("FR","612345678"))
        assertFalse(NativeSignupDetailsContract.validEmail("invalid"))
    }
    @Test fun cancelReturnsEditedDraftWithoutSubmitting() {
        var returned: NativeSignupDetailsInput? = null
        var submitted = false
        compose.setContent { AlphaDesignTheme("light") {
            NativeSignupDetailsScreen(NativeSignupDetailsState("cancel-nonce","CM",initial=NativeSignupDetailsInput("Test","Profil","","CM","test@example.invalid")),false,{submitted=true},{},onDraftClose={returned=it})
        } }
        compose.onNode(hasText("Téléphone") and hasSetTextAction()).performScrollTo().performTextReplacement("0612345678")
        compose.onNodeWithText("Autres options d’inscription").performScrollTo().performClick()
        compose.runOnIdle {
            assertFalse(submitted)
            assertEquals(NativeSignupDetailsInput("Test","Profil","0612345678","CM","test@example.invalid"),returned)
        }
    }
    @Test fun finalIdentityRequiresConfirmationAndConsent() {
        var submitted = false
        compose.setContent { AlphaDesignTheme("light") {
            NativeSignupDetailsScreen(NativeSignupDetailsState("identity-test","CM",
                otp=NativeSignupOtpState("identity-test",verified=true),identityEnabled=true,identity=true,
                identitySuggestion="JB-TEST"),false,{}, {},onIdentitySubmit={submitted=NativeSignupIdentityContract.valid(it)})
        } }
        compose.onNodeWithText("Créer mon compte").performScrollTo().assertIsNotEnabled()
        compose.onNode(hasText("Mot de passe") and hasSetTextAction()).performScrollTo().performTextReplacement("abcdefgh")
        compose.onNode(hasText("Confirmer le mot de passe") and hasSetTextAction()).performScrollTo().performTextReplacement("abcdefgh")
        compose.onNodeWithText("Créer mon compte").performScrollTo().assertIsNotEnabled()
        assertFalse(NativeSignupIdentityContract.valid(NativeSignupIdentityInput("JB-TEST","abcdefgh","abcdefgh",false)))
        assertFalse(NativeSignupIdentityContract.valid(NativeSignupIdentityInput("JB-TEST","abcdefgh","different",true)))
        assertTrue(NativeSignupIdentityContract.valid(NativeSignupIdentityInput("JB-TEST","abcdefgh","abcdefgh",true)))
        compose.runOnIdle { assertFalse(submitted) }
    }
}
