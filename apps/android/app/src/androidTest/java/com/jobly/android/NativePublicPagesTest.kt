package com.jobly.android
import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.performClick
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativePublicPagesTest {
    @get:Rule val compose = createAndroidComposeRule<MainActivity>()
    @Test fun exactPublicRoutesOnly() {
        val origin = "https://jobly.test"
        assertEquals("/legal/privacy", NativePublicRoutes.resolve("$origin/legal/privacy", origin))
        assertEquals("/legal/terms", NativePublicRoutes.resolve("$origin/legal/terms", origin))
        assertEquals("/decouvrir-jobly", NativePublicRoutes.resolve("$origin/decouvrir-jobly", origin))
        assertEquals("/download", NativePublicRoutes.resolve("$origin/download", origin))
        assertNull(NativePublicRoutes.resolve("$origin/download?target=external", origin))
        for (url in listOf("$origin/admin", "$origin/legal/privacy?token=test", "$origin/legal/privacy#fragment",
            "https://evil.test/legal/privacy", "$origin/legal/%70rivacy", "http://jobly.test/legal/privacy"))
            assertNull(NativePublicRoutes.resolve(url, origin))
        assertEquals(9, NativePublicRoutes.documents.getValue("/legal/privacy").sections.size)
        assertEquals(9, NativePublicRoutes.documents.getValue("/legal/terms").sections.size)
    }
    @Test fun actualLauncherRendersNativeDownloadWithoutFakePwaInstallation() {
        compose.activityRule.scenario.onActivity { activity ->
            fun views(v: View): List<View> = listOf(v) + if(v is ViewGroup) (0 until v.childCount).flatMap { views(v.getChildAt(it)) } else emptyList()
            val web = views(activity.findViewById<View>(android.R.id.content)).filterIsInstance<WebView>().single()
            web.loadUrl(BuildConfig.JOBLY_BASE_URL + "/download")
        }
        compose.waitUntil(15000) { compose.onAllNodes(androidx.compose.ui.test.hasText("Jobly, partout avec vous.")).fetchSemanticsNodes().isNotEmpty() }
        compose.waitUntil(15000) { compose.runOnUiThread { compose.activity.hasWindowFocus() } }
        compose.onNodeWithText("Ouvrir JOBLY").assertIsDisplayed().performClick()
        compose.waitUntil(15000) { compose.onAllNodes(androidx.compose.ui.test.hasText("Jobly, partout avec vous.")).fetchSemanticsNodes().isEmpty() }
    }
    @Test fun actualLauncherRendersNativePrivacyAndReturnsHome() {
        compose.activityRule.scenario.onActivity { activity ->
            fun views(v: View): List<View> = listOf(v) + if(v is ViewGroup) (0 until v.childCount).flatMap { views(v.getChildAt(it)) } else emptyList()
            val web = views(activity.findViewById<View>(android.R.id.content)).filterIsInstance<WebView>().single()
            web.loadUrl(BuildConfig.JOBLY_BASE_URL + "/legal/privacy")
        }
        compose.waitUntil(15000) { compose.onAllNodes(androidx.compose.ui.test.hasText("Politique de confidentialité")).fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("Politique de confidentialité").assertIsDisplayed()
        compose.waitUntil(15000) { compose.onAllNodes(androidx.compose.ui.test.hasText("← Retour à JOBLY")).fetchSemanticsNodes().isNotEmpty() }
        compose.waitUntil(15000) { compose.runOnUiThread { compose.activity.hasWindowFocus() } }
        compose.onNodeWithText("← Retour à JOBLY").assertIsDisplayed().performClick()
        compose.waitUntil(15000) { compose.onAllNodes(androidx.compose.ui.test.hasText("Politique de confidentialité")).fetchSemanticsNodes().isEmpty() }
    }
}
