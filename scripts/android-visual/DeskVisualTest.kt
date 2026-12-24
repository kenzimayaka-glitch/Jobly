package com.jobly.android

import android.graphics.Bitmap
import androidx.compose.runtime.*
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.io.File

/** Emulated content viewports, no user accounts, no live requests. Only installed in the dedicated QA job. */
class DeskVisualTest {
    @get:Rule val ui=createComposeRule()
    private class ReadOnly(val role:String):JoblyTransport {
        val requests=java.util.concurrent.CopyOnWriteArrayList<String>()
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
            if(path=="/auth/username/login")return JSONObject().put("access_token","test")
            check(method=="GET" && bearer=="test")
            requests.add(path)
            val response=JSONObject().put("user",JSONObject().put("authUserId","u1").put("role",role).put("firstName","QA"))
            for(name in listOf("jobs","events","communities","items","programs","topMatches","goals","recruitments","applications","reports","promoCodes","submissions","configs","opportunities","talents","tickets","devices","notifications","accounts","workspaces","layers","expenses","messages","roadmap","experiences","commissions","skills","education","gap"))
                response.put(name,org.json.JSONArray())
            if(path=="/me")response.put("capabilities",JSONObject().put("canBootstrap",true))
            return response.put("publicDiscoverable",false).put("profile",JSONObject()).put("readiness",70)
        }
    }


    @Test fun talent()=capture("talent")
    @Test fun partner()=capture("partner")
    @Test fun recruiter()=capture("recruiter")
    @Test fun admin()=capture("admin")

    private fun capture(role:String){
        val folder=File(InstrumentationRegistry.getInstrumentation().targetContext.filesDir,"evidence")
        folder.mkdirs()
        val session=JoblySession(ReadOnly(role))
        runBlocking{session.login("fixture","local")}
        val tabs=Desk.allowed(role)
        val state=mutableStateOf(tabs.first() to 0)
        val en=InstrumentationRegistry.getArguments().getString("locale")=="en"
        val t=DeskLanguage(en)
        ui.setContent{
            val (tab,index)=state.value
            val dark=if(index==0)en else !en
            val density=LocalDensity.current.density
            CompositionLocalProvider(LocalDensity provides Density(density,if(index==0)1f else 1.5f)){
                AlphaDesignTheme(if(dark)"dark" else "light",motion=false){
                    Surface(Modifier.fillMaxSize().testTag("viewport")){
                        key(tab,index){
                            Column(Modifier.safeDrawingPadding()){
                                if(tab==tabs.first())DeskHome(session,t,tabs,{})
                                else {
                                    Text(t.name(tab),Modifier.padding(16.dp),style=MaterialTheme.typography.headlineSmall)
                                    DeskContent(session,t,tab,{},{error("Unexpected session expiry")})
                                }
                            }
                        }
                    }
                }
            }
        }
        for(index in 0..1)for(tab in tabs){
            ui.runOnIdle{state.value=tab to index}
            val tag="ready"+tab.route
            ui.waitUntil(15000){ui.onAllNodesWithTag(tag).fetchSemanticsNodes().isNotEmpty()}
            ui.onNodeWithTag(tag).assertIsDisplayed()
            ui.waitForIdle()
            if(tab==Desk.PUBLISH){
                ui.onNodeWithText(if(en)"Employment and recruitment" else "Emploi & Recrutement",substring=true).assertExists()
                ui.onNodeWithText(if(en)"Find a payment" else "Retrouver un paiement").assertExists()
            }
            val bitmap=ui.onNodeWithTag("viewport").captureToImage().asAndroidBitmap()
            val thumb=Bitmap.createScaledBitmap(bitmap,540,540*bitmap.height/bitmap.width,true)
            val name=role+"_"+tab.name+"_"+(if(en)"en" else "fr")+"_"+index+".jpg"
            File(folder,name).outputStream().use{check(thumb.compress(Bitmap.CompressFormat.JPEG,90,it))}
            if(thumb!==bitmap)thumb.recycle()
            bitmap.recycle()
        }
        session.close()
    }
}
