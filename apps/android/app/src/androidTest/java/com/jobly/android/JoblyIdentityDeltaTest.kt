package com.jobly.android

import androidx.compose.runtime.*
import androidx.compose.ui.platform.*
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CompletableDeferred
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class JoblyIdentityDeltaTest {
    @get:Rule val ui=createComposeRule()
    private fun control(tag:String)=ui.onNodeWithTag(tag)
    private fun press(tag:String)=control(tag).performScrollTo().performClick()
    private fun fill(tag:String,value:String)=control(tag).performScrollTo().performTextReplacement(value)
    private val masked=SemanticsMatcher.keyIsDefined(SemanticsProperties.Password)
    private fun await(tag:String)=ui.waitUntil(10000){ui.onAllNodesWithTag(tag).fetchSemanticsNodes().size==1}

    @Test fun refusalKeepsEditableSecretWithoutGrant(){
        val gate=CompletableDeferred<Unit>()
        val sent=CompletableDeferred<Unit>()
        val session=JoblySession(object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                check(path=="/auth/username/login" && bearer.isEmpty() && body?.getString("username")=="free.user")
                sent.complete(Unit)
                gate.await()
                throw JoblyFailure(401)
            }
        })
        ui.setContent{ AlphaDesignTheme("light"){ JoblyDesk(session,onExit={}) } }
        fill("desk-user","free.user")
        fill("desk-password","Synthetic1")
        control("desk-password").assert(masked)
        press("desk-password-visibility")
        control("desk-password").assertTextContains("Synthetic1")
        press("terms-accept")
        press("login-submit")
        ui.waitUntil(5000){sent.isCompleted}
        control("desk-password").assertIsNotEnabled().assert(masked)
        assertEquals(10,control("desk-password").fetchSemanticsNode().config[SemanticsProperties.EditableText].length)
        gate.complete(Unit)
        await("login-error")
        control("login-error").assert(SemanticsMatcher.keyIsDefined(SemanticsProperties.Error))
        control("desk-password").assertIsEnabled().assert(masked)
        press("desk-password-visibility")
        control("desk-password").assertTextContains("Synthetic1")
        fill("desk-password","Corrected2")
        control("desk-password").assertTextContains("Corrected2")
        control("login-submit").assertIsNotEnabled()
        press("terms-decline")
        assertEquals(0,control("desk-password").fetchSemanticsNode().config[SemanticsProperties.EditableText].length)
        ui.runOnIdle{assertTrue(session.role.isBlank());assertNull(session.termsReceipt)}
    }

    @Test fun signupDenialDropsProofAndKeepsCorrection(){
        val gateway=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                if(body?.optString("action")=="start")return JSONObject().put("requested",true)
                throw JoblyFailure(401)
            }
        }
        ui.setContent{AlphaDesignTheme("dark"){JoinJobly(DeskLanguage(true),gateway,close={})}}
        fill("native-signup-email","trial@example.org")
        press("native-signup-consent")
        press("terms-accept")
        ui.onNodeWithText("Send my code").performScrollTo().performClick()
        await("native-signup-proof")
        fill("native-signup-proof","123456")
        control("native-signup-proof").assert(masked)
        press("native-signup-proof-visibility")
        control("native-signup-proof").assertTextContains("123456")
        press("native-signup-proof-visibility")
        fill("signup-password","Synthetic1")
        fill("signup-confirm","Synthetic1")
        ui.onNodeWithText("Verify email").performScrollTo().performClick()
        ui.waitUntil(5000){ui.onAllNodesWithText("Session expired or invalid credentials.").fetchSemanticsNodes().isNotEmpty()}
        assertEquals(0,control("native-signup-proof").fetchSemanticsNode().config[SemanticsProperties.EditableText].length)
        for(tag in listOf("signup-password","signup-confirm")){
            control(tag).assert(masked).assertIsEnabled()
            press(tag+"-visibility")
            control(tag).assertTextContains("Synthetic1")
        }
    }

    @Test fun presentationSurvivesNewInstanceAndRealBarsAtDoubleText(){
        lateinit var activity:androidx.activity.ComponentActivity
        lateinit var prefs:IdentityAppearance
        ui.setContent{
            val ctx=LocalContext.current
            activity=generateSequence<android.content.Context>(ctx){(it as? android.content.ContextWrapper)?.baseContext}.filterIsInstance<androidx.activity.ComponentActivity>().first()
            prefs=remember{IdentityAppearance(ctx)}
            val d=LocalDensity.current
            CompositionLocalProvider(LocalAppearance provides prefs,LocalDensity provides Density(d.density,2f)){
                AlphaDesignTheme(prefs.mode){JoblyDesk(onExit={})}
            }
        }
        ui.runOnIdle{activity.enableEdgeToEdge()}
        val original=prefs.initialEnglish
        val mode=prefs.mode
        press("identity-language")
        press("identity-theme")
        val restored=IdentityAppearance(activity)
        assertEquals(!original,restored.initialEnglish)
        assertNotEquals(mode,restored.mode)
        assertEquals(prefs.mode,restored.mode)
        control("identity-theme").assertWidthIsAtLeast(48.dp).assertHeightIsAtLeast(48.dp)
        control("identity-theme").assert(SemanticsMatcher.keyIsDefined(SemanticsProperties.StateDescription))
        val decor=activity.window.decorView
        val insets=ui.runOnIdle{ViewCompat.getRootWindowInsets(decor)!!.getInsets(WindowInsetsCompat.Type.systemBars())}
        assertTrue(insets.top>0 && insets.bottom>0)
        val photo=ui.onNodeWithTag("identity-photo",useUnmergedTree=true).fetchSemanticsNode().boundsInWindow
        assertTrue(photo.top<=1f && photo.bottom>insets.top)
        for(tag in listOf("desk-user","desk-password","terms-accept","login-submit")){
            val box=control(tag).performScrollTo().assertIsDisplayed().fetchSemanticsNode().boundsInWindow
            assertTrue(box.top>=insets.top-1 && box.bottom<=decor.height-insets.bottom+1)
        }
        val footer=control("native/legal/privacy").fetchSemanticsNode().boundsInWindow
        assertTrue(footer.bottom<=decor.height-insets.bottom+1)
        val toggle=control("desk-password-visibility").performScrollTo().assertIsDisplayed()
        toggle.assertWidthIsAtLeast(48.dp).assertHeightIsAtLeast(48.dp)
        val field=control("desk-password").fetchSemanticsNode().boundsInWindow
        assertTrue(field.bottom<=footer.top && field.top>=photo.bottom-17*activity.resources.displayMetrics.density)
    }
}
