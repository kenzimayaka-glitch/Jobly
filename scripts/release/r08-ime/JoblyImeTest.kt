package com.jobly.android

import android.graphics.Bitmap
import android.os.SystemClock
import android.view.WindowInsets
import android.view.WindowManager
import android.view.inputmethod.InputMethodManager
import androidx.activity.ComponentActivity
import androidx.activity.enableEdgeToEdge
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.io.File
import java.util.Locale
import java.util.concurrent.CopyOnWriteArrayList

/** API 35. Use the real JoblyDesk content with a synthetic, offline transport.
 * Never capture JoblyDeskActivity itself, which protects account data with FLAG_SECURE. */
class JoblyImeTest {
    @get:Rule val ui=createAndroidComposeRule<ComponentActivity>()
    private val t=DeskLanguage(Locale.getDefault().language=="en")
    private val reads=CopyOnWriteArrayList<String>()

    private fun openHome(){
        val session=JoblySession(object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                if(path=="/auth/username/login" && method=="POST")return JSONObject().put("access_token","fixture")
                check(method=="GET" && bearer=="fixture")
                reads.add(path)
                return JSONObject(when(path){
                    "/me" -> """{"user":{"authUserId":"qa-ime","role":"talent","firstName":"Camille"}}"""
                    "/profile" -> """{"user":{"displayName":"Camille Démo","email":"qa@example.invalid"},"profile":{"headline":"Analyste"},"experiences":[],"education":[],"skills":[]}"""
                    "/applications" -> """{"applications":[]}"""
                    "/jobs?page=1&limit=20" -> """{"jobs":[],"totalAvailable":0}"""
                    "/jobs?page=1&limit=20&q=Analyste+QA" -> """{"jobs":[{"id":"jobQA","title":"Analyste QA","companyName":"Atelier","source":"recruiter"}],"totalAvailable":1}"""
                    "/events/payments/ref64/manual" -> """{"payment":{"id":"ref64","status":"PENDING","amount":2500,"currency":"XAF","createdAt":"2026-12-19T09:00:00Z"}}"""
                    else -> error("Unexpected fixture request")
                })
            }
        })
        runBlocking{session.login("fixture","local")}
        ui.runOnUiThread{
            ui.activity.enableEdgeToEdge()
            ui.activity.window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)
        }
        ui.setContent{AlphaDesignTheme("light",motion=false){JoblyDesk(session){error("Unexpected exit")}}}
        ui.waitUntil(12000){listOf("/jobs?page=1&limit=20","/profile","/applications").all{it in reads}}
        ui.onNodeWithTag("native-talent-direct").assertIsDisplayed()
    }

    private fun navigate(tab:Desk){
        val back=t("Retour à l’accueil complet","Back to full home")
        ui.onNodeWithText(back).performScrollTo().performClick()
        val screen=ui.onNodeWithTag("ready"+Desk.HOME.route)
        screen.performScrollToNode(hasText(t.name(tab)))
        ui.onNodeWithText(t.name(tab)).performClick()
        ui.waitUntil(12000){ui.onAllNodesWithTag("ready"+tab.route).fetchSemanticsNodes().isNotEmpty()}
    }

    private fun imeBottom()=ui.runOnUiThread{
        val insets=ui.activity.window.decorView.rootWindowInsets
        if(insets!=null && insets.isVisible(WindowInsets.Type.ime()))insets.getInsets(WindowInsets.Type.ime()).bottom else 0
    }

    private fun inputState()=ui.runOnUiThread{
        val activity=ui.activity
        val view=activity.currentFocus
        val manager=activity.getSystemService(InputMethodManager::class.java)
        val insets=activity.window.decorView.rootWindowInsets
        JSONObject().put("focus",view?.javaClass?.simpleName.orEmpty())
            .put("windowFocus",activity.hasWindowFocus())
            .put("acceptingText",manager?.isAcceptingText==true)
            .put("active",view!=null && manager?.isActive(view)==true)
            .put("visible",insets?.isVisible(WindowInsets.Type.ime())==true)
            .put("bottom",insets?.getInsets(WindowInsets.Type.ime())?.bottom?:0)
    }

    private fun input(field:SemanticsNodeInteraction,value:String){
        field.performScrollTo().assertIsDisplayed().performTouchInput{click()}
        ui.waitForIdle()
        SystemClock.sleep(650)
        val device=InstrumentationRegistry.getInstrumentation()
        val before=inputState()
        android.util.Log.i("JoblyIme","After touch: "+before)
        if(imeBottom()<=ui.density.density*120f){
            // Exercise the emulator's actual InputConnection, including when its first soft-keyboard
            // request arrives before the host has window focus. Never synthesise insets.
            field.performClick()
            ui.waitForIdle()
            ui.runOnUiThread{
                val activity=ui.activity
                val view=activity.currentFocus
                val manager=activity.getSystemService(InputMethodManager::class.java)
                if(view!=null && manager!=null){
                    if(!manager.isAcceptingText)manager.restartInput(view)
                    manager.showSoftInput(view,InputMethodManager.SHOW_IMPLICIT)
                    activity.window.insetsController?.show(WindowInsets.Type.ime())
                }
            }
            device.waitForIdleSync()
        }
        field.performTextReplacement(value)
        field.assertIsFocused().assertTextContains(value)
    }

    private fun record(name:String,node:SemanticsNodeInteraction,keyboard:Boolean){
        val deadline=SystemClock.elapsedRealtime()+12000
        while(SystemClock.elapsedRealtime()<deadline){
            val inset=imeBottom()
            if(if(keyboard)inset>ui.density.density*120f else inset==0)break
            SystemClock.sleep(125)
        }
        ui.waitForIdle()
        SystemClock.sleep(450)
        val bounds=node.getUnclippedBoundsInRoot()
        val density=ui.density.density
        val top=bounds.top.value*density
        val bottom=bounds.bottom.value*density
        val bars=ui.runOnUiThread{
            val decor=ui.activity.window.decorView
            val insets=decor.rootWindowInsets.getInsets(WindowInsets.Type.systemBars())
            intArrayOf(insets.top,insets.bottom,decor.height)
        }
        val ime=imeBottom()
        val device=InstrumentationRegistry.getInstrumentation()
        val dir=File(device.targetContext.filesDir,"r08-ime")
        check(dir.isDirectory || dir.mkdirs())
        val meta=JSONObject().put("keyboard",keyboard).put("imeBottom",ime).put("density",density)
            .put("barTop",bars[0]).put("barBottom",bars[1]).put("height",bars[2])
            .put("nodeTop",top.toDouble()).put("nodeBottom",bottom.toDouble())
            .put("inputState",inputState())
        File(dir,name+".json").writeText(meta.toString())
        val frame=requireNotNull(device.uiAutomation.takeScreenshot())
        try{
            File(dir,name+".png").outputStream().use{check(frame.compress(Bitmap.CompressFormat.PNG,100,it))}
        }finally{frame.recycle()}
        node.assertIsDisplayed()
        assertTrue("IME state mismatch: "+meta,if(keyboard)ime>density*120 else ime==0)
        assertTrue("Content outside safe area: "+meta,top>=bars[0]-2 && bottom<=bars[2]-maxOf(ime,bars[1])+2 && bottom>top)
    }

    @Test fun homeKeyboard(){
        openHome()
        val field=ui.onNode(hasSetTextAction())
        input(field,"Analyste QA")
        record("01-accueil-clavier",field,true)
        ui.onNodeWithText(t("Chercher","Search")).performScrollTo().performClick()
        val label=t("Recherche active","Active search")+" · Analyste QA"
        ui.waitUntil(12000){"/jobs?page=1&limit=20&q=Analyste+QA" in reads && ui.onAllNodesWithTag("ready/jobs").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithTag("ready/jobs").performScrollToNode(hasText(label))
        record("02-recherche",ui.onNodeWithText(label),false)
    }

    @Test fun paymentKeyboard(){
        openHome()
        navigate(Desk.PUBLISH)
        ui.onNodeWithText(t("Retrouver un paiement","Find a payment")).performScrollTo().performClick()
        val field=ui.onNode(hasSetTextAction())
        input(field,"ref64")
        record("03-paiement-clavier",field,true)
        ui.onNodeWithText(t("Consulter","View")).performScrollTo().performClick()
        ui.waitUntil(12000){ui.onAllNodesWithText("2500 · XAF").fetchSemanticsNodes().isNotEmpty()}
        assertEquals(1,reads.count{it=="/events/payments/ref64/manual"})
        field.assertIsNotFocused()
        val state=ui.onNodeWithText(t("En attente","Pending")).performScrollTo()
        record("04-paiement-lu",state,false)
    }

    @Test fun cvKeyboard(){
        openHome()
        navigate(Desk.CVS)
        ui.onNodeWithText(t("Préparer une variante","Prepare a version")).performScrollTo().performClick()
        val field=ui.onNodeWithTag("desk-cv-headline")
        input(field,"Analyste logistique")
        record("05-cv-clavier",field,true)
    }
}
