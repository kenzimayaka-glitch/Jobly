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

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance

class Accent15Test {
    @get:Rule val ui=createComposeRule()
    private val ctx=InstrumentationRegistry.getInstrumentation().targetContext
    private lateinit var host:androidx.activity.ComponentActivity
    private lateinit var prefs:IdentityAppearance
    private fun node(tag:String)=ui.onNodeWithTag(tag,true)
    private fun press(tag:String)=node(tag).performSemanticsAction(SemanticsActions.OnClick)
    private fun fill(tag:String,v:String)=node(tag).performTextReplacement(v)
    private fun back()=ui.runOnUiThread{host.onBackPressedDispatcher.onBackPressed()}
    private fun ratio(img:Bitmap,rgb:Int):Float {
        val pixels=IntArray(img.width*img.height)
        img.getPixels(pixels,0,img.width,0,0,img.width,img.height)
        return pixels.count{it==rgb}.toFloat()/pixels.size
    }
    private fun color(n:SemanticsNodeInteraction,expected:Int,neutral:Boolean=false) {
        val bmp=n.captureToImage().asAndroidBitmap()
        val p=ratio(bmp,expected)
        if(neutral)check(p<.01f){"Unexpected selected fill $p"} else {
            check(p>.38f){"Missing accent $p at ${bmp.width} x ${bmp.height}"}
            check(ratio(bmp,0xff101c34.toInt())>.0003f){"Missing label ink"}
            check((Color(expected).luminance()+.05f)/(Color(0xff101c34).luminance()+.05f)>4.5f)
        }
    }
    private fun photo(name:String) {
        val image=ui.onRoot().captureToImage().asAndroidBitmap()
        val small=Bitmap.createScaledBitmap(image,360,360*image.height/image.width,true)
        val folder=File(ctx.filesDir,"accents").apply{mkdirs()}
        File(folder,name+".png").outputStream().use{small.compress(Bitmap.CompressFormat.PNG,100,it)}
    }
    private fun checkPair(dark:Boolean){
        check(!BuildConfig.JOBLY_PRODUCTION_ORIGIN)
        ui.setContent{
            val context=LocalContext.current
            host=generateSequence<android.content.Context>(context){(it as? android.content.ContextWrapper)?.baseContext}.filterIsInstance<androidx.activity.ComponentActivity>().first()
            SideEffect{host.enableEdgeToEdge()}
            prefs=remember{IdentityAppearance(context).also{it.choose("fr");it.selectProfile("talent");if(it.mode!=if(dark)"dark" else "light")it.flip(!dark)}}
            CompositionLocalProvider(LocalAppearance provides prefs){AlphaDesignTheme(prefs.mode){JoblyDesk(onExit={})}}
        }
        ui.waitForIdle()
        val yellow=0xffffd600.toInt()
        val blue=0xffb7d8ff.toInt()
        for(role in listOf("talent","recruiter")){
            val other=if(role=="talent")"recruiter" else "talent"
            val expected=if(role=="talent")yellow else blue
            val prefix=if(dark)"night-" else "day-"
            if(role!="talent")press("role-"+role)
            node("role-"+role).assertIsSelected()
            node("role-"+other).assertIsNotSelected()
            ui.waitForIdle()
            assertEquals(role,IdentityAppearance(ctx).profile)
            color(node("role-"+role),expected)
            color(node("role-"+other),yellow,true)
            color(node("role-"+other),blue,true)
            fill("desk-user","fixture@example.invalid")
            fill("desk-password","synthetic-only")
            node("login-submit").assertIsEnabled()
            color(node("login-submit"),expected)
            photo(prefix+role+"-login")
            press("native/join")
            color(node("join-continue"),expected)
            photo(prefix+role+"-join")
            fill("native-signup-lastName","Test")
            fill("native-signup-firstName","Exemple")
            fill("native-signup-phone","000000000")
            fill("native-signup-email","fixture@example.invalid")
            press("join-continue")
            val consent=node("native-signup-consent").performScrollTo()
            consent.performSemanticsAction(SemanticsActions.OnClick)
            val send=ui.onNodeWithText("Recevoir mon code").performScrollTo().assertIsEnabled()
            color(send,expected)
            photo(prefix+role+"-next")
            back()
            node("role-"+role).assertIsSelected()
            press("native/auth/recovery")
            color(node("recovery-submit-request"),expected)
            photo(prefix+role+"-recover")
            back()
            node("role-"+role).assertIsSelected()
        }
        press("role-talent")
        node("role-talent").assertIsSelected()
        assertEquals("talent",IdentityAppearance(ctx).profile)
        color(node("role-talent"),yellow)
    }
    @Test fun day()=checkPair(false)
    @Test fun night()=checkPair(true)
}
