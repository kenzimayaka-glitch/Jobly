package com.jobly.android

import android.Manifest
import android.content.pm.PackageManager
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.junit.Test

class MerchantSmsWireTest {
    private fun merchantSession(block: suspend (MerchantPairing) -> Unit) = runBlocking {
        val app = InstrumentationRegistry.getInstrumentation().targetContext
        check(BuildConfig.DEBUG && BuildConfig.JOBLY_BASE_URL == "https://127.0.0.1:18777")
        check(app.checkSelfPermission(Manifest.permission.RECEIVE_SMS) == PackageManager.PERMISSION_GRANTED)
        val session = JoblySession()
        try {
            session.login("fixture", "local")
            check(session.role == "admin")
            block(MerchantPairing(session, app))
        } finally {
            session.close()
        }
    }

    @Test fun register() = merchantSession { pairing ->
        val app = InstrumentationRegistry.getInstrumentation().targetContext
        check(PaymentSmsDeviceCredentials.readAllStrict(app).isEmpty())
        val empty = pairing.load()
        check(empty.devices.isEmpty() && empty.configs.isEmpty())
        for ((provider, sender) in listOf("SMS_MTN" to "55571", "SMS_ORANGE" to "55572")) {
            val account = if (provider == "SMS_MTN") "237000000002" else "237000000003"
            val config = pairing.configure(provider, account, "TEST")
            check(config.active && config.account == account && config.provider == provider)
            val paired = pairing.pair(provider, account, "CI " + provider, listOf(sender))
            check(paired.local && paired.active && paired.senders == listOf(sender))
            check(PaymentSmsDeviceCredentials.findUniqueForSender(app,sender)?.deviceId == paired.id)
        }
        val state = pairing.load()
        check(state.configs.size == 2 && state.devices.size == 2)
        check(state.devices.all { it.local && it.active })
        check(PaymentSmsDeviceCredentials.readAllStrict(app).size == 2)
        check(PaymentSmsDeviceCredentials.findUniqueForSender(app, "55570") == null)
    }

    @Test fun dispose() = merchantSession { pairing ->
        val app = InstrumentationRegistry.getInstrumentation().targetContext
        check(PaymentSmsReceiver.queueDirectory(app).listFiles().orEmpty().none { it.name.endsWith(".enc") })
        val loaded = pairing.load()
        check(loaded.devices.size == 2 && loaded.devices.all { it.active && it.local })
        val first = loaded.devices.single { it.provider == "SMS_MTN" }
        val second = loaded.devices.single { it.provider == "SMS_ORANGE" }
        pairing.revoke(first)
        check(PaymentSmsDeviceCredentials.findUniqueForSender(app, "55571") == null)
        check(PaymentSmsDeviceCredentials.findUniqueForSender(app, "55572")?.deviceId == second.id)
        check(pairing.load().devices.single().id == second.id)
        pairing.revoke(second)
        check(pairing.load().devices.isEmpty())
        check(PaymentSmsDeviceCredentials.readAllStrict(app).isEmpty())
    }
}
