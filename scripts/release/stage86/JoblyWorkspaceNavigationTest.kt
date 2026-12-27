package com.jobly.android

import android.content.res.Configuration
import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class JoblyWorkspaceNavigationTest {
    @get:Rule val ui=createAndroidComposeRule<ComponentActivity>()
    @Test fun talent()=journey("talent")
    @Test fun partner()=journey("partner")
    @Test fun recruiter()=journey("recruiter")
    @Test fun admin()=journey("admin")

    private fun journey(role:String) {
        assertEquals(Configuration.ORIENTATION_LANDSCAPE,ui.activity.resources.configuration.orientation)
        val fixture=DeskRenderTest.ReadOnly(role)
        val session=JoblySession(fixture)
        runBlocking{session.login("fixture","local")}
        val tabs=Desk.allowed(role)
        val home=tabs.first()
        val enabled=mutableStateOf(true)
        val stack=mutableStateOf(listOf(home))
        val t=DeskLanguage(false)
        fixture.tab=home
        ui.setContent{
            AlphaDesignTheme("dark",enabled.value){
                Surface(Modifier.fillMaxSize().safeDrawingPadding()){
                    WorkspaceNavigation(stack.value,{stack.value=listOf(home)}){p->
                        if(p==home) DeskHome(session,t,tabs,{})
                        else DeskContent(session,t,p,{},{error("unexpected expiry")})
                    }
                }
            }
        }
        ui.waitForIdle()
        fun stage(p:Desk)=ui.onNodeWithTag("stage"+p.route,true)
        fun x(p:Desk)=stage(p).fetchSemanticsNode().positionInRoot.x
        val base=x(home)
        saveFrame016(routeID.getValue(home.route)+"-"+role+"-wide")
        ui.mainClock.autoAdvance=false
        fun move(p:Desk){
            ui.runOnIdle{fixture.tab=p;stack.value=if(p==home)listOf(home) else listOf(home,p)}
            ui.mainClock.advanceTimeBy(80)
            ui.waitForIdle()
        }
        fun finish(p:Desk){
            ui.mainClock.advanceTimeBy(320)
            ui.waitForIdle()
            assertEquals(base,x(p),1f)
            ui.onNodeWithTag("ready"+p.route).assertIsDisplayed()
        }
        try{
            for(p in tabs.drop(1)){
                val id=routeID.getValue(p.route)
                android.util.Log.i("JoblyRoute","begin "+role+" "+id)
                move(p)
                val entry=x(p)-base
                assertTrue("forward "+id+" "+entry,entry>0f)
                move(home)
                finish(home)
                stage(p).assertDoesNotExist()
                move(p)
                finish(p)
                saveFrame016(id+"-"+role+"-wide")
                move(home)
                val exit=x(home)-base
                assertTrue("pop "+id+" "+exit,exit<0f)
                finish(home)
                stage(p).assertDoesNotExist()
                ui.runOnIdle{enabled.value=false}
                ui.mainClock.advanceTimeBy(48)
                move(p)
                assertEquals(base,x(p),1f)
                move(home)
                assertEquals(base,x(home),1f)
                ui.runOnIdle{enabled.value=true}
                ui.mainClock.advanceTimeBy(48)
                android.util.Log.i("JoblyRoute","passed "+role+" "+id+" forward="+entry+" return="+exit)
            }
        }finally{
            ui.mainClock.autoAdvance=true
            ui.runOnIdle{session.close()}
        }
    }
}
