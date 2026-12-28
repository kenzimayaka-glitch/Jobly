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

class Recovery14Test {
    @get:Rule val ui=createComposeRule()
    private fun node(tag:String)=ui.onNodeWithTag(tag,true)
    private fun click(tag:String)=node(tag).performSemanticsAction(SemanticsActions.OnClick)
    private val ctx=InstrumentationRegistry.getInstrumentation().targetContext
    private val dir by lazy{File(ctx.filesDir,"motion").apply{mkdirs()}}
    private fun frame(name:String) {
        val bitmap=ui.onRoot().captureToImage().asAndroidBitmap()
        val sheet=node("auth-sheet").fetchSemanticsNode().boundsInRoot
        File(dir,name+".txt").writeText(listOf(sheet.left,sheet.top,sheet.right,sheet.bottom).joinToString(" "))
        File(dir,name+".png").outputStream().use{check(bitmap.compress(Bitmap.CompressFormat.PNG,100,it))}
    }

    private fun exercise(lang:String,scale:Float) {
        check(!BuildConfig.JOBLY_PRODUCTION_ORIGIN && authMotion())
        if(android.os.Build.VERSION.SDK_INT==26) InstrumentationRegistry.getInstrumentation().setInTouchMode(true)
        var page by mutableStateOf(false)
        var now=authEpoch+4990L
        val flow=FormFlow { now }
        lateinit var activity:androidx.activity.ComponentActivity
        val actions=mutableListOf<String>()
        val gateway=object:NativeRecoveryGateway{
            override fun clear(){}
            override suspend fun request(payload:JSONObject):NativeRecoveryReply {
                val op=payload.getString("action")
                actions.add(op)
                val body=when(op){
                    "request"->JSONObject().put("message","accepted")
                    "verify"->JSONObject().put("verified",payload.getString("code")=="012345")
                    "reset"->JSONObject().put("changed",true).put("revocationConfirmed",true)
                    else->error("unexpected")
                }
                return NativeRecoveryReply(200,body)
            }
        }
        ui.setContent{
            val context=LocalContext.current
            activity=generateSequence<android.content.Context>(context){(it as? android.content.ContextWrapper)?.baseContext}.filterIsInstance<androidx.activity.ComponentActivity>().first()
            SideEffect { activity.enableEdgeToEdge() }
            val dark=lang!="fr"
            val prefs=remember{IdentityAppearance(context).also{
                it.choose(lang)
                if(it.mode!=if(dark)"dark" else "light")it.flip(!dark)
            }}
            CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density,scale),LocalFormFlow provides flow,LocalAppearance provides prefs){
                AlphaDesignTheme(prefs.mode){
                    if(!page)EntryLogin(remember{JoblySession()},DeskLanguage(lang=="en",lang=="ar"),lang,{},"","",{check(it=="/auth/recovery");page=true}){}
                    else NativeRecoveryScreen(gateway,true,{page=false},{page=false},NativeIdentityPresentation(lang,true))
                }
            }
        }
        ui.waitForIdle()
        ui.mainClock.autoAdvance=false
        fun transition(name:String,action:()->Unit) {
            val prefix="rec"+lang+name
            frame(prefix+"00")
            action()
            ui.mainClock.advanceTimeBy(80)
            now+=500
            ui.mainClock.advanceTimeBy(128)
            frame(prefix+"01")
            ui.mainClock.advanceTimeBy(144)
            frame(prefix+"02")
            ui.mainClock.advanceTimeBy(320)
            frame(prefix+"03")
            for(tag in listOf("auth-accessibility","auth-logo","auth-theme","auth-language"))node(tag).assertExists()
            assertEquals(4990L,flow.elapsed)
            if(page){
                node("native/legal/terms").assertDoesNotExist()
                node("native/legal/privacy").assertDoesNotExist()
                for(text in listOf("Conditions","Confidentialité","NAXA","Retour à la connexion","Autres options","Back to sign in","Other recovery options"))
                    ui.onNodeWithText(text,substring=true).assertDoesNotExist()
            }
        }
        fun submit(step:String) {
            node("recovery-stage-"+step).assert(SemanticsMatcher.keyIsDefined(SemanticsActions.CustomActions))
            click("recovery-submit-"+step)
        }
        fun back()=ui.runOnUiThread{activity.onBackPressedDispatcher.onBackPressed()}
        try{
            transition("Launch"){click("native/auth/recovery")}
            transition("Back"){back()}
            node("desk-user").assertExists()
            if(lang=="fr"){
                click("native/auth/recovery")
                ui.mainClock.advanceTimeBy(700)
                submit("request")
                ui.mainClock.advanceTimeBy(100)
                node("recovery-message").assertExists()
                assertTrue(actions.isEmpty())
                node("recovery-email").performTextReplacement("fixture@example.invalid")
                ui.mainClock.advanceTimeBy(180)
                node("recovery-email").performImeAction()
                ui.mainClock.advanceTimeBy(320)
                transition("Verify"){submit("request")}
                node("recovery-code").performTextReplacement("012345")
                ui.mainClock.advanceTimeBy(180)
                node("recovery-code").performImeAction()
                ui.mainClock.advanceTimeBy(320)
                transition("Reset"){submit("verify")}
                node("recovery-password").performTextReplacement("example-test-14")
                node("recovery-confirmation").performTextReplacement("example-test-14")
                ui.mainClock.advanceTimeBy(180)
                node("recovery-confirmation").performImeAction()
                ui.mainClock.advanceTimeBy(320)
                transition("Done"){submit("reset")}
                transition("Exit"){
                    val list=node("recovery-stage-done").fetchSemanticsNode().config[SemanticsActions.CustomActions]
                    ui.runOnUiThread{assertTrue(list.single().action())}
                }
                assertEquals(listOf("request","verify","reset"),actions)
            }
            node("desk-user").assertExists()
            now+=10L
            ui.mainClock.advanceTimeBy(96)
            repeat(9){now+=100L;ui.mainClock.advanceTimeBy(128)}
            // At 5.8 s the dissolve ends. Let the original low-frequency caption ticker wake up.
            ui.mainClock.advanceTimeBy(1648)
            assertEquals(5900L,flow.elapsed)
            frame("resumed"+lang)
        }finally{ui.mainClock.autoAdvance=true}
    }
    @Test fun recoveryFrench()=exercise("fr",1f)
    @Test fun recoveryEnglish()=exercise("en",1f)
    @Test fun recoveryArabic()=exercise("ar",2f)
}
