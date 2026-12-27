package com.jobly.android

import android.accessibilityservice.AccessibilityServiceInfo
import android.view.View
import androidx.compose.ui.platform.LocalView
import android.view.accessibility.AccessibilityManager
import android.view.accessibility.AccessibilityNodeInfo
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

import androidx.activity.ComponentActivity
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import kotlinx.coroutines.runBlocking

/** Native accessibility actions from an Android service. No spoken text is inferred here. */
class JoblyWorkspaceFocusTest {
    @get:Rule val ui=createAndroidComposeRule<ComponentActivity>()
    @Test fun admin()=flow("admin")
    @Test fun partner()=flow("partner")
    @Test fun recruiter()=flow("recruiter")
    @Test fun talent()=flow("talent")

    private fun flow(role:String){
        val device=InstrumentationRegistry.getInstrumentation()
        val auto=device.uiAutomation
        val info=auto.serviceInfo
        val original=info.flags
        val manager=device.targetContext.getSystemService(AccessibilityManager::class.java)
        val fixture=DeskRenderTest.ReadOnly(role)
        val session=JoblySession(fixture)
        val routes=Desk.allowed(role)
        val home=routes.first()
        lateinit var owner:View
        try{
            info.flags=original or AccessibilityServiceInfo.FLAG_REQUEST_TOUCH_EXPLORATION_MODE
            auto.serviceInfo=info
            ui.waitUntil(12000){manager.isTouchExplorationEnabled}
            fixture.tab=home
            runBlocking{session.login("fixture","local")}
            assertTrue(session.canBootstrap)
            ui.setContent{
                owner=LocalView.current
                AlphaDesignTheme("light",motion=true){JoblyDesk(session){}}
            }
            if(role=="talent"){
                val full=hasText("Retour à l’accueil complet") or hasText("Back to full home")
                ui.waitUntil(12000){ui.onAllNodes(full).fetchSemanticsNodes().isNotEmpty()}
                ui.onNode(full).performScrollTo().performClick()
            }
            val menu=ui.onNodeWithTag("ready"+home.route)
            menu.assertIsDisplayed()
            val buttons=listOf(routes[2])+routes.drop(1).filter{it!=routes[2]}
            val button=SemanticsMatcher.expectValue(SemanticsProperties.Role,Role.Button)
            buttons.forEachIndexed{i,tab->
                val id=routeID.getValue(tab.route)
                android.util.Log.i("JoblyRoute","focus-start "+role+" "+id)
                val label=DeskLanguage(java.util.Locale.getDefault().language=="en").name(tab)
                menu.performScrollToIndex(i)
                val target=ui.onNode(hasAnyAncestor(hasTestTag("ready"+home.route)) and hasText(label) and hasClickAction() and button)
                target.performScrollTo().assertIsDisplayed().assertIsEnabled()
                val nodeId=target.fetchSemanticsNode().id
                ui.runOnIdle{
                    val provider=checkNotNull(owner.accessibilityNodeProvider)
                    fun node()=checkNotNull(provider.createAccessibilityNodeInfo(nodeId))
                    assertTrue(node().isVisibleToUser && node().isClickable && node().isEnabled)
                    if(!node().isAccessibilityFocused)assertTrue(provider.performAction(nodeId,AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS,null))
                    assertTrue(node().isAccessibilityFocused)
                    fixture.tab=tab
                    assertTrue(provider.performAction(nodeId,AccessibilityNodeInfo.ACTION_CLICK,null))
                }
                ui.waitUntil(12000){ui.onAllNodesWithTag("ready"+tab.route).fetchSemanticsNodes().isNotEmpty()}
                ui.waitForIdle()
                ui.onNodeWithTag("ready"+tab.route).assertIsDisplayed()
                ui.onNodeWithTag("stage"+home.route,true).assertDoesNotExist()
                if(i==0)saveFrame016(role+"-a11y-first")
                ui.runOnIdle{fixture.tab=home;ui.activity.onBackPressedDispatcher.onBackPressed()}
                ui.waitForIdle()
                menu.assertIsDisplayed()
                android.util.Log.i("JoblyRoute","focus-pass "+role+" "+id)
            }
        }finally{
            info.flags=original
            auto.serviceInfo=info
            ui.runOnIdle{session.close()}
        }
    }
}
