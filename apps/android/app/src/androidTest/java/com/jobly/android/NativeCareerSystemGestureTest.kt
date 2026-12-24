package com.jobly.android

import android.app.UiAutomation
import android.os.SystemClock
import android.view.InputDevice
import android.view.MotionEvent
import android.window.BackEvent
import android.window.OnBackAnimationCallback
import android.window.OnBackInvokedDispatcher
import androidx.activity.ComponentActivity
import androidx.compose.material3.Text
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicReference
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

/** OS edge input against the real protected Career dialog, with synthetic content and a local route harness. */
@RunWith(AndroidJUnit4::class)
class NativeCareerSystemGestureTest {
    @get:Rule val compose = createAndroidComposeRule<ComponentActivity>()
    private val instrumentation = InstrumentationRegistry.getInstrumentation()

    @Test fun systemGestureProgressCancelsAndCommitsReadinessOnce() {
        val nav = AlphaNativeNavigation()
        val route = mutableStateOf("/career-os")
        val visits = mutableListOf<String>()
        val otherActions = mutableListOf<String>()
        val evidence = "Élément justificatif fictif"
        val data = NativeCareerProjection("readiness", 68.5, null, null, null, null,
            listOf(NativeCareerRow("Compétences", null, 68.5, null, evidence = listOf(evidence))), false)
        compose.setContent {
            AlphaDesignTheme("light") {
                if (route.value == "/readiness") {
                    NativeCareerProjectionScreen(data, "fr", { otherActions += it }, onBack = {
                        val dispatch = checkNotNull(nav.claimCareerBack())
                        visits += dispatch.route
                        check(nav.sync("gesture-fixture", "talent", dispatch.route, "fr"))
                        route.value = dispatch.route
                    }, motion = true)
                } else {
                    Text("Accueil Carrière de recette")
                }
            }
        }
        compose.onNodeWithText("Accueil Carrière de recette").assertIsDisplayed()
        // Inspect actual input focus on the UI thread. The active accessibility
        // root may be stale or null when UiAutomation attaches after launch.
        fun focusedToken(): android.os.IBinder? = compose.runOnIdle {
            android.view.inspector.WindowInspector.getGlobalWindowViews()
                .singleOrNull { view ->
                    view.isAttachedToWindow && view.isShown && view.hasWindowFocus() &&
                        view.context.packageName == instrumentation.targetContext.packageName
                }?.windowToken
        }
        instrumentation.waitForIdleSync()
        compose.runOnIdle { compose.activity.window.decorView.requestFocus() }
        instrumentation.uiAutomation.waitForIdle(150L, 5_000L)
        val activityToken = compose.runOnIdle { checkNotNull(compose.activity.window.decorView.windowToken) }
        compose.waitUntil(15_000) {
            focusedToken() == activityToken && compose.runOnIdle { compose.activity.hasWindowFocus() }
        }
        println("JOBLY_FOCUS_ACTIVITY=true")
        val bounds = compose.activity.windowManager.currentWindowMetrics.bounds
        val gesture = EdgeGesture(instrumentation.uiAutomation, bounds.width(), bounds.height())
        val control = compose.activity.onBackInvokedDispatcher
        val controlProgress = AtomicReference(0f)
        val controlCommit = AtomicBoolean(false)
        val witness = object : OnBackAnimationCallback {
            override fun onBackProgressed(event: BackEvent) { controlProgress.set(event.progress) }
            override fun onBackInvoked() { controlCommit.set(true) }
        }
        compose.runOnIdle { control.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, witness) }
        try {
            // Some API 35 emulator boots ignore the first edge touch after an IME window.
            // Calibrate ONLY the empty activity. Never retry the Jobly interactions below.
            instrumentation.waitForIdleSync()
            var calibrated = false
            for (attempt in 1..3) {
                controlProgress.set(0f)
                controlCommit.set(false)
                gesture.dragFromLeft()
                try {
                    val deadline = SystemClock.uptimeMillis() + 2500L
                    while (controlProgress.get() <= .05f && SystemClock.uptimeMillis() < deadline) {
                        SystemClock.sleep(16)
                    }
                    calibrated = controlProgress.get() > .05f
                    println("JOBLY_SYSTEM_EDGE_ATTEMPT=$attempt progress=${controlProgress.get()}")
                } finally {
                    if (calibrated) gesture.commit() else gesture.cancel()
                }
                if (calibrated) break
                instrumentation.waitForIdleSync()
                instrumentation.uiAutomation.waitForIdle(250L, 5000L)
            }
            assertTrue("System control must yield predictive back progress", calibrated)
            compose.waitUntil(2_500) { controlCommit.get() }
            println("JOBLY_CAREER_SYSTEM_CONTROL=${controlProgress.get()}")
        } finally {
            compose.runOnIdle { control.unregisterOnBackInvokedCallback(witness) }
        }

