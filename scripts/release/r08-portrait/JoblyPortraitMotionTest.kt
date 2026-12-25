package com.jobly.android

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.util.Log
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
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
import kotlin.math.abs

/**
 * Measure screen pixels of a synthetic transparent marker rendered by the production
 * Talent portrait layers. No account, camera, supplied photograph or network access.
 */
class JoblyPortraitMotionTest {
    @get:Rule val ui = createComposeRule()
    private val density get() = InstrumentationRegistry.getInstrumentation()
        .targetContext.resources.displayMetrics.density

    private data class Marker(val left: Int, val top: Int, val right: Int, val bottom: Int) {
        val y get() = (top + bottom) / 2f
        val height get() = bottom - top + 1
    }

    private fun capture(): Marker? {
        val image = ui.onNodeWithTag("scene").captureToImage().asAndroidBitmap()
        val w = image.width
        val h = image.height
        val pixels = IntArray(w * h)
        image.getPixels(pixels, 0, w, 0, 0, w, h)
        var x0 = w
        var y0 = h
        var x1 = -1
        var y1 = -1
        for (y in 0 until h * 3 / 4) for (x in w / 2 until w) {
            val c = pixels[y * w + x]
            if (Color.green(c) > 244 && Color.red(c) < 16 && Color.blue(c) in 38..74) {
                x0 = minOf(x0, x)
                x1 = maxOf(x1, x)
                y0 = minOf(y0, y)
                y1 = maxOf(y1, y)
            }
        }
        if (x1 < 0) return null
        assertTrue("Missing marker width", x1 - x0 > density * 18)
        assertTrue("Missing marker height", y1 - y0 > density * 32)
        return Marker(x0, y0, x1, y1)
    }

    private fun move(dp: Int): Float {
        val area = ui.onNode(SemanticsMatcher.keyIsDefined(SemanticsProperties.VerticalScrollAxisRange))
        val axis = area.fetchSemanticsNode().config[SemanticsProperties.VerticalScrollAxisRange]
        val before = axis.value()
        area.performSemanticsAction(SemanticsActions.ScrollBy) { action ->
            assertTrue(action(0f, dp * density))
        }
        ui.waitForIdle()
        val after = axis.value()
        assertTrue("Unexpected scroll distance", abs(after - before - dp * density) <= 2f)
        return after
    }

    private fun portrait(motion: Boolean) {
        val sample = Bitmap.createBitmap(32, 64, Bitmap.Config.ARGB_8888)
        Canvas(sample).drawRect(10f, 24f, 22f, 40f, Paint().apply { color = Color.rgb(0, 255, 56) })
        val data = NativeTalentHomeData(firstName = "Sam", portrait = sample.asImageBitmap(),
            cutout = true, allowMotion = true)
        ui.mainClock.autoAdvance = false
        try {
            ui.setContent {
                CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density, 1f)) {
                    AlphaDesignTheme("dark", motion = motion) {
                        Box(Modifier.size(390.dp, 740.dp).testTag("scene")) {
                            NativeTalentHomeScreen(data, "fr", {}, {}, {}, motion = motion)
                        }
                    }
                }
            }
            ui.mainClock.advanceTimeBy(48)
            ui.waitForIdle()
            if (motion) assertNull("Reveal should still be starting", capture())
            else assertNotNull("Reduced motion should show the marker immediately", capture())
            ui.mainClock.advanceTimeBy(1200)
        } finally {
            ui.mainClock.autoAdvance = true
        }
        ui.waitForIdle()
        val start = checkNotNull(capture())
        ui.mainClock.advanceTimeBy(2000)
        assertEquals("The portrait moved at rest", start, capture())
        for (delta in listOf(96, -48, -48)) {
            val offset = move(delta)
            val now = checkNotNull(capture())
            val expected = if (motion) minOf(offset * .10f, 32f * density) * .46f else 0f
            val measured = start.y - now.y - offset
            Log.i("JoblyPortrait", "motion=$motion scrollPx=$offset expectedPx=$expected measuredPx=$measured")
            assertEquals(start.left, now.left)
            assertEquals(start.right, now.right)
            assertTrue(abs(start.height - now.height) <= 1)
            assertEquals("Unexpected relative movement", expected, measured, 1.5f)
        }
        assertEquals("Return to origin drifted", start, capture())
    }

    @Test fun animatedPortrait() = portrait(true)
    @Test fun reducedPortrait() = portrait(false)
}
