package com.jobly.android

import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeScopedLoginResetTest {
    @get:Rule val compose = createComposeRule()

    @Test fun newLoginRouteDoesNotReuseCredentialsEvenWithTheSameChallenge() {
        val screen = mutableStateOf(NativeLoginState("fixture-scope-challenge-21", route = "/partner/login"))
        var submissions = 0
        compose.setContent {
            AlphaDesignTheme("light", motion = false) {
                NativeLoginScreen(screen.value, false, { _, _, _ -> submissions++ }, {})
            }
        }
        val identifier = compose.onNode(hasText("Identifiant") and hasSetTextAction())
        val password = compose.onNode(hasText("Mot de passe") and hasSetTextAction())
        identifier.performScrollTo().performTextInput("fixture-partner")
        password.performScrollTo().performTextInput("fixture-only")
        compose.onNodeWithText("Se connecter").performScrollTo().assertIsEnabled()
        compose.runOnIdle { screen.value = screen.value.copy(route = "/institution/login") }

        compose.onNodeWithText("Connexion institutionnelle").performScrollTo().assertExists()
        compose.onNodeWithText("Se connecter").performScrollTo().assertIsNotEnabled()
        compose.onNodeWithText("fixture-partner").assertDoesNotExist()
        identifier.performScrollTo().performTextInput("fixture-institution")
        compose.onNodeWithText("Se connecter").performScrollTo().assertIsNotEnabled()
        compose.runOnIdle { assertEquals(0, submissions) }
    }
}
