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

import androidx.test.platform.app.InstrumentationRegistry
import android.content.Intent
import android.net.Uri
import androidx.lifecycle.Lifecycle
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import java.io.File
import android.view.FrameMetrics

class LiquidTest {
    @get:Rule val ui=createComposeRule()
    private val ctx=InstrumentationRegistry.getInstrumentation().targetContext
    private lateinit var host:androidx.activity.ComponentActivity
    private lateinit var view:android.view.View
    private val dir by lazy{File(ctx.filesDir,"motion").apply{mkdirs()}}
    private fun node(tag:String)=ui.onNodeWithTag(tag,true)
    private fun click(tag:String)=node(tag).performSemanticsAction(SemanticsActions.OnClick)
    private fun back()=ui.runOnUiThread{host.onBackPressedDispatcher.onBackPressed()}
    @Composable private fun timedDesk(content:@Composable ()->Unit){
        val start=remember{ui.mainClock.currentTime}
        val flow=remember{FormFlow{authEpoch+750L+ui.mainClock.currentTime-start}}
        CompositionLocalProvider(LocalFormFlow provides flow,content=content)
    }
    private fun open(lang:String="fr",dark:Boolean=false,scale:Float=1f) {
        check(!BuildConfig.JOBLY_PRODUCTION_ORIGIN)
        ui.setContent{
            val context=LocalContext.current
            view=LocalView.current
            host=generateSequence<android.content.Context>(context){(it as? android.content.ContextWrapper)?.baseContext}.filterIsInstance<androidx.activity.ComponentActivity>().first()
            SideEffect{host.enableEdgeToEdge()}
            val prefs=remember{IdentityAppearance(context).also{
                it.choose(lang);it.selectProfile("talent")
                if(it.mode!=if(dark)"dark" else "light")it.flip(!dark)
            }}
            CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density,scale),LocalAppearance provides prefs){
                AlphaDesignTheme(prefs.mode){ timedDesk { JoblyDesk(onExit={}) } }
            }
        }
        ui.waitForIdle()
        node("desk-user").assertExists()
    }
    private fun frame(name:String) {
        val bitmap=ui.onRoot().captureToImage().asAndroidBitmap()
        val sheet=node("auth-sheet").fetchSemanticsNode().boundsInRoot
        File(dir,name+".txt").writeText(listOf(sheet.left,sheet.top,sheet.right,sheet.bottom).joinToString(" "))
        File(dir,name+".png").outputStream().use{check(bitmap.compress(Bitmap.CompressFormat.PNG,100,it))}
    }
    @Test fun stable(){
        open()
        check(!authMotion())
        frame("login")
        click("native/join")
        node("join-continue").assertIsDisplayed()
        frame("signup")
        back()
        node("desk-user").assertIsDisplayed()
        frame("return")
    }
    private fun sweep(lang:String,dark:Boolean,scale:Float,movie:Boolean=false){
        open(lang,dark,scale)
        check(authMotion())
        val key=lang+(if(dark)"D" else "L")
        node("auth-accessibility").assertHasClickAction()
        ui.mainClock.autoAdvance=false
        try {
            ui.mainClock.advanceTimeBy(960)
            for(side in listOf("in","out")){
                val name=key+side
                frame(name+"00")
                if(side=="in") click("native/join") else back()
                val intervals=if(movie)16 else 4
                for(i in 1..intervals){
                    ui.mainClock.advanceTimeBy(if(movie)32 else 128)
                    if(i==2)node(if(side=="in")"native-signup-lastName" else "desk-user").assertIsEnabled()
                    frame(name+i.toString().padStart(2,'0'))
                }
                ui.mainClock.advanceTimeBy(128)
                frame(name+"end")
            }
        } finally {ui.mainClock.autoAdvance=true}
        node("desk-user").assertIsDisplayed()
    }
    @Test fun french()=sweep("fr",false,1f,true)
    @Test fun english()=sweep("en",true,1f)
    @Test fun arabicLarge()=sweep("ar",true,2f)
    @Test fun reverseAndType(){
        open()
        ui.mainClock.autoAdvance=false
        try{
            click("native/join")
            ui.mainClock.advanceTimeBy(128)
            back()
            ui.mainClock.advanceTimeBy(128)
            click("native/join")
            ui.mainClock.advanceTimeBy(144)
            node("native-signup-lastName").performTouchInput{click()}
        }finally{ui.mainClock.autoAdvance=true}
        val field=node("native-signup-lastName")
        field.performTextInput("Exemple")
        field.assertIsFocused().assertTextContains("Exemple")
        fun ime()=ViewCompat.getRootWindowInsets(view)?.isVisible(WindowInsetsCompat.Type.ime())==true
        ui.waitUntil(10000){ime()}
        InstrumentationRegistry.getInstrumentation().uiAutomation.performGlobalAction(android.accessibilityservice.AccessibilityService.GLOBAL_ACTION_BACK)
        ui.waitUntil(10000){!ime()}
        field.assertTextContains("Exemple")
        back()
        node("desk-user").assertExists()
        click("native/auth/recovery")
        node("recovery-stage-request").assertExists()
        back()
        node("login-submit").assertExists()
    }
    @Test fun timing(){
        open()
        val times=java.util.concurrent.CopyOnWriteArrayList<Long>()
        val listener=android.view.Window.OnFrameMetricsAvailableListener{_,m,_ ->
            times.add(m.getMetric(FrameMetrics.TOTAL_DURATION)/1000L)
        }
        ui.runOnUiThread{host.window.addOnFrameMetricsAvailableListener(listener,android.os.Handler(android.os.Looper.getMainLooper()))}
        ui.mainClock.autoAdvance=false
        try {
            repeat(2){
                click("native/join")
                repeat(36){ui.mainClock.advanceTimeByFrame();Thread.sleep(16)}
                back()
                repeat(36){ui.mainClock.advanceTimeByFrame();Thread.sleep(16)}
            }
        }finally{ui.mainClock.autoAdvance=true;ui.runOnUiThread{host.window.removeOnFrameMetricsAvailableListener(listener)}}
        check(times.isNotEmpty())
        File(dir,"timing.txt").writeText(times.joinToString(" "))
        node("login-submit").assertIsDisplayed()
    }
}

