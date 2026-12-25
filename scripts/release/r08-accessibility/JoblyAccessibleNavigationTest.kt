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

/** Isolated Android framework actions. This is not a TalkBack speech recording. */
class JoblyAccessibleNavigationTest {
    @get:Rule val ui = createComposeRule()
    private val device = InstrumentationRegistry.getInstrumentation()
    private lateinit var owner: View
    private val events = mutableListOf<String>()
    private val density get() = device.targetContext.resources.displayMetrics.density

    private fun home(en: Boolean, motion: Boolean) {
        val sample = NativeTalentHomeData(firstName = "Sam", offers = 5, applications = 2,
            completion = 87, recommendations = listOf(
                NativeTalentOffer("p17", "recruiter", "Analyst", "Agence", "Douala", 93),
                NativeTalentOffer("../invalid", "recruiter", "Invalid entry", "", "   ", null),
                NativeTalentOffer("d19", "discovery", "Designer", "Studio", "", 81)))
        ui.setContent {
            owner = LocalView.current
            CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density, 1.5f)) {
                AlphaDesignTheme(if (en) "light" else "dark", motion = motion) {
                    Box(Modifier.size(360.dp, 640.dp)) {
                        NativeTalentHomeScreen(sample, if (en) "en" else "fr",
                            { events.add(it) }, { error("Unexpected search") }, {}, motion = motion)
                    }
                }
            }
        }
        ui.waitForIdle()
    }

    private fun scroll(dp: Int) {
        val column = ui.onNode(SemanticsMatcher.keyIsDefined(SemanticsProperties.VerticalScrollAxisRange))
        fun offset() = column.fetchSemanticsNode().config[SemanticsProperties.VerticalScrollAxisRange].value()
        val before = offset()
        column.performSemanticsAction(SemanticsActions.ScrollBy) { action ->
            assertTrue(action(0f, dp * density))
        }
        ui.waitForIdle()
        val change = offset() - before
        assertTrue("Expected a real scroll of $dp dp, got $change px", kotlin.math.abs(change - dp * density) <= 2f)
    }

    // Address the Android virtual nodes using the view that owns this Compose tree.
    // UiAutomation.rootInActiveWindow can point to a different window on Android 15.
    // Inspect the real AccessibilityNodeInfo and invoke the Android provider's actions.
    private fun androidTab(label: String) {
        val target = ui.onNodeWithContentDescription(label).fetchSemanticsNode().id
        val labelId = ui.onNodeWithContentDescription(label, useUnmergedTree = true).fetchSemanticsNode().id
        ui.runOnIdle {
            val provider = checkNotNull(owner.accessibilityNodeProvider) { "Missing Android node provider" }
            fun node() = checkNotNull(provider.createAccessibilityNodeInfo(target)) { "Missing tab node $target" }
            val item = node()
            val info = listOfNotNull(item, provider.createAccessibilityNodeInfo(labelId))
            val names = info.flatMap { listOfNotNull(it.contentDescription?.toString(), it.text?.toString()) }
            assertTrue("Accessible label '$label' missing from $names", names.contains(label))
            assertTrue("Tab is not visible", item.isVisibleToUser)
            assertTrue("Tab is disabled", item.isEnabled)
            assertTrue("Tab is not clickable", item.isClickable)
            assertTrue("Click action missing", item.actionList.any { it.id == AccessibilityNodeInfo.ACTION_CLICK })
            if (!item.isAccessibilityFocused)
                assertTrue("Focus action rejected", provider.performAction(target, AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS, null))
            assertTrue("Accessibility focus did not move to the tab", node().isAccessibilityFocused)
            assertTrue("Click action rejected", provider.performAction(target, AccessibilityNodeInfo.ACTION_CLICK, null))
        }
    }

    private fun androidNavigation(en: Boolean) {
        val auto = checkNotNull(device.uiAutomation)
        val info = checkNotNull(auto.serviceInfo)
        val original = info.flags
        val manager = checkNotNull(device.targetContext.getSystemService(AccessibilityManager::class.java))
        val initiallyExploring = manager.isTouchExplorationEnabled
        try {
            info.flags = original or AccessibilityServiceInfo.FLAG_REQUEST_TOUCH_EXPLORATION_MODE
            auto.serviceInfo = info
            ui.waitUntil(12000) { manager.isTouchExplorationEnabled }
            home(en, motion = true)
            val labels = if (en) listOf("Home", "Jobs", "J’IA", "Applications", "Career")
                else listOf("Accueil", "Emplois", "J’IA", "Candidatures", "Carrière")
            var right = 0f
            labels.forEachIndexed { i, label ->
                val tab = ui.onNodeWithContentDescription(label)
                tab.assertIsDisplayed().assertIsEnabled().assertHasClickAction()
                    .assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Tab))
                if (i == 0) tab.assertIsSelected() else tab.assertIsNotSelected()
                val b = tab.fetchSemanticsNode().boundsInRoot
                assertTrue("Tab size/order: $label", b.left + 1 >= right &&
                    b.width + 1 >= 48 * density && b.height + 1 >= 48 * density)
                right = b.right
            }
            // Same deliberate downward scroll which hides tabs without touch exploration.
            scroll(96)
            val label = labels[3]
            ui.onNodeWithContentDescription(label).assertIsDisplayed()
            androidTab(label)
            ui.waitForIdle()
            ui.runOnIdle { assertEquals(listOf("/candidatures"), events) }
        } finally {
            info.flags = original
            auto.serviceInfo = info
            ui.waitUntil(10000) { manager.isTouchExplorationEnabled == initiallyExploring }
        }
    }

    private fun movement(enabled: Boolean) {
        home(en = true, motion = enabled)
        val nav = ui.onNodeWithContentDescription("Career")
        nav.assertIsDisplayed()
        val initial = nav.fetchSemanticsNode().boundsInRoot
        scroll(10)
        nav.assertIsDisplayed()
        scroll(96)
        if (enabled) nav.assertDoesNotExist()
        else {
            nav.assertIsDisplayed()
            assertEquals(initial, nav.fetchSemanticsNode().boundsInRoot)
        }
        scroll(-96)
        nav.assertIsDisplayed().performTouchInput { click() }
        ui.runOnIdle { assertEquals(listOf("/career-os"), events) }
    }

    private fun offers(en: Boolean) {
        home(en, motion = false)
        ui.onNodeWithText(if (en) "Recommended jobs" else "Offres recommandées")
            .performScrollTo().assertIsDisplayed().assert(SemanticsMatcher.keyIsDefined(SemanticsProperties.Heading))
        ui.onNodeWithText("Analyst").performScrollTo().assertIsDisplayed()
            .assertTextContains("Agence · Douala").assertTextContains("93%").assertHasClickAction()
            .performTouchInput { click() }
        ui.runOnIdle { assertEquals(listOf("/jobs/p17?source=recruiter"), events) }
        ui.onNodeWithText("Invalid entry").performScrollTo().assertIsDisplayed().assertIsNotEnabled()
            .assertTextContains(if (en) "Details in listing" else "Détails dans l’offre")
            .performTouchInput { click() }
        ui.runOnIdle { assertEquals(1, events.size) }
        ui.onNodeWithText("Designer").performScrollTo().assertIsDisplayed()
            .assertTextContains("Studio").assertTextContains("81%").assertHasClickAction().performClick()
        ui.runOnIdle { assertEquals(listOf("/jobs/p17?source=recruiter", "/jobs/d19?source=discovery"), events) }
    }

    @Test fun androidFrench() = androidNavigation(false)
    @Test fun androidEnglish() = androidNavigation(true)
    @Test fun animatedScroll() = movement(true)
    @Test fun reducedScroll() = movement(false)
    @Test fun offersFrench() = offers(false)
    @Test fun offersEnglish() = offers(true)
}