        compose.runOnIdle {
            check(nav.sync("gesture-fixture", "talent", "/readiness", "fr"))
            route.value = "/readiness"
        }
        val list = compose.onNodeWithTag("native-career-projection")
        val window = compose.onNodeWithTag("career-back-window", useUnmergedTree = true)
        val title = compose.onNodeWithText("Career Readiness")
        title.assertIsDisplayed()
        compose.waitUntil(15_000) {
            val dialogToken = focusedToken()
            dialogToken != null && dialogToken != activityToken && compose.runOnIdle { !compose.activity.hasWindowFocus() }
        }
        println("JOBLY_FOCUS_DIALOG=true")
        val disclosure = "Voir les éléments pris en compte"
        list.performScrollToNode(hasText(disclosure))
        compose.onNodeWithText(disclosure).performClick()
        list.performScrollToNode(hasText(evidence))
        compose.onNodeWithText(evidence).assertIsDisplayed()
        fun progress(): Float = window.fetchSemanticsNode().config.getOrNull(CareerBackWindowProgress) ?: -1f
        assertEquals(0f, progress(), 0f)
        gesture.dragFromLeft()
        val held = try {
            compose.waitUntil(2_500) { progress() > .05f }
            compose.runOnIdle {
                assertEquals("/readiness", route.value)
                assertTrue(visits.isEmpty())
            }
            progress()
        } finally { gesture.cancel() }
        compose.waitUntil(2_500) { progress() == 0f }
        compose.onNodeWithText(evidence).assertIsDisplayed()
        compose.runOnIdle {
            assertTrue(visits.isEmpty())
            assertTrue(otherActions.isEmpty())
        }
        println("JOBLY_CAREER_HELD=$held")
        println("JOBLY_CAREER_CANCEL_KEEPS_CONTEXT=true")
        gesture.dragFromLeft()
        gesture.commit()
        compose.onNodeWithText("Accueil Carrière de recette").assertIsDisplayed()
        window.assertDoesNotExist()
        compose.runOnIdle {
            assertEquals(listOf("/career-os"), visits)
            assertEquals(listOf("/career-os"), nav.state?.stack)
            assertTrue(otherActions.isEmpty())
        }
        println("JOBLY_CAREER_COMMIT_ONCE=true")
    }

    private class EdgeGesture(private val automation: UiAutomation, width: Int, height: Int) {
        private val end = width * .48f
        private val y = height * .54f
        private var down = 0L
        private var x = 1f
        fun dragFromLeft() {
            check(down == 0L)
            down = SystemClock.uptimeMillis()
            x = 1f
            send(MotionEvent.ACTION_DOWN)
            for (step in 1..16) {
                SystemClock.sleep(18)
                x = 1f + (end - 1f) * step / 16f
                send(MotionEvent.ACTION_MOVE)
            }
        }
        fun cancel() { send(MotionEvent.ACTION_CANCEL); down = 0L }
        fun commit() { send(MotionEvent.ACTION_UP); down = 0L }
        private fun send(action: Int) {
            val event = MotionEvent.obtain(down, SystemClock.uptimeMillis(), action, x, y, 0)
            try {
                event.source = InputDevice.SOURCE_TOUCHSCREEN
                assertTrue("Android refused input action $action", automation.injectInputEvent(event, true))
            } finally { event.recycle() }
        }
    }
}
