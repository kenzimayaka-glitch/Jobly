package com.jobly.android

import android.content.Context
import androidx.compose.foundation.layout.Column
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.net.URI
import java.util.UUID
import java.util.concurrent.CopyOnWriteArrayList

/**
 * R06 / J-015. Disposable Android emulator, no network or actual SMS permission.
 * Only the dedicated storage case touches the app's Android credential store.
 * The API, merchants, sender names, session and provisioning responses are synthetic.
 */
class JoblyMerchantPairingTest {
    @get:Rule val ui = createComposeRule()

    private companion object {
        const val MTN = "SMS_MTN"
        const val ORANGE = "SMS_ORANGE"
        const val CONFIG = "/payments/sms/config"
        const val DEVICES = "/payments/sms/devices"
        const val CODE = "QA_CODE"
        const val LEFT = "QALEFT"
        const val RIGHT = "QARIGHT"
        val first = "2376" + "0".repeat(7) + "1"
        val second = "2376" + "0".repeat(7) + "2"
    }

    private class Local : MerchantStore {
        val records = mutableMapOf<String, Set<String>>()
        var failSave = false
        override fun read() = records.toMap()
        override fun save(id:String, token:String, senders:List<String>) {
            check(!failSave) { "Simulated storage failure" }
            check(token.length == 43)
            records[id] = senders.toSet()
        }
        override fun clear(id:String) { records.remove(id) }
    }

    private class Api(private val role:String) : JoblyTransport {
        val configs = linkedMapOf<String, JSONObject>()
        val active = linkedMapOf<String, JSONObject>()
        val remoteRevocations = linkedMapOf<String, JSONObject>()
        val lookups = CopyOnWriteArrayList<String>()
        val changes = CopyOnWriteArrayList<String>()
        val issued = CopyOnWriteArrayList<String>()
        var refuseRevoke = false
        var calls = 0
        private fun config(provider:String, account:String) = JSONObject()
            .put("provider",provider).put("merchantAccount",account)
            .put("configured",true).put("active",true)
        fun provision() {
            configs[MTN] = config(MTN,first)
            configs[ORANGE] = config(ORANGE,second)
        }
        override suspend fun request(path:String, method:String, body:JSONObject?, bearer:String):JSONObject {
            if (path == "/auth/username/login" && method == "POST") {
                return JSONObject().put("access_token","fixture")
            }
            check(bearer == "fixture")
            if (path == "/me" && method == "GET") return JSONObject().put("user",
                JSONObject().put("authUserId","qa-admin").put("role",role))
            calls++
            check(role == "admin")
            if (method == "GET") {
                check(body == null)
                if (path.startsWith("$DEVICES?localIds=")) {
                    val id = path.removePrefix("$DEVICES?localIds=")
                    lookups.add(id)
                    return JSONObject().put("devices",JSONArray(listOfNotNull(remoteRevocations[id])))
                }
                return when(path) {
                    CONFIG -> JSONObject().put("configs",JSONArray(configs.values.toList()))
                    DEVICES -> JSONObject().put("devices",JSONArray(active.values.toList()))
                    else -> error("Unexpected read")
                }
            }
            changes.add("$method $path")
            if (method == "DELETE" && path.startsWith("$DEVICES/")) {
                val id = path.removePrefix("$DEVICES/")
                if (refuseRevoke) throw JoblyFailure(503)
                val row = active.remove(id) ?: throw JoblyFailure(404)
                return JSONObject().put("device",JSONObject().put("id",id)
                    .put("provider",row.getString("provider"))
                    .put("merchantAccount",row.getString("merchantAccount"))
                    .put("status","REVOKED").put("revokedAt","2026-12-26T08:00:00.000Z"))
            }
            check(method == "POST" && body != null)
            val provider = body.getString("provider")
            val account = body.getString("merchantAccount")
            check(provider == MTN || provider == ORANGE)
            if (path == CONFIG) {
                check(body.getString("merchantCode") == CODE)
                val value = config(provider,account)
                configs[provider] = value
                return JSONObject().put("config",value)
            }
            check(path == DEVICES && !body.has("merchantCode") && !body.has("deviceToken"))
            check(configs[provider]?.getString("merchantAccount") == account)
            val id = UUID.randomUUID().toString()
            val senders = body.getJSONArray("senderIds")
            check(senders.length() in 1..10)
            val row = JSONObject().put("id",id).put("provider",provider)
                .put("merchantAccount",account).put("status","ACTIVE")
                .put("senderIds",senders).put("label",body.getString("label"))
                .put("timeZone","Africa/Douala")
            active[id] = row
            issued.add(id)
            return JSONObject().put("device",row)
                .put("deviceToken",(if (provider == MTN) "A" else "B").repeat(42) + "A")
        }
    }

