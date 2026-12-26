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

/** Real Google Play registration. No Jobly user, delivery request or server-side device record. */
class JoblyRegistrationOnlyTest {
    private fun mark(name: String) {
        InstrumentationRegistry.getInstrumentation().sendStatus(2, Bundle().apply { putString("jobly_check", name) })
    }

    @Test fun registerWithConsent() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext.applicationContext
        val prefs = context.getSharedPreferences("jobly_push", Context.MODE_PRIVATE)
        check(JoblyPush.enabled(context) && JoblyPush.permitted(context))
        check(FirebaseApp.getApps(context).isEmpty() && prefs.all.isEmpty())
        var registeredId = ""
        val session = JoblySession(object : JoblyTransport {
            override suspend fun request(path: String, method: String, body: JSONObject?, bearer: String): JSONObject {
                return when ("$method $path") {
                    "POST /auth/username/login" -> JSONObject().put("access_token", "fixture")
                    "GET /me" -> JSONObject().put("user", JSONObject().put("role", "talent").put("authUserId", "fixture-owner"))
                    "POST /notifications/device" -> {
                        check(bearer == "fixture" && body != null && body.length() == 2)
                        check(body.getString("platform") == "android" && registeredId.isEmpty())
                        registeredId = body.getString("fid")
                        check(registeredId.matches(Regex("[A-Za-z0-9_-]{22}")))
                        JSONObject().put("ok", true)
                    }
                    else -> error("Unexpected request to Jobly")
                }
            }
        })
        runBlocking {
            check(!JoblyPush.activate(context, session))
            check(FirebaseApp.getApps(context).isEmpty())
            session.login("fixture", "fixture")
            mark("FIREBASE_OPT_IN_ONLY")
            try {
                val activated=JoblyPush.activate(context, session)
                if(!activated){
                    mark(when {
                        !JoblyPush.permitted(context)->"PERMISSION_LOST"
                        registeredId.isNotEmpty()->"BINDING_NOT_SAVED"
                        prefs.contains("fid")->"CALLBACK_WITHOUT_BINDING"
                        else->"NO_REGISTRATION_CALLBACK"
                    })
                }
                check(activated)
                val options = FirebaseApp.getInstance().options
                check(options.projectId == "jobly-276db" && options.gcmSenderId == "158734275847")
                check(options.applicationId == "1:158734275847:android:7995c18ef404cc293961a2")
                check(!FirebaseMessaging.getInstance().isAutoInitEnabled)
                check(registeredId == Tasks.await(FirebaseInstallations.getInstance().id, 30, TimeUnit.SECONDS))
                mark("REGISTERED_WITH_FCM")
                check(JoblyPush.hasConsentFor(context, "fixture-owner"))
                check(!JoblyPush.hasConsentFor(context, "other-owner"))
                check(prefs.getBoolean("bound", false) && prefs.getString("boundFid", null) == registeredId)
                mark("BINDING_FIXTURE_OK")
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
