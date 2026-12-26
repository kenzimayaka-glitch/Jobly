package com.jobly.android

import android.app.Notification
import android.app.NotificationManager
import android.content.Context
import android.os.Build
import android.os.SystemClock
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.google.android.gms.tasks.Task
import com.google.android.gms.tasks.Tasks
import com.google.firebase.FirebaseApp
import com.google.firebase.messaging.FirebaseMessaging
import java.io.File
import java.security.MessageDigest
import java.util.Locale
import java.util.concurrent.TimeUnit
import org.junit.Test
import org.junit.runner.RunWith

/** No activity, Jobly session, account, device API or injected RemoteMessage. */
@RunWith(AndroidJUnit4::class)
class JoblyReceiveOnceTest {
    private fun await(task: Task<*>, timeout: Long = 65) {
        Tasks.await(task, timeout, TimeUnit.SECONDS)
    }

    private fun clean(action: () -> Unit): Boolean = try { action(); true } catch (_: Throwable) { false }

    @Test fun isolatedReceiptAndRemoval() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext.applicationContext
        check(BuildConfig.DEBUG && Build.VERSION.SDK_INT == 35 && Build.HARDWARE in setOf("ranchu", "goldfish"))
        check(context.packageName == "com.jobly.android" && JoblyPush.enabled(context) && JoblyPush.permitted(context))
        val folder = context.filesDir
        fun stage(value: String) { File(folder, "probe.stage").writeText(value) }
        val input = File(folder, "probe.input")
        val topic = input.readText(Charsets.US_ASCII)
        check(input.delete() && Regex("jobly-qa-[a-f0-9]{64}").matches(topic))
        val hex = MessageDigest.getInstance("SHA-256").digest(topic.toByteArray(Charsets.UTF_8))
            .take(16).joinToString("") { "%02x".format(Locale.ROOT, it.toInt() and 255) }
        val tag = "jobly-push:" + listOf(hex.take(8), hex.substring(8,12), hex.substring(12,16),
            hex.substring(16,20), hex.substring(20)).joinToString("-")
        val prefs = context.getSharedPreferences("jobly_push", Context.MODE_PRIVATE)
        val manager = context.getSystemService(NotificationManager::class.java)
        fun notices() = manager.activeNotifications.filter { it.tag == tag && it.id == 0 }
        check(prefs.all.isEmpty() && manager.activeNotifications.isEmpty())
        var messenger: FirebaseMessaging? = null
        var subscribing = false
        var received = false
        var phase = "initialization"
        try {
            stage(phase)
            // Reuse the production FirebaseOptions path without activate(), which
            // is the signed-in operation that binds a device to a Jobly account.
            val method = JoblyPush::class.java.getDeclaredMethod("initialize", Context::class.java)
            method.isAccessible = true
            val fcm = method.invoke(JoblyPush, context) as FirebaseMessaging
            messenger = fcm
            fcm.isAutoInitEnabled = false
            phase = "registration"
            stage(phase)
            await(fcm.register(), 90)
            // Test-only local consent. No owner or FID is associated with a user.
            check(prefs.edit().putBoolean("bound", true).commit())
            check(prefs.all.keys == setOf("bound"))
            phase = "subscription"
            stage(phase)
            subscribing = true
            await(fcm.subscribeToTopic(topic), 90)
            check(notices().isEmpty())
            phase = "ready"
            stage(phase)
            val deadline = SystemClock.elapsedRealtime() + 150_000
            while (notices().isEmpty() && SystemClock.elapsedRealtime() < deadline) {
                check(!File(folder, "probe.abort").exists())
                SystemClock.sleep(250)
            }
            phase = "display"
            val record = notices().single()
            val n = record.notification
            check(record.packageName == context.packageName && manager.activeNotifications.size == 1)
            check(n.channelId == "jobly-account-notifications" && n.visibility == Notification.VISIBILITY_PRIVATE)
            val action = checkNotNull(n.contentIntent)
            check(action.creatorPackage == context.packageName && action.isImmutable)
            check(n.extras.getCharSequence(Notification.EXTRA_TITLE)?.toString() == "Jobly")
            val expected = if (Locale.getDefault().language == "en") "You have a new notification."
                else "Une nouvelle notification vous attend."
            check(n.extras.getCharSequence(Notification.EXTRA_TEXT)?.toString() == expected)
            check(n.flags and Notification.FLAG_AUTO_CANCEL != 0 && n.flags and Notification.FLAG_ONLY_ALERT_ONCE != 0)
            received = true
        } catch (_: Throwable) {
            // Do not serialize SDK exceptions, topic names or installation details.
        } finally {
            val fcm = messenger
            val detached = !subscribing || clean { await(checkNotNull(fcm).unsubscribeFromTopic(topic)) }
            // Installation-ID mode uses unregister(), not legacy deleteToken().
            val revoked = fcm != null && clean { await(fcm.unregister()) }
            val erased = clean {
                val type = Class.forName("com.google.firebase.installations.FirebaseInstallations")
                val service = type.getMethod("getInstance").invoke(null)
                await(type.getMethod("delete").invoke(service) as Task<*>)
            }
            // Do not trigger another asynchronous unregister during clearLocal.
            val closed = clean { FirebaseApp.getInstance().delete() }
            val removed = clean {
                JoblyPush.clearLocal(context)
                repeat(40) { if (notices().isNotEmpty()) SystemClock.sleep(100) }
                check(notices().isEmpty() && !prefs.getBoolean("bound", true))
                check(prefs.edit().clear().commit())
            }
            val result = when {
                !detached -> "unsubscribe_failed"
                !revoked -> "unregister_failed"
                !erased || !closed -> "installation_cleanup_failed"
                !removed -> "removal_failed"
                !received -> phase + "_failed"
                else -> "verified"
            }
            stage(result)
            check(result == "verified") { "Isolated receipt or cleanup failed" }
        }
    }
}