    private fun scenario(role:String="admin", block:suspend (Api,JoblySession)->Unit) {
        val api = Api(role)
        val session = JoblySession(api)
        try {
            runBlocking {
                session.login("fixture","local")
                block(api,session)
            }
        } finally {
            session.close()
        }
    }

    private suspend fun rejected(reason:String, action:suspend ()->Unit) {
        try {
            action()
            fail("Expected merchant refusal")
        } catch (problem:MerchantProblem) {
            assertEquals(reason,problem.reason)
        }
    }

    @Test fun twoAccountsPairAndRevokeIndependently() = scenario { api,session ->
        val local = Local()
        val pairing = MerchantPairing(session,local) { true }
        assertTrue(pairing.configure(MTN,first,CODE).active)
        assertTrue(pairing.configure(ORANGE,second,CODE).active)
        val left = pairing.pair(MTN,first,"Left",listOf(LEFT))
        val right = pairing.pair(ORANGE,second,"Right",listOf(RIGHT))
        val state = pairing.load()
        assertEquals(setOf(MTN,ORANGE),state.configs.filter { it.active }.map { it.provider }.toSet())
        assertEquals(setOf(left.id,right.id),state.devices.filter { it.local }.map { it.id }.toSet())
        assertNotEquals(left.id,right.id)
        pairing.revoke(left)
        assertEquals(mapOf(right.id to setOf(RIGHT)),local.read())
        assertEquals(right.id,pairing.load().devices.single().id)
        assertEquals(listOf("POST $CONFIG","POST $CONFIG","POST $DEVICES","POST $DEVICES",
            "DELETE $DEVICES/${left.id}"),api.changes.toList())
    }

    @Test fun permissionDeniedDoesNotProvision() = scenario { api,session ->
        api.provision()
        val local = Local()
        val pairing = MerchantPairing(session,local) { false }
        rejected("PERMISSION") { pairing.pair(MTN,first,"Left",listOf(LEFT)) }
        assertTrue(api.changes.isEmpty() && local.read().isEmpty())
    }

    @Test fun otherOperatorCannotReuseAnExistingSender() = scenario { api,session ->
        api.provision()
        val local = Local()
        val pairing = MerchantPairing(session,local) { true }
        val left = pairing.pair(MTN,first,"Left",listOf(LEFT))
        rejected("SENDER_CONFLICT") { pairing.pair(ORANGE,second,"Right",listOf(LEFT.lowercase())) }
        assertEquals(listOf("POST $DEVICES"),api.changes.toList())
        assertEquals(mapOf(left.id to setOf(LEFT)),local.read())
    }

    @Test fun wrongAccountDoesNotProvision() = scenario { api,session ->
        api.provision()
        val pairing = MerchantPairing(session,Local()) { true }
        rejected("CONFIG") { pairing.pair(MTN,second,"Left",listOf(LEFT)) }
        assertTrue(api.changes.isEmpty())
    }

