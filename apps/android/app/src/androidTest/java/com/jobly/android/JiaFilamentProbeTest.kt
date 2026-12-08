package com.jobly.android
import android.widget.TextView
import android.view.View
import android.view.ViewGroup
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class JiaFilamentProbeTest {
 @Test fun isolatedNativeProbeStarts() {
  ActivityScenario.launch(JiaFilamentProbeActivity::class.java).use { scenario ->
   scenario.onActivity { a ->
    fun views(v: View): List<View> = listOf(v) + if(v is ViewGroup) (0 until v.childCount).flatMap { views(v.getChildAt(it)) } else emptyList()
    val labels=views(a.findViewById(android.R.id.content)).filterIsInstance<TextView>().map { it.text.toString() }
    assertTrue("Filament must initialize and parse synthetic GLB",labels.any { it.startsWith("Filament initialisé") })
   }
  }
 }
}
