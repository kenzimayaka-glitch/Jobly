package com.jobly.android

import androidx.compose.runtime.*
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

import androidx.compose.foundation.layout.Box
import androidx.compose.material3.Surface
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.graphics.toArgb

class JoblyMotionStatesTest {
    @get:Rule val ui=createComposeRule()

    @Test fun animatedGauge()=compare(true)
    @Test fun reducedGauge()=compare(false)
    private fun compare(motion:Boolean){
        val score=mutableStateOf(20)
        val prefix=if(motion)"J-082-tween" else "J-082-reduced"
        ui.setContent{AlphaDesignTheme("light",motion=motion){
            Surface{Box(Modifier.testTag("gauge")){
                DeskMatchGauge(JSONObject().put("id","same").put("matchPercent",score.value),DeskLanguage(true))
            }}
        }}
        fun pixels():IntArray{
            val im=ui.onNodeWithTag("gauge").captureToImage().toPixelMap()
            return IntArray(im.width*im.height){i->im[i%im.width,i/im.width].toArgb()}
        }
        ui.onNodeWithText("Match · 20 %").assertIsDisplayed()
        val start=pixels()
        ui.mainClock.autoAdvance=false
        try{
            ui.runOnIdle{score.value=91}
            ui.mainClock.advanceTimeBy(96)
            ui.waitForIdle()
            ui.onNodeWithText("Match · 91 %").assertIsDisplayed()
            val mid=pixels()
            saveFrame016(prefix+"-96")
            ui.mainClock.advanceTimeBy(320)
            ui.waitForIdle()
            val end=pixels()
            saveFrame016(prefix+"-416")
            assertEquals(start.size,end.size)
            val changed=(start.size/2 until start.size).count{start[it]!=end[it]}
            val early=(start.size/2 until start.size).count{mid[it]!=end[it]}
            assertTrue("Gauge must change",changed>100)
            if(motion)assertTrue("Expected intermediate gauge: $early / $changed",early in 1 until changed)
            else assertEquals(0,early)
        }finally{ui.mainClock.autoAdvance=true}
    }

    @Test fun documents(){
        val route=mutableStateOf("/legal/privacy")
        var returns=0
        ui.setContent{AlphaDesignTheme("dark",motion=true){
            key(route.value){NativePublicPage(route.value,{returns++},english=true)}
        }}
        for((id,path) in listOf("075" to "/legal/privacy","076" to "/legal/terms")){
            ui.runOnIdle{route.value=path}
            val list=ui.onNode(hasScrollToIndexAction())
            val doc=nativePublicDocument(path,true)
            ui.onNodeWithText(doc.title).assertIsDisplayed()
            repeat(5){list.performTouchInput{swipeUp(durationMillis=320)};ui.waitForIdle()}
            ui.onNodeWithText(doc.sections.last().heading).assertIsDisplayed()
            saveFrame016("J-$id-end")
            repeat(5){list.performTouchInput{swipeDown(durationMillis=320)};ui.waitForIdle()}
            ui.onNodeWithText(doc.title).assertIsDisplayed()
            ui.onNodeWithText("← Back to JOBLY").performClick()
        }
        for((path,action) in listOf("/download" to "Open JOBLY","/decouvrir-jobly" to "Discover Jobly →")){
            ui.runOnIdle{route.value=path}
            ui.onNodeWithText(action).performClick()
        }
        ui.runOnIdle{assertEquals(4,returns)}
    }

    @Test fun emptyRequests()=empty(Desk.STATUS,"041","No request yet.")
    @Test fun emptyGmail()=empty(Desk.GMAIL,"044","No connected account")
    @Test fun emptyBrain()=empty(Desk.BRAIN,"046","No entries.",3)
    @Test fun zeroFinance()=empty(Desk.FINANCE,"008","0",6)
    private fun empty(page:Desk,id:String,label:String,count:Int=1){
        val session=JoblySession(object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                if(path=="/auth/username/login")return JSONObject().put("access_token","fixture")
                if(path=="/me")return JSONObject().put("user",JSONObject().put("role",if(id=="008")"admin" else "talent").put("authUserId","sample"))
                assertEquals("GET",method)
                assertTrue(path.startsWith(page.api))
                if(page==Desk.STATUS)throw JoblyFailure(404)
                val sources=JSONObject()
                for(k in listOf("payments","manualProofs","subscriptions","commissions","mobilityTransactions","smsReceipts"))
                    sources.put(k,JSONObject().put("available",true).put("total",0))
                return JSONObject("""{"connected":false,"context":{"goals":[],"missions":[],"reviews":[]}}""").put("sources",sources)
            }
        })
        runBlocking{session.login("fixture","local")}
        ui.setContent{AlphaDesignTheme("light",motion=true){
            DeskContent(session,DeskLanguage(true),page,{fail()},{fail()})
        }}
        ui.waitUntil(12000){ui.onAllNodesWithText(label).fetchSemanticsNodes().size==count}
        ui.onAllNodesWithText(label)[count-1].performScrollTo().assertIsDisplayed()
        saveFrame016("J-$id-none")
    }
}
