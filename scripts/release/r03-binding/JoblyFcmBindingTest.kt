package com.jobly.android

import android.content.Context
import android.os.Bundle
import androidx.test.platform.app.InstrumentationRegistry
import com.google.android.gms.tasks.Tasks
import com.google.firebase.FirebaseApp
import com.google.firebase.installations.FirebaseInstallations
import com.google.firebase.messaging.FirebaseMessaging
import java.util.concurrent.TimeUnit
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Test

import java.net.HttpURLConnection
import java.net.Proxy
import java.net.URL
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/** Real Firebase installation and Jobly routes. GoTrue, the two identities and SQL live only on this runner. */
class JoblyFcmBindingTest {
    private fun mark(name: String) {
        InstrumentationRegistry.getInstrumentation().sendStatus(2, Bundle().apply { putString("jobly_check", name) })
    }

    private class Loopback : JoblyTransport {
        var registeredId = ""
        override suspend fun request(path: String, method: String, body: JSONObject?, bearer: String): JSONObject =
            withContext(Dispatchers.IO) {
                val login = method == "POST" && path == "/auth/username/login"
                check(login || "$method $path" in setOf("GET /me", "POST /notifications/device",
                    "DELETE /notifications/device", "GET /notifications/preferences", "PATCH /notifications/preferences"))
                check(login == bearer.isEmpty())
                if (path == "/notifications/device" && method == "POST") {
                    check(body != null && body.length() == 2 && body.getString("platform") == "android")
                    check(registeredId.isEmpty())
                    registeredId = body.getString("fid")
                    check(registeredId.matches(Regex("[A-Za-z0-9_-]{22}")))
                }
                // The private server hands out one freshly created disposable session only once.
                val c = URL("http://127.0.0.1:18779$path").openConnection(Proxy.NO_PROXY) as HttpURLConnection
                try {
                    c.instanceFollowRedirects = false
                    c.connectTimeout = 5000
                    c.readTimeout = 20000
                    c.useCaches = false
                    c.requestMethod = method
                    if (bearer.isNotBlank()) c.setRequestProperty("Authorization", "Bearer $bearer")
                    if (!login && body != null) {
                        c.setRequestProperty("Content-Type", "application/json")
                        c.doOutput = true
                        val bytes = body.toString().toByteArray(Charsets.UTF_8)
                        c.setFixedLengthStreamingMode(bytes.size)
                        c.outputStream.use { it.write(bytes) }
                    }
                    check(c.responseCode == 200)
                    val raw = c.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() }
                    check(raw.length < 16_384)
                    JSONObject(raw)
                } finally {
                    c.disconnect()
                }
            }
    }

    @Test fun registerWithConsent() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext.applicationContext
        val prefs = context.getSharedPreferences("jobly_push", Context.MODE_PRIVATE)
        check(JoblyPush.enabled(context) && JoblyPush.permitted(context))
        check(FirebaseApp.getApps(context).isEmpty() && prefs.all.isEmpty())
        val transport = Loopback()
        val session = JoblySession(transport)
        val path = "/notifications/preferences"
        runBlocking {
            check(!JoblyPush.activate(context, session))
            check(FirebaseApp.getApps(context).isEmpty())
            mark("FIREBASE_OPT_IN_ONLY")
            try {
                session.login("fixture", "fixture")
                check(session.owner.isNotBlank())
                val initial = session.call(path).getJSONObject("preferences")
                check(!initial.getBoolean("push") && initial.getBoolean("matching") && !initial.getBoolean("events"))
                mark("GOTRUE_SESSION")
                check(session.call(path, "PATCH", JSONObject().put("push", true)).getJSONObject("preferences").getBoolean("push"))
                session.call(path, "PATCH", JSONObject().put("matching", false).put("events", true))
                val saved = session.call(path).getJSONObject("preferences")
                check(saved.getBoolean("push") && !saved.getBoolean("matching") && saved.getBoolean("events"))
                mark("PREFERENCES_REREAD")
                check(JoblyPush.activate(context, session))
                val options = FirebaseApp.getInstance().options
                check(options.projectId == "jobly-276db" && options.gcmSenderId == "158734275847")
                check(options.applicationId == "1:158734275847:android:7995c18ef404cc293961a2")
                check(!FirebaseMessaging.getInstance().isAutoInitEnabled)
                check(transport.registeredId == Tasks.await(FirebaseInstallations.getInstance().id, 30, TimeUnit.SECONDS))
                mark("REGISTERED_WITH_FCM")
                check(JoblyPush.hasConsentFor(context, session.owner))
                check(!JoblyPush.hasConsentFor(context, "other-owner"))
                check(prefs.getBoolean("bound", false) && prefs.getString("boundFid", null) == transport.registeredId)
                mark("SESSION_BINDING_ISOLATED")
            } finally {
                try {
                    if (session.owner.isNotBlank()) {
                        // Explicit deletion lets the test verify the actual server acknowledgment.
                        check(session.call("/notifications/device", "DELETE").getBoolean("ok"))
                        session.call(path, "PATCH", JSONObject().put("push", false))
                        val disabled = session.call(path).getJSONObject("preferences")
                        check(!disabled.getBoolean("push") && !disabled.getBoolean("matching") && disabled.getBoolean("events"))
                        mark("DEVICE_REVOKED")
                    }
                } finally {
                    session.close()
                    prefs.edit().clear().commit()
                    if (FirebaseApp.getApps(context).isNotEmpty()) {
                        try {
                            Tasks.await(FirebaseMessaging.getInstance().unregister(), 35, TimeUnit.SECONDS)
                            mark("FCM_UNREGISTERED")
                        } finally {
                            Tasks.await(FirebaseInstallations.getInstance().delete(), 35, TimeUnit.SECONDS)
                            mark("INSTALLATION_DELETED")
                        }
                    }
                }
            }
        }
    }
}