    @Test fun storageFailureRevokesOnlyTheNewDevice() = scenario { api,session ->
        api.provision()
        val local = Local()
        val pairing = MerchantPairing(session,local) { true }
        val left = pairing.pair(MTN,first,"Left",listOf(LEFT))
        local.failSave = true
        rejected("STORAGE") { pairing.pair(ORANGE,second,"Right",listOf(RIGHT)) }
        assertEquals(listOf("POST $DEVICES","POST $DEVICES","DELETE $DEVICES/${api.issued[1]}"),
            api.changes.toList())
        assertEquals(setOf(left.id),api.active.keys)
        assertEquals(mapOf(left.id to setOf(LEFT)),local.read())
    }

    @Test fun failedCompensationRequiresManualRevocation() = scenario { api,session ->
        api.provision()
        val local = Local().apply { failSave=true }
        val pairing = MerchantPairing(session,local) { true }
        api.refuseRevoke = true
        rejected("REVOKE_REQUIRED") { pairing.pair(MTN,first,"Left",listOf(LEFT)) }
        assertEquals(listOf("POST $DEVICES","DELETE $DEVICES/${api.issued.single()}"),api.changes.toList())
        assertTrue(local.read().isEmpty())
        val pending = pairing.load().devices.single()
        assertFalse(pending.local)
        api.refuseRevoke = false
        pairing.revoke(pending)
        assertTrue(api.active.isEmpty())
    }

    @Test fun confirmedRemoteRevocationRequiresExplicitLocalCleanupWithoutDelete() = scenario { api,session ->
        api.provision()
        val local = Local()
        val pairing = MerchantPairing(session,local) { true }
        val left = pairing.pair(MTN,first,"Left",listOf(LEFT))
        val right = pairing.pair(ORANGE,second,"Right",listOf(RIGHT))
        val old = checkNotNull(api.active.remove(left.id))
        api.remoteRevocations[left.id] = old.put("status","REVOKED")
            .put("revokedAt","2026-12-26T08:00:00.000Z")
        val revoked = pairing.load().devices.single { it.id == left.id }
        assertTrue(revoked.local && !revoked.active)
        assertEquals(listOf(left.id),api.lookups.toList())
        assertEquals(setOf(left.id,right.id),local.read().keys)
        pairing.revoke(revoked)
        assertEquals(listOf(left.id,left.id),api.lookups.toList())
        assertEquals(mapOf(right.id to setOf(RIGHT)),local.read())
        assertEquals(setOf(right.id),api.active.keys)
        assertEquals(listOf("POST $DEVICES","POST $DEVICES"),api.changes.toList())
    }

    @Test fun failedServerRevocationPreservesLocalCredentials() = scenario { api,session ->
        api.provision()
        val local = Local()
        val pairing = MerchantPairing(session,local) { true }
        val left = pairing.pair(MTN,first,"Left",listOf(LEFT))
        api.refuseRevoke = true
        try {
            pairing.revoke(left)
            fail("Expected revocation failure")
        } catch (failure:JoblyFailure) {
            assertEquals(503,failure.status)
        }
        assertEquals(setOf(left.id),api.active.keys)
        assertEquals(mapOf(left.id to setOf(LEFT)),local.read())
    }

