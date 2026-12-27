package com.jobly.android

import androidx.activity.ComponentActivity
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.Role
import kotlinx.coroutines.runBlocking
import org.junit.Rule
import org.junit.Test
import org.junit.Assert.*

class JoblySystemBackTest {
    @get:Rule val ui=createAndroidComposeRule<ComponentActivity>()
    @Test fun talent()=flow("talent",true)
    @Test fun recruiter()=flow("recruiter",true)
    @Test fun partner()=flow("partner",false)
    @Test fun admin()=flow("admin",false)

    private fun flow(role:String,motion:Boolean){
        val fixture=DeskRenderTest.ReadOnly(role)
        val session=JoblySession(fixture)
        val routes=Desk.allowed(role)
        val home=routes.first()
        val dest=routes[1]
        fixture.tab=home
        runBlocking{session.login("fixture","local")}
        ui.setContent{AlphaDesignTheme(if(motion)"dark" else "light",motion=motion){JoblyDesk(session){error("unexpected exit")}}}
        fun waitFor(tag:String){
            ui.waitUntil(12000){ui.onAllNodesWithTag(tag,true).fetchSemanticsNodes().any{it.boundsInRoot.width>0f}}
            ui.waitForIdle()
            ui.onNodeWithTag(tag,true).assertIsDisplayed()
        }
        fun back(){
            ui.runOnIdle{ui.activity.onBackPressedDispatcher.onBackPressed()}
            ui.waitForIdle()
        }
        val tabs=ui.onAllNodes(SemanticsMatcher.expectValue(SemanticsProperties.Role,Role.Tab))
        waitFor("stage"+home.route)
        if(role=="talent"){
            waitFor("talent-explore")
            ui.onNodeWithTag("talent-explore").performScrollTo().performClick()
        }else{
            tabs.assertCountEquals(5)
            tabs[1].performClick()
        }
        waitFor("ready"+dest.route)
        saveFrame016(role+"-open")
        tabs.assertCountEquals(5)
        tabs[1].assertIsSelected()
        tabs[3].performClick()
        waitFor("stage"+routes[3].route)
        back()
        waitFor("ready"+dest.route)
        tabs[1].assertIsSelected()
        back()
        waitFor("stage"+home.route)
        ui.onNodeWithTag("stage"+dest.route,true).assertDoesNotExist()
        saveFrame016(role+"-return")
        back()
        ui.onNode(isDialog()).assertIsDisplayed()
        ui.onNode(hasText("Annuler") or hasText("Cancel")).performClick()
        waitFor("stage"+home.route)
        assertEquals(role,session.role)
        back()
        ui.onNode(hasText("Déconnexion") or hasText("Sign out")).performClick()
        waitFor("desk-user")
        assertTrue(session.role.isEmpty())
        assertNull(session.termsReceipt)
        ui.onNodeWithTag("stage"+home.route,true).assertDoesNotExist()
    }
}
