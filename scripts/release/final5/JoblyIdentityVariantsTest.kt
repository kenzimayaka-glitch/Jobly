package com.jobly.android

import android.content.res.Configuration
import android.os.SystemClock
import android.util.Log
import androidx.activity.ComponentActivity
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.focus.FocusManager
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class JoblyIdentityVariantsTest {
    @get:Rule val ui = createAndroidComposeRule<ComponentActivity>()
    private lateinit var focus: FocusManager
    private lateinit var variant: String
    private var logins = 0

    private fun portrait(lang:String, theme:String, screen:@Composable () -> Unit) {
        assertEquals(Configuration.ORIENTATION_PORTRAIT, ui.activity.resources.configuration.orientation)
        variant = "portrait-200-" + lang + "-" + theme
        ui.setContent {
            CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density, 2f)) {
                focus = LocalFocusManager.current
                AlphaDesignTheme(theme, motion=false) { screen() }
            }
        }
    }

    private fun node(tag:String) = ui.onNodeWithTag(tag)
    private fun frame(key:String) {
        ui.waitForIdle()
        saveFrame016(key + "-" + variant)
    }
    private fun swipeForm(stage:String) {
        val form = ui.onNode(SemanticsMatcher.keyIsDefined(SemanticsProperties.VerticalScrollAxisRange) and
            hasAnyDescendant(hasTestTag(stage)), useUnmergedTree=true)
        val range = form.fetchSemanticsNode().config[SemanticsProperties.VerticalScrollAxisRange]
        fun offset() = ui.runOnIdle { range.value() }
        val before = offset()
        val maximum=ui.runOnIdle { range.maxValue() }
        form.performTouchInput { swipeUp() }
        ui.waitForIdle()
        val delta = offset() - before
        if(maximum > before) {
            assertTrue("Vertical gesture must move scrollable form",delta > 0f)
        }else{
            assertEquals(0f, maximum, 0f)
            assertEquals(0f, delta, 0f)
            node(stage).assertIsDisplayed()
            node(if(stage=="activation-stage-code")"activation-submit-code" else "recovery-submit-request")
                .assertIsDisplayed().assertHeightIsAtLeast(48.dp)
        }
        Log.i("JoblyIdentityTiming","$variant $stage swipe_px=$delta")
    }

    private fun fill(field:SemanticsNodeInteraction, value:String) {
        field.performScrollTo().performTextReplacement(value)
        ui.runOnIdle { focus.clearFocus(force=true) }
        ui.waitForIdle()
    }

    // Includes input dispatch, the local gateway and the wait for the visible destination.
    // No external request or production latency measurement.
    private fun advance(button:String, target:String) {
        val action = node(button).performScrollTo().assertIsDisplayed().assertIsEnabled()
            .assertHeightIsAtLeast(48.dp)
        val started = SystemClock.elapsedRealtime()
        action.performTouchInput { click() }
        ui.waitUntil(12000) { ui.onAllNodesWithTag(target).fetchSemanticsNodes().isNotEmpty() }
        node(target).performScrollTo().assertIsDisplayed()
        val elapsed = SystemClock.elapsedRealtime() - started
        Log.i("JoblyIdentityTiming","$variant $button $target touch_to_visible_ms=$elapsed")
    }
    private fun backToLogin(lang:String) {
        ui.onNodeWithText(if(lang=="fr") "Retour à la connexion" else "Back to sign in")
            .performScrollTo().assertIsDisplayed().performTouchInput { click() }
        ui.runOnIdle { assertEquals(1, logins) }
    }

    private fun activate(lang:String, theme:String) {
        val actions = mutableListOf<ActivationAction>()
        var cleared=false
        val gateway=object:NativeActivationGateway {
            override fun clear(){ cleared=true }
            override suspend fun request(action:ActivationAction,body:JSONObject):NativeRecoveryReply {
                actions.add(action)
                val result=JSONObject().put("identifier","JB-TEST")
                when(action) {
                    ActivationAction.VERIFY_TEMP -> {
                        assertEquals("123456",body.getString("code"))
                        result.put("verified",true)
                    }
                    ActivationAction.SETUP -> {
                        assertEquals(body.getString("password"),body.getString("confirmation"))
                        result.put("configured",true).put("emailVerificationRequired",true)
                    }
                    ActivationAction.REQUEST_EMAIL -> result.put("message","accepted")
                    ActivationAction.VERIFY_EMAIL -> {
                        assertEquals("12345678",body.getString("code"))
                        result.put("activated",true)
                    }
                }
                return NativeRecoveryReply(200,result)
            }
        }
        portrait(lang,theme) {
            NativeActivationScreen(gateway,false,{}, {logins++},presentation=NativeIdentityPresentation(language=lang))
        }
        node("activation-stage-code").assertTextEquals(if(lang=="fr") "Première connexion" else "First sign-in")
        frame("J-025-first")
        swipeForm("activation-stage-code")
        fill(ui.onNode(hasSetTextAction() and hasText(if(lang=="fr") "Identifiant" else "Identifier")),"JB-TEST")
        fill(node("activation-code-code"),"123456")
        advance("activation-submit-code","activation-stage-setup")
        frame("J-025-setup")
        fill(node("activation-new-password"),"Example-307")
        fill(node("activation-confirm-password"),"Example-307")
        advance("activation-submit-setup","activation-stage-contact")
        node("activation-stage-done").assertDoesNotExist()
        advance("activation-submit-contact","activation-code-contact")
        frame("J-025-email")
        fill(node("activation-code-contact"),"12345678")
        advance("activation-submit-contact","activation-stage-done")
        assertEquals(ActivationAction.values().toList(),actions)
        assertTrue(cleared)
        frame("J-025-success")
        backToLogin(lang)
    }

    private fun recover(lang:String, theme:String) {
        val actions=mutableListOf<String>()
        var cleared=false
        val gateway=object:NativeRecoveryGateway {
            override fun clear(){cleared=true}
            override suspend fun request(payload:JSONObject):NativeRecoveryReply {
                val action=payload.getString("action")
                actions.add(action)
                val reply=JSONObject()
                when(action){
                    "request" -> reply.put("message","accepted")
                    "verify" -> {
                        assertEquals("123456",payload.getString("code"))
                        reply.put("verified",true)
                    }
                    "reset" -> {
                        assertEquals(payload.getString("password"),payload.getString("confirmation"))
                        reply.put("changed",true).put("revocationConfirmed",true)
                    }
                    else -> error("Unexpected action")
                }
                return NativeRecoveryReply(200,reply)
            }
        }
        portrait(lang,theme) {
            NativeRecoveryScreen(gateway,false,{}, {logins++},presentation=NativeIdentityPresentation(language=lang))
        }
        node("recovery-stage-request").assertTextEquals(if(lang=="fr") "Retrouvez votre accès" else "Recover your access")
        frame("J-027-first")
        swipeForm("recovery-stage-request")
        fill(node("recovery-email"),"demo@example.org")
        advance("recovery-submit-request","recovery-stage-verify")
        node("recovery-code").performScrollTo().assertIsDisplayed()
        frame("J-027-proof")
        fill(node("recovery-code"),"123456")
        advance("recovery-submit-verify","recovery-stage-reset")
        frame("J-028-password")
        fill(node("recovery-password"),"Example-307")
        fill(node("recovery-confirmation"),"Example-307")
        advance("recovery-submit-reset","recovery-stage-done")
        assertEquals(listOf("request","verify","reset"),actions)
        assertTrue(cleared)
        frame("J-028-success")
        backToLogin(lang)
    }

    @Test fun j025FrenchLight() = activate("fr","light")
    @Test fun j025FrenchDark() = activate("fr","dark")
    @Test fun j025EnglishLight() = activate("en","light")
    @Test fun j025EnglishDark() = activate("en","dark")
    @Test fun j027j028FrenchLight() = recover("fr","light")
    @Test fun j027j028FrenchDark() = recover("fr","dark")
    @Test fun j027j028EnglishLight() = recover("en","light")
    @Test fun j027j028EnglishDark() = recover("en","dark")
}