    @Test fun isolatedAndroidStoreReloadsAndClearsOneSenderAtATime() = scenario { api,session ->
        check(BuildConfig.DEBUG && URI(BuildConfig.JOBLY_BASE_URL).host == "jobly.test")
        val ctx = InstrumentationRegistry.getInstrumentation().targetContext
        val preferences = ctx.getSharedPreferences("jobly_payment_sms_secure",Context.MODE_PRIVATE)
        check(preferences.all.isEmpty()) { "Use an empty emulator" }
        api.provision()
        val storage = AndroidMerchantStore(ctx)
        check(storage.read().isEmpty())
        try {
            val pairing = MerchantPairing(session,storage) { true }
            val left = pairing.pair(MTN,first,"Left",listOf(LEFT))
            val right = pairing.pair(ORANGE,second,"Right",listOf(RIGHT))
            val restored = AndroidMerchantStore(ctx)
            assertEquals(mapOf(left.id to setOf(LEFT),right.id to setOf(RIGHT)),restored.read())
            val persisted = preferences.all.values.joinToString()
            assertTrue(persisted.isNotBlank())
            assertFalse(listOf(left.id,right.id,LEFT,RIGHT,"A".repeat(42),"B".repeat(42)).any { it in persisted })
            assertTrue(PaymentSmsDeviceCredentials.findUniqueForSender(ctx,LEFT)?.deviceId == left.id)
            assertTrue(PaymentSmsDeviceCredentials.findUniqueForSender(ctx,RIGHT)?.deviceId == right.id)
            assertTrue(PaymentSmsDeviceCredentials.findUniqueForSender(ctx,"OTHER") == null)
            val reopened = MerchantPairing(session,restored) { true }
            reopened.revoke(left)
            assertTrue(PaymentSmsDeviceCredentials.findUniqueForSender(ctx,LEFT) == null)
            assertTrue(PaymentSmsDeviceCredentials.findUniqueForSender(ctx,RIGHT)?.deviceId == right.id)
            reopened.revoke(right)
            assertTrue(AndroidMerchantStore(ctx).read().isEmpty())
        } finally {
            api.issued.forEach { storage.clear(it) }
        }
    }

    private fun panel(session:JoblySession) {
        ui.setContent {
            AlphaDesignTheme("light",motion=false) {
                Column { MerchantPairingPanel(session,DeskLanguage(false),{ error("Unexpected session expiry") }) }
            }
        }
    }

    private fun enabled(name:String):SemanticsNodeInteraction {
        ui.waitUntil(12000) {
            ui.onAllNodes(hasTestTag(name) and isEnabled()).fetchSemanticsNodes().size == 1
        }
        return ui.onNodeWithTag(name).assertIsEnabled()
    }

    @Test fun talentCannotOpenThePanelOrCallMerchantOperations() = scenario("talent") { api,session ->
        panel(session)
        ui.onNodeWithTag("merchant-manage").assertDoesNotExist()
        val pairing = MerchantPairing(session,Local()) { true }
        rejected("ADMIN") { pairing.load() }
        rejected("ADMIN") { pairing.configure(MTN,first,CODE) }
        rejected("ADMIN") { pairing.pair(MTN,first,"Left",listOf(LEFT)) }
        assertEquals(0,api.calls)
    }

    @Test fun adminSavesAfterConfirmationAndCancelsPairingBeforePermission() = scenario { api,session ->
        panel(session)
        enabled("merchant-manage").performClick()
        enabled("merchant-orange").performScrollTo().performClick()
        enabled("merchant-account").performScrollTo().performTextReplacement(second)
        enabled("merchant-code").performScrollTo().performTextReplacement(CODE)
        enabled("merchant-save").performScrollTo().performClick()
        enabled("merchant-confirm")
        assertTrue(api.changes.isEmpty())
        enabled("merchant-confirm").performClick()
        ui.waitUntil(12000) {
            ui.onAllNodesWithText("Compte marchand enregistré.").fetchSemanticsNodes().isNotEmpty()
        }
        assertEquals(setOf(ORANGE),api.configs.keys)
        assertEquals(second,api.configs.getValue(ORANGE).getString("merchantAccount"))
        enabled("merchant-senders").performScrollTo().performTextReplacement(RIGHT)
        enabled("merchant-pair").performScrollTo().performClick()
        enabled("merchant-cancel").performClick()
        ui.waitForIdle()
        ui.onNodeWithTag("merchant-confirm").assertDoesNotExist()
        assertEquals(listOf("POST $CONFIG"),api.changes.toList())
        assertTrue(api.issued.isEmpty())
    }
}