class Return14Test {
    @get:Rule val ui=createAndroidComposeRule<androidx.activity.ComponentActivity>()
    private val context get()=ui.activity
    private val fake=IdentityTransport().apply{setup=true}
    private val session=JoblySession(fake)
    private val instrument=InstrumentationRegistry.getInstrumentation()
    private val previous get()=InstrumentationRegistry.getArguments().getString("edition")=="baseline"
    @org.junit.Before fun reset(){
        check(!BuildConfig.JOBLY_PRODUCTION_ORIGIN)
        JoblyCredentials.clear(context,JoblyCredentials.REFRESH)
        JoblyGoogle.cancel(context)
    }
    @org.junit.After fun clean(){reset()}
    private fun resumed():Uri {
        val owner=object:androidx.lifecycle.LifecycleOwner {
            override val lifecycle=androidx.lifecycle.LifecycleRegistry.createUnsafe(this)
        }
        ui.runOnUiThread{owner.lifecycle.currentState=Lifecycle.State.RESUMED}
        ui.setContent{
            CompositionLocalProvider(androidx.lifecycle.compose.LocalLifecycleOwner provides owner){
                AlphaDesignTheme("light"){EntryLogin(session,DeskLanguage(false),"fr",{},"","",{}){error("unexpected grant")}}
            }
        }
        ui.waitForIdle()
        val ctx=context
        val url=kotlinx.coroutines.runBlocking { session.prepareGoogle(ctx,"talent",false) }
        val uri=Uri.parse(checkNotNull(url.getQueryParameter("redirect_to"))+"&code=synthetic-code-a")
        assertTrue(session.googlePending)
        ui.mainClock.autoAdvance=false
        ui.runOnUiThread{
            owner.lifecycle.handleLifecycleEvent(Lifecycle.Event.ON_PAUSE)
            owner.lifecycle.handleLifecycleEvent(Lifecycle.Event.ON_RESUME)
        }
        return uri
    }
    @Test fun lateIntent(){
        val uri=resumed()
        if(previous){
            assertFalse(session.googlePending)
            assertFalse(JoblyGoogle.receive(context,uri))
            ui.mainClock.autoAdvance=true
            ui.onNodeWithTag("login-error").assertExists()
            return
        }
        assertTrue(session.googlePending)
        val ctx=context
        val intent=Intent(Intent.ACTION_VIEW,uri).addCategory(Intent.CATEGORY_BROWSABLE).setPackage(ctx.packageName)
        assertEquals(JoblyGoogleCallback::class.java.name,intent.resolveActivity(ctx.packageManager)?.className)
        // The native receiver is real. Stop only its follow-up launch to keep the synthetic transport.
        val monitor=instrument.addMonitor(JoblyDeskActivity::class.java.name,null,true)
        try {
            ctx.startActivity(intent)
            ui.waitUntil(8000){monitor.hits>0}
        }finally{instrument.removeMonitor(monitor);ui.mainClock.autoAdvance=true}
        ui.waitUntil(8000){ui.onAllNodesWithTag("join-continue").fetchSemanticsNodes().size==1}
        assertEquals(1,fake.exchanges)
        assertFalse(JoblyGoogle.receive(ctx,uri))
        assertTrue(session.role.isBlank())
        ui.onNodeWithTag("native-signup-email").assertTextContains("fixture@example.invalid")
    }
    @Test fun closedBrowser(){
        val uri=resumed()
        ui.mainClock.advanceTimeBy(1400)
        ui.mainClock.autoAdvance=true
        ui.onNodeWithTag("login-error").assertExists()
        assertFalse(JoblyGoogle.receive(context,uri))
        assertFalse(session.googlePending)
        assertEquals(0,fake.exchanges)
    }
    @Test fun accessAfterCancel(){
        resumed()
        ui.mainClock.advanceTimeBy(1400)
        ui.mainClock.autoAdvance=true
        ui.waitForIdle()
        val ctx=context
        kotlinx.coroutines.runBlocking {
            fake.reject=true
            try{session.passwordLogin(ctx,"fixture@example.invalid","sample-fixture","talent",true);fail()}
            catch(e:JoblyFailure){assertEquals(401,e.status)}
            assertNull(JoblyCredentials.read(ctx,JoblyCredentials.REFRESH))
            assertTrue(session.role.isBlank())
            fake.reject=false
            fake.role="RECRUITER"
            try{ session.passwordLogin(ctx,"fixture@example.invalid","sample-fixture","talent",true); fail() }
            catch(e:JoblyFailure){assertEquals(403,e.status)}
            assertTrue(session.role.isBlank())
            assertNull(JoblyCredentials.read(ctx,JoblyCredentials.REFRESH))
            fake.role="TALENT"
            session.passwordLogin(ctx," fixture@example.invalid ","sample-fixture","talent",false)
            assertEquals("talent",session.role)
            assertNull(JoblyCredentials.read(ctx,JoblyCredentials.REFRESH))
            assertNotNull(session.serverTime.bounds())
            session.close()
            fake.skew=-84000L
            session.passwordLogin(ctx,"fixture@example.invalid","sample-fixture","talent",true)
            assertEquals("talent",session.role)
            assertNotNull(session.serverTime.bounds())
            assertNotNull(JoblyCredentials.read(ctx,JoblyCredentials.REFRESH))
            assertNull(JoblyCredentials.read(ctx,JoblyCredentials.BROWSER))
        }
    }
    private class IdentityTransport:JoblyTransport {
        var skew=84000L
        override suspend fun authenticated(path:String,method:String,body:JSONObject?,bearer:String,time:JoblyServerTime):JSONObject {
            check(path=="/me")
            val tick=time.tick()
            check(time.observe(tick,tick,System.currentTimeMillis()/1000L*1000L+skew,"0","private, no-store","MISS"))
            return request(path,method,body,bearer)
        }
        var owner="synthetic_user"
        var role="TALENT"
        var reject=false
        var setup=false
        var challenge=""
        var refreshes=0
        var exchanges=0
        var logouts=0
        var legacy=false
        var completed=false
        fun tokens()=JSONObject().put("access_token","synthetic-access").put("refresh_token","synthetic-refresh-"+refreshes)
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
            if(reject)throw JoblyFailure(401)
            val b=body?:JSONObject()
            return when(path) {
                "/auth/android-login","/auth/username/login"->{
                    check(bearer.isEmpty() && method=="POST" && b.getString("password")=="sample-fixture")
                    legacy=path=="/auth/username/login"
                    check(b.getString("username")==if(legacy)"legacy-12" else "fixture@example.invalid")
                    tokens()
                }
                "/auth/android-session"->when(b.getString("action")){
                    "start"->{
                        challenge=b.getString("challenge")
                        val state=b.getString("state")
                        check(challenge.length==43 && state.length==43 && state!=challenge && !b.has("verifier"))
                        val url=Uri.parse("https://test.supabase.co/auth/v1/authorize").buildUpon()
                            .appendQueryParameter("provider","google")
                            .appendQueryParameter("redirect_to","com.jobly.android://oauth/callback?state="+state)
                            .appendQueryParameter("code_challenge",challenge)
                            .appendQueryParameter("code_challenge_method","s256").build()
                        JSONObject().put("url",url.toString())
                    }
                    "exchange"->{
                        check(b.getString("code")=="synthetic-code-a" && JoblyGoogle.challenge(b.getString("verifier"))==challenge)
                        exchanges++
                        tokens()
                    }
                    "refresh"->{
                        check(b.getString("refresh_token")=="synthetic-refresh-"+refreshes)
                        refreshes++
                        tokens()
                    }
                    "logout"->{check(bearer=="synthetic-access");logouts++;JSONObject().put("ok",true)}
                    else->error("unknown action")
                }
                "/auth/android-google"->{
                    check(bearer=="synthetic-access")
                    JSONObject().put("needsSetup",setup).put("email","fixture@example.invalid")
                }
                "/auth/complete-signup"->{
                    check(bearer=="synthetic-access" && b.getBoolean("privacyAccepted") && !b.has("role"))
                    completed=true
                    JSONObject().put("ok",true)
                }
                "/me"->{
                    check(bearer=="synthetic-access" && method=="GET")
                    JSONObject().put("user",JSONObject().put("role",role).put("authUserId",owner))
                        .put("capabilities",JSONObject().put("canSwitchAdmin",false).put("canBootstrap",false))
                }
                else->error("Unexpected endpoint")
            }
        }
    }

}
