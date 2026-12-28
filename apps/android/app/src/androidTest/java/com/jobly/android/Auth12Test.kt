package com.jobly.android

import androidx.compose.runtime.*
import androidx.compose.ui.platform.*
import androidx.compose.ui.semantics.*
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CompletableDeferred
import android.graphics.Bitmap
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.foundation.layout.*
import androidx.compose.ui.Modifier
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class Auth12Test {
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
        control("login-submit").assertIsEnabled()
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
        fill("native-signup-lastName","Test")
        fill("native-signup-firstName","Fixture")
        fill("native-signup-phone","650000000")
        fill("native-signup-email","trial@example.org")
        press("join-continue")
        press("native-signup-consent")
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


    private fun picture(name:String){
        check(!BuildConfig.JOBLY_PRODUCTION_ORIGIN)
        val bmp=ui.onRoot().captureToImage().asAndroidBitmap()
        val copy=Bitmap.createScaledBitmap(bmp,360,360*bmp.height/bmp.width,true)
        val ctx=androidx.test.platform.app.InstrumentationRegistry.getInstrumentation().targetContext
        val out=java.io.ByteArrayOutputStream()
        check(copy.compress(Bitmap.CompressFormat.JPEG,87,out))
        val runner=androidx.test.platform.app.InstrumentationRegistry.getInstrumentation()
        android.util.Base64.encodeToString(out.toByteArray(),android.util.Base64.NO_WRAP).chunked(2200).forEach{
            runner.sendStatus(2,android.os.Bundle().apply{putString("image","SCREEN-"+name+" "+it)})
        }
    }
    @Test fun screens(){
        lateinit var prefs:IdentityAppearance
        var scale by mutableFloatStateOf(1f)
        var wide by mutableStateOf(false)
        lateinit var view:android.view.View
        ui.setContent{
            val ctx=LocalContext.current
            view=LocalView.current
            val host=generateSequence<android.content.Context>(ctx){(it as? android.content.ContextWrapper)?.baseContext}.filterIsInstance<androidx.activity.ComponentActivity>().first()
            SideEffect{host.enableEdgeToEdge()}
            prefs=remember{IdentityAppearance(ctx).also{it.choose("fr");it.selectProfile("talent");if(it.mode!="light")it.flip(true)}}
            val d=LocalDensity.current
            CompositionLocalProvider(LocalDensity provides Density(if(wide)1.5f else d.density,scale),LocalAppearance provides prefs){
                AlphaDesignTheme(prefs.mode){
                    // The embedded landscape viewport sits inside the host safe area. Apply the host insets once, before sizing it.
                    Box(if(wide)Modifier.safeDrawingPadding().width(680.dp).height(350.dp) else Modifier.fillMaxSize()){
                        JoblyDesk(onExit={})
                    }
                }
            }
        }
        await("login-submit")
        ui.waitForIdle()
        control("native/join").assertIsDisplayed()
        control("desk-user").assertIsDisplayed()
        ui.onNodeWithText("Connexion").assertIsDisplayed()
        control("role-talent").assertIsSelected()
        control("role-recruiter").performClick()
        control("role-recruiter").assertIsSelected()
        control("auth-accessibility").assertHasClickAction().assertHeightIsAtLeast(48.dp)
        val p=ui.onNodeWithTag("identity-photo",true).fetchSemanticsNode().boundsInWindow
        assertTrue("photo does not reach top "+p.top,p.top<=1f)
        assertEquals(0,ui.onNodeWithTag("auth-sheet",true).fetchSemanticsNode().config.getOrNull(SemanticsProperties.VerticalScrollAxisRange)?.maxValue()?.toInt()?:0)
        picture("fr")
        control("auth-theme").performClick()
        ui.waitForIdle()
        assertEquals("dark",prefs.mode)
        control("auth-language").performClick()
        control("auth-language-en").performClick()
        ui.onNodeWithText("Email address").assertIsDisplayed()
        picture("en")
        control("auth-language").performClick()
        control("auth-language-ar").performClick()
        ui.onAllNodesWithText("تسجيل الدخول").assertCountEquals(2)
        assertEquals(LayoutDirection.Rtl,control("role-talent").fetchSemanticsNode().layoutInfo.layoutDirection)
        val restored=IdentityAppearance(view.context)
        assertEquals("ar",restored.locale);assertEquals("dark",restored.mode);assertEquals("recruiter",restored.profile)
        picture("ar")
        ui.runOnIdle{scale=2f}
        control("native/join").performScrollTo().assertIsDisplayed()
        picture("large")
        ui.runOnIdle{scale=1f;wide=true}
        control("google-signin").performScrollTo().assertIsDisplayed()
        control("native/join").assertIsDisplayed()
        control("desk-user").assertIsDisplayed()
        picture("wide")
        ui.runOnIdle{wide=false}
        press("native/join")
        control("native-signup-email").performScrollTo().assertIsDisplayed()
        control("signup-password").assertDoesNotExist()
        picture("join")
        press("terms-document")
        ui.waitForIdle()
        control("join-continue").assertDoesNotExist()
    }
    @Test fun emailAndTerms(){
        val requests=mutableListOf<String>()
        val gateway=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                requests.add(path)
                return when(path){
                    "/auth/android-login"->{check(body?.getString("username")=="person@example.org");JSONObject().put("access_token","test")}
                    "/me"->JSONObject("""{"user":{"role":"talent","authUserId":"21c84d11-7911-4f25-8cb5-e9acc8a86180"}}""")
                    "/auth/android-session"->JSONObject()
                    else->error("No external call")
                }
            }
        }
        val session=JoblySession(gateway)
        var entered=false
        ui.setContent{AlphaDesignTheme("light"){EntryLogin(session,DeskLanguage(false),"fr",{},"","",{}){entered=true}}}
        fun send(){
            fill("desk-user","person@example.org")
            fill("desk-password","Synthetic1")
            press("login-submit")
            await("terms-accept")
        }
        send()
        control("terms-decline").performClick()
        await("desk-user")
        ui.runOnIdle{assertNull(session.termsReceipt);assertFalse(entered);assertEquals("",session.role)}
        send()
        control("terms-accept").performClick()
        ui.waitUntil(5000){entered}
        assertEquals(TermsReceipt.revision(false),session.termsReceipt?.revision)
        assertEquals("talent",session.role)
        assertEquals(2,requests.count{it=="/me"})
    }
    @Test fun landscapeDevice(){
        lateinit var view:android.view.View
        ui.setContent{
            val ctx=LocalContext.current
            view=LocalView.current
            val host=generateSequence<android.content.Context>(ctx){(it as? android.content.ContextWrapper)?.baseContext}.filterIsInstance<androidx.activity.ComponentActivity>().first()
            SideEffect{host.enableEdgeToEdge()}
            val display=remember{IdentityAppearance(ctx).also{it.choose("fr")}}
            CompositionLocalProvider(LocalAppearance provides display){AlphaDesignTheme("light"){JoblyDesk(onExit={})}}
        }
        await("login-submit")
        ui.waitForIdle()
        assertTrue(view.width>view.height)
        picture("landscape")
        val scroll=ui.onNodeWithTag("auth-sheet",true).fetchSemanticsNode().config[SemanticsProperties.VerticalScrollAxisRange]
        assertEquals(0,scroll.maxValue().toInt())
        for(tag in listOf("desk-user","desk-password","google-signin","login-submit","native/join")){
            control(tag).assertIsDisplayed()
        }
        control("native/join").performClick()
        await("join-continue")
        picture("landjoin")
        control("native-signup-lastName").assertIsDisplayed()
        control("join-continue").assertIsDisplayed()
    }

    @Test fun arabicRecovery(){
        ui.setContent{AlphaDesignTheme("light"){
            val ctx=LocalContext.current
            CompositionLocalProvider(LocalAppearance provides remember{IdentityAppearance(ctx)}){
                JoblyDesk(onExit={})
            }
        }}
        control("auth-language").performClick()
        control("auth-language-ar").performClick()
        press("native/auth/recovery")
        await("recovery-email")
        ui.onNodeWithText("البريد الإلكتروني",useUnmergedTree=true).assertExists()
        assertEquals(LayoutDirection.Rtl,control("recovery-email").fetchSemanticsNode().layoutInfo.layoutDirection)
        control("recovery-email").performScrollTo().assertIsDisplayed()
    }

    @Test fun motionAndLinks(){
        for(i in 0..6){
            assertEquals(i,NativeAuthTimeline.frame(i*5000L+1000L,true).scene)
            assertEquals(0,NativeAuthTimeline.frame(i*5000L+1000L,false).scene)
        }
        for(key in listOf("institution","partner"))assertEquals(key,nativeEntry(BuildConfig.JOBLY_BASE_URL+"/$key/login")?.scope)
        for(key in listOf("/pass","/auth/recovery","/auth/activation"))assertEquals(key,nativeEntry(BuildConfig.JOBLY_BASE_URL+key)?.page)
    }

    @Test fun visualDenial(){
        val gate=CompletableDeferred<Unit>()
        val sent=CompletableDeferred<Unit>()
        val session=JoblySession(object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                check(path=="/auth/android-login" && bearer.isEmpty())
                sent.complete(Unit)
                gate.await()
                throw JoblyFailure(401)
            }
        })
        ui.setContent{
            val ctx=LocalContext.current
            val display=remember{IdentityAppearance(ctx).also{it.choose("fr");if(it.mode!="light")it.flip(true)}}
            CompositionLocalProvider(LocalAppearance provides display){AlphaDesignTheme(display.mode){JoblyDesk(session,onExit={})}}
        }
        await("login-submit")
        fill("desk-user","essai@example.org")
        fill("desk-password","Synthetic1")
        press("login-submit")
        ui.waitUntil(5000){sent.isCompleted}
        control("desk-password").assert(masked).assertIsNotEnabled()
        picture("pending")
        gate.complete(Unit)
        await("login-error")
        control("login-error").assertIsDisplayed()
        control("desk-password").assert(masked).assertIsEnabled()
        picture("failure-light")
        control("auth-theme").performClick()
        control("login-error").assertIsDisplayed()
        picture("failure-dark")
        fill("desk-password","Corrected2")
        control("login-error").assertDoesNotExist()
        control("login-submit").assertIsEnabled()
    }
    @Test fun landscapeLanguage(){
        ui.setContent{
            val ctx=LocalContext.current
            val host=generateSequence<android.content.Context>(ctx){(it as? android.content.ContextWrapper)?.baseContext}.filterIsInstance<androidx.activity.ComponentActivity>().first()
            SideEffect{host.enableEdgeToEdge()}
            val display=remember{IdentityAppearance(ctx).also{it.choose("fr")}}
            CompositionLocalProvider(LocalAppearance provides display){AlphaDesignTheme("dark"){JoblyDesk(onExit={})}}
        }
        await("login-submit")
        for(key in listOf("en","ar")){
            control("auth-language").performClick()
            control("auth-language-"+key).performClick()
            ui.waitForIdle()
            picture("horizontal-"+key)
            assertEquals(0,ui.onNodeWithTag("auth-sheet",true).fetchSemanticsNode().config[SemanticsProperties.VerticalScrollAxisRange].maxValue().toInt())
            control("native/join").assertIsDisplayed()
            control("desk-user").assertIsDisplayed()
        }
    }
}
