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
import android.graphics.Canvas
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
                AlphaDesignTheme(prefs.mode){JoblyDesk(onExit={})}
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
