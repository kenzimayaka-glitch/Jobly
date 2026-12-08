package com.jobly.android

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.net.Uri
import android.view.View
import android.view.ViewGroup
import android.webkit.WebSettings
import android.webkit.WebView
import android.widget.LinearLayout
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.UUID
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class MainActivitySmokeTest {
    @Test
    fun launchesJoblyInARestrictedHttpsWebView() {
        val scenario = ActivityScenario.launch(MainActivity::class.java)
        try {
            scenario.onActivity { activity ->
                val content = activity.findViewById<ViewGroup>(android.R.id.content)
                fun descendants(view: View): List<View> = listOf(view) + if (view is ViewGroup) (0 until view.childCount).flatMap { descendants(view.getChildAt(it)) } else emptyList()
                val all = descendants(content)
                val webViews = all.filterIsInstance<WebView>()
                assertEquals("Exactly one protected WebView", 1, webViews.size)
                val root = webViews.single().parent as LinearLayout
                assertEquals("Expected toolbar, fallback banner and one WebView", 3, root.childCount)
                assertEquals("External toolbar must be hidden on first launch", View.GONE, root.getChildAt(0).visibility)

                val webView = webViews.single()
                val initialUri = Uri.parse(webView.url.orEmpty())
                val configuredUri = Uri.parse(BuildConfig.JOBLY_BASE_URL)

                assertEquals("https", initialUri.scheme)
                assertEquals(configuredUri.host, initialUri.host)
                assertTrue(webView.settings.javaScriptEnabled)
                assertEquals(WebSettings.MIXED_CONTENT_NEVER_ALLOW, webView.settings.mixedContentMode)
                assertFalse(webView.settings.allowFileAccess)
                assertFalse(webView.settings.allowContentAccess)
            }
        } finally {
            scenario.close()
        }
    }


    @Test
    fun tabHistoriesAreIndependentAndResetOnIdentityChange() {
        val nav = AlphaNativeNavigation()
        assertTrue(nav.sync("first-user", "talent", "/jobs", "fr"))
        assertTrue(nav.sync("first-user", "talent", "/jobs/abc?source=test", "fr"))
        assertEquals("/jobs", nav.backTarget())
        assertTrue(nav.sync("first-user", "talent", "/career-os", "fr"))
        assertEquals("/jobs/abc?source=test", nav.target("/jobs"))
        assertFalse(nav.sync("first-user", "talent", "/admin/accounts", "fr"))
        assertTrue(nav.sync("second-user", "talent", "/dashboard", "en"))
        assertEquals("/jobs", nav.target("/jobs"))
        assertFalse(AlphaRoutes.safeRoute("//evil.test/jobs"))
        assertFalse(AlphaRoutes.safeRoute("/jobs?token=secret"))
        assertFalse(AlphaRoutes.safeRoute("/jobs/../admin"))
        assertTrue(AlphaRoutes.isDeepLinkPath("/cv/share/test-token"))
        assertTrue(AlphaRoutes.isDeepLinkPath("/jobs/abc"))
        assertFalse(AlphaRoutes.isDeepLinkPath("/auth/callback"))
        assertFalse(AlphaRoutes.isDeepLinkPath("/jobs/../admin"))
        assertFalse(AlphaRoutes.isDeepLinkPath("/jobs/%2e%2e"))
    }

    @Test
    fun packageDeclaresSmsReceivePermissionAndRegisteredReceiver() {
        val context = ApplicationProvider.getApplicationContext<Context>()
        @Suppress("DEPRECATION")
        val packageInfo = context.packageManager.getPackageInfo(
            context.packageName,
            PackageManager.GET_PERMISSIONS or PackageManager.GET_RECEIVERS
        )
        val requested = packageInfo.requestedPermissions.orEmpty().toSet()
        assertTrue(
            "RECEIVE_SMS must be declared for the merchant handset receiver",
            Manifest.permission.RECEIVE_SMS in requested
        )
        assertTrue(
            "The SMS receiver must be registered in the existing Jobly package",
            packageInfo.receivers.orEmpty().any { it.name == PaymentSmsReceiver::class.java.name }
        )
    }

    @Test
    fun merchantCredentialsAndSenderAllowlistAreEncryptedAtRest() {
        val context = ApplicationProvider.getApplicationContext<Context>()
        PaymentSmsDeviceCredentials.clear(context)
        val deviceId = UUID.randomUUID().toString()
        val token = "JOBLY_SMS_DEVICE_TOKEN_TEST_ONLY_0123456789"
        val senderId = "MTN_MOMO_TEST_SENDER"

        try {
            PaymentSmsDeviceCredentials.save(context, deviceId, token, listOf(senderId))
            val encrypted = context.getSharedPreferences(
                "jobly_payment_sms_secure",
                Context.MODE_PRIVATE
            ).getString("merchant_device_records_ciphertext", null)

            assertTrue("Encrypted merchant credentials must be persisted", !encrypted.isNullOrBlank())
            assertFalse("Raw device token must not be stored in plaintext", encrypted!!.contains(token))
            assertFalse("Sender allowlist must not be stored in plaintext", encrypted.contains(senderId))
            assertEquals(token, PaymentSmsDeviceCredentials.read(context, deviceId)?.token)
            assertTrue(senderId in PaymentSmsDeviceCredentials.read(context, deviceId)!!.senderIds)
            assertEquals(deviceId, PaymentSmsDeviceCredentials.findUniqueForSender(context, senderId)?.deviceId)
        } finally {
            PaymentSmsDeviceCredentials.clear(context, deviceId)
        }
        assertEquals(null, PaymentSmsDeviceCredentials.read(context, deviceId))
    }

}
