package com.jobly.android

import android.graphics.Bitmap
import android.os.SystemClock
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.io.File
import java.util.concurrent.CopyOnWriteArrayList

/** Isolated Android 15. Real screens, synthetic responses. No external account or document. */
class Identity015Test {
    @get:Rule val ui = createComposeRule()
    private val fr = DeskLanguage(false)
    private val dark = mutableStateOf(false)
    private val requests = CopyOnWriteArrayList<String>()

    private fun capture(name:String) {
        ui.waitForIdle()
        SystemClock.sleep(450)
        val device=InstrumentationRegistry.getInstrumentation()
        // Android may still be composing the new activity's first frame after
        // Compose becomes idle. Keep only a real, non-uniform device frame.
        fun stableFrame():Bitmap {
            repeat(16) {
                SystemClock.sleep(350)
                val frame=device.uiAutomation.takeScreenshot() ?: return@repeat
                val reference=frame.getPixel(frame.width/2,frame.height/2)
                var varied=0
                for(y in frame.height/10 until frame.height*9/10 step 24){
                    for(x in 0 until frame.width step 24){
                        val sample=frame.getPixel(x,y)
                        if(kotlin.math.abs(android.graphics.Color.green(sample)-
                            android.graphics.Color.green(reference))>35) varied++
                    }
                }
                if(varied>=25)return frame
                frame.recycle()
            }
            error("The device did not render a non-blank frame for $name")
        }
        val bitmap=stableFrame()
        try {
            val dir=File(device.targetContext.filesDir,"identity015")
            check(dir.isDirectory || dir.mkdirs())
            val file=File(dir,"$name.png")
            check(!file.exists())
            file.outputStream().use { check(bitmap.compress(Bitmap.CompressFormat.PNG,100,it)) }
        } finally { bitmap.recycle() }
    }
    @Test fun login() {
        ui.setContent { AlphaDesignTheme("light",motion=false){ JoblyDesk { } } }
        ui.onNodeWithTag("desk-user").assertExists()
        capture("login")
        ui.onNodeWithTag("native/join").performScrollTo().performClick()
        ui.onNodeWithTag("native-signup-email").assertExists()
        capture("join")
        ui.onNodeWithTag("native-signup-close").performScrollTo().performClick()
        ui.onNodeWithTag("native/auth/recovery").performScrollTo().performClick()
        capture("recovery")
    }
    @Test fun otp(){
        val api=object:JoblyTransport {
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
                check(path=="/auth/android-signup")
                return if(body?.optString("action")=="start") JSONObject().put("requested",true) else JSONObject().put("access_token","fixture")
            }
        }
        ui.setContent { AlphaDesignTheme("dark",motion=false){ JoinJobly(fr,api){} } }
        ui.onNodeWithTag("native-signup-email").performScrollTo().performTextInput("demo@example.org")
        ui.onNodeWithTag("native-signup-consent").performScrollTo().performClick()
        ui.onNodeWithTag("terms-accept").performScrollTo().performClick()
        ui.onNodeWithText("Recevoir mon code").performScrollTo().performClick()
        ui.waitUntil(12000){ui.onAllNodesWithText("Vérifiez votre e-mail").fetchSemanticsNodes().isNotEmpty()}
        capture("otp")
        val edits=ui.onAllNodes(hasSetTextAction())
        edits[0].performScrollTo().performTextReplacement("123456")
        edits[1].performScrollTo().performTextReplacement("Example-015")
        edits[2].performScrollTo().performTextReplacement("Example-015")
        ui.onNodeWithText("Vérifier mon adresse").performScrollTo().performClick()
        ui.waitUntil(12000){ui.onAllNodesWithTag("native-signup-firstName").fetchSemanticsNodes().isNotEmpty()}
        capture("profile")
    }
    @Test fun activation(){
        ui.setContent { AlphaDesignTheme("light",motion=false){ JoblyDesk {} } }
        ui.onNodeWithTag("native/auth/activation").performScrollTo().performClick()
        ui.onNodeWithTag("activation-stage-code").assertExists()
        capture("activation")
    }
}
