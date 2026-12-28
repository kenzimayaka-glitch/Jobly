package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.key
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

/** Isolated rendering only. No assertion of parity, backend availability or production data. */
class JiaAccessTest {
    @get:Rule val ui=createComposeRule()

    private class ReadOnly(val role:String):JoblyTransport {
        val hold=kotlinx.coroutines.CompletableDeferred<Unit>()
        var offline=false
        val requests=java.util.concurrent.CopyOnWriteArrayList<String>()
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
            if(path=="/auth/username/login")return JSONObject().put("access_token","test")
            check(method=="GET" && bearer=="test")
            requests.add(path)
            if(path.startsWith("/jia/conversations")){
                hold.await()
                if(offline)throw java.net.UnknownHostException()
            }
            if(path=="/partner/native-referral?view=/partner/payment&page=1")return JSONObject("""{"route":"/partner/payment","history":[],"totals":{"payable":0,"pending":0,"paid":0},"page":1,"hasNext":false,"hasPrevious":false}""")
            val response=JSONObject().put("user",JSONObject().put("authUserId","u1").put("role",role).put("firstName","QA"))
            for(name in listOf("jobs","events","communities","items","programs","topMatches","goals","recruitments","applications","reports","promoCodes","submissions","configs","opportunities","talents","tickets","devices","notifications","accounts","workspaces","layers","expenses","messages","roadmap","experiences","commissions","skills","education","gap"))
                response.put(name,org.json.JSONArray())
            return response.put("publicDiscoverable",false).put("profile",JSONObject()).put("readiness",70)
        }
    }

    private fun checkRoute(tab:Boolean){
        val fake=ReadOnly("talent")
        fake.offline=tab
        val session=JoblySession(fake)
        runBlocking{session.login("fixture","local")}
        assertEquals(Desk.JIA,Desk.allowed("talent")[2])
        assertFalse(Desk.JIA in Desk.allowed("recruiter"))
        assertFalse(Desk.JIA in Desk.allowed("admin"))
        ui.setContent{AlphaDesignTheme("light",motion=false){JoblyDesk(session){}}}
        fun waitTag(tag:String){
            ui.waitUntil(15000){ui.onAllNodesWithTag(tag).fetchSemanticsNodes().isNotEmpty()}
            ui.onNodeWithTag(tag).assertIsDisplayed()
        }
        waitTag("native-talent-direct")
        val entry=ui.onNodeWithContentDescription("J’IA")
        val mid=entry.assertIsDisplayed().fetchSemanticsNode().boundsInRoot.center.x
        val width=ui.onRoot().fetchSemanticsNode().boundsInRoot.width
        assertTrue(mid in width*.4f..width*.6f)
        if(tab)entry.performClick() else ui.onNodeWithText("Parler à J’IA").performScrollTo().assertIsDisplayed().performClick()
        val route="/jia/conversations?ecosystem=TALENT"
        ui.waitUntil(15000){route in fake.requests}
        ui.onNodeWithTag("ready/ai/companion").assertDoesNotExist()
        fake.hold.complete(Unit)
        if(tab){
            waitTag("retry/ai/companion")
            fake.offline=false
            ui.onNodeWithTag("retry/ai/companion").performClick()
        }
        waitTag("ready/ai/companion")
        ui.onNodeWithText("Objectif").assertExists()
        assertEquals(if(tab)2 else 1,fake.requests.count{it==route})
    }
    @Test fun centralTalentTabAndOfflineRetry()=checkRoute(true)
    @Test fun talkToJia()=checkRoute(false)
    @Test fun decodeOutfits(){
        val assets=androidx.test.platform.app.InstrumentationRegistry.getInstrumentation().targetContext.assets
        for(outfit in listOf("blue","white","yellow")){
            for(layer in welcomeLayers(outfit)){
                assets.open("jia/outfits/$outfit/$layer.webp").use{stream->
                    val b=checkNotNull(android.graphics.BitmapFactory.decodeStream(stream))
                    check(b.width>1 && b.height>1)
                    b.recycle()
                }
            }
        }
    }
}
