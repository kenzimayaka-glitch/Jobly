package com.jobly.android

import android.Manifest
import android.content.pm.PackageManager
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.util.UUID
import java.util.concurrent.CopyOnWriteArrayList

/**
 * Run the two methods in separate instrumentation processes on a disposable API 35
 * emulator. The runner controls RECEIVE_SMS between invocations. No SMS is sent.
 * JoblyDesk, permission checks and the on-device store are real. The backend is local.
 */
class JoblyMerchantAdminTest {
    @get:Rule val ui = createComposeRule()
    private val app get() = InstrumentationRegistry.getInstrumentation().targetContext.applicationContext
    private val id = UUID.randomUUID().toString()
    private val account = "2376" + "0".repeat(7) + "5"
    private val sender = "QAMERCHANT"
    private val synthetic = "T".repeat(42) + "A"
    private val config = "/payments/sms/config"
    private val devices = "/payments/sms/devices"
    private val revoke = "merchant-revoke-$id"
    private val writes = CopyOnWriteArrayList<String>()
    private val reads = CopyOnWriteArrayList<String>()
    @Volatile private var configured = false
    @Volatile private var linked = false

    private fun merchant() = JSONObject().put("provider","SMS_MTN").put("merchantAccount",account)
        .put("configured",true).put("active",true)
    private fun device() = JSONObject().put("id",id).put("label","Demo")
        .put("provider","SMS_MTN").put("merchantAccount",account)
        .put("senderIds",JSONArray(listOf(sender))).put("status","ACTIVE")

    private fun session() = JoblySession(object : JoblyTransport {
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
            if (method=="POST" && path=="/auth/username/login") {
                return JSONObject().put("access_token","fixture")
            }
            check(bearer=="fixture")
            if (method=="GET") {
                reads.add(path)
                return when(path) {
                    "/me" -> JSONObject().put("user",JSONObject()
                        .put("role","admin").put("authUserId","qa-admin").put("firstName","Demo"))
                    config -> JSONObject().put("configs",if (configured) JSONArray().put(merchant()) else JSONArray())
                    devices -> JSONObject().put("devices",if (linked) JSONArray().put(device()) else JSONArray())
                    "/notifications/preferences" -> JSONObject().put("preferences",JSONObject().put("push",false))
                    else -> {
                        // Unrelated dashboard counters are outside J-015. Do not accept a missing
                        // or unexpected path in the merchant contract.
                        check(!path.startsWith("/payments/sms"))
                        JSONObject()
                    }
                }
            }
            writes.add("$method $path")
            return when {
                method=="POST" && path==config -> {
                    check(!configured && body!=null)
                    check(body.getString("provider")=="SMS_MTN" && body.getString("merchantAccount")==account)
                    check(body.getString("merchantCode")=="DEMO")
                    configured=true
                    JSONObject().put("config",merchant())
                }
                method=="POST" && path==devices -> {
                    check(configured && !linked && body!=null && permitted())
                    check(body.getString("provider")=="SMS_MTN" && body.getString("merchantAccount")==account)
                    check(body.getString("label")=="Demo")
                    val ids=body.getJSONArray("senderIds")
                    check(ids.length()==1 && ids.getString(0)==sender)
                    check(!body.has("deviceToken") && !body.has("merchantCode"))
                    linked=true
                    JSONObject().put("device",device()).put("deviceToken",synthetic)
                }
                method=="DELETE" && path=="$devices/$id" -> {
                    check(linked)
                    linked=false
                    JSONObject().put("device",device().put("status","REVOKED")
                        .put("revokedAt","2026-12-26T08:00:00.000Z"))
                }
                else -> error("Unexpected change")
            }
        }
    })

    private fun permitted() = app.checkSelfPermission(Manifest.permission.RECEIVE_SMS) ==
        PackageManager.PERMISSION_GRANTED

    private fun node(tag:String):SemanticsNodeInteraction {
        ui.waitUntil(15000) {
            ui.onAllNodes(hasTestTag(tag) and isEnabled()).fetchSemanticsNodes().size==1
        }
        return ui.onNodeWithTag(tag).assertIsEnabled()
    }
    private fun type(tag:String,value:String) {
        node(tag).performScrollTo().performTextReplacement(value)
    }
    private fun confirm(tag:String) {
        val count=writes.size
        node(tag).performScrollTo().performClick()
        val button=node("merchant-confirm")
        assertEquals(count,writes.size)
        button.performClick()
    }
    private fun openAdmin() {
        val user=session()
        runBlocking { user.login("fixture","local") }
        assertEquals("admin",user.role)
        ui.setContent { AlphaDesignTheme("light",motion=false) { JoblyDesk(user) {} } }
        ui.onNodeWithTag("ready/admin").assertIsDisplayed()
        ui.onNodeWithText("Menu").performClick()
        node("menu/admin/payments/sms").performScrollTo().assertIsDisplayed().performClick()
        node("ready/admin/payments/sms").assertIsDisplayed()
        assertTrue(config in reads)
        node("merchant-manage").performScrollTo().assertIsDisplayed().performClick()
        node("merchant-mtn").performScrollTo().assertIsDisplayed()
        assertTrue(devices in reads)
    }
    private fun removeAndCheck() {
        node(revoke).performScrollTo().assertIsDisplayed()
        ui.onNode(hasText("Ce téléphone") or hasText("This phone")).assertExists()
        assertTrue(PaymentSmsDeviceCredentials.findUniqueForSender(app,sender)?.deviceId==id)
        confirm(revoke)
        ui.waitUntil(15000) {
            ui.onAllNodes(hasText("Téléphone révoqué.") or hasText("Phone revoked."))
                .fetchSemanticsNodes().isNotEmpty()
        }
        assertFalse(linked)
        ui.onNodeWithTag(revoke).assertDoesNotExist()
        assertTrue(PaymentSmsDeviceCredentials.readAllStrict(app).isEmpty())
        val previous=reads.count { it==config }
        node("merchant-close").performScrollTo().performClick()
        ui.waitUntil(15000) { reads.count { it==config } > previous }
        node("ready/admin/payments/sms").performScrollToNode(hasText("SMS_MTN"))
        ui.onNodeWithText("SMS_MTN").assertIsDisplayed()
    }

    private fun fresh(granted:Boolean) {
        check(BuildConfig.DEBUG && BuildConfig.JOBLY_BASE_URL=="https://jobly.test")
        check(permitted()==granted) { "Unexpected emulator RECEIVE_SMS setting" }
        check(PaymentSmsDeviceCredentials.readAllStrict(app).isEmpty()) { "Use a fresh emulator" }
    }

    @Test fun adminPairsFromHomeThenRevokes() {
        fresh(true)
        try {
            openAdmin()
            type("merchant-account",account)
            type("merchant-code","DEMO")
            confirm("merchant-save")
            type("merchant-label","Demo")
            type("merchant-senders",sender)
            assertEquals(listOf("POST $config"),writes.toList())
            confirm("merchant-pair")
            node(revoke)
            assertTrue(linked)
            assertEquals(listOf("POST $config","POST $devices"),writes.toList())
            removeAndCheck()
            assertEquals(listOf("POST $config","POST $devices","DELETE $devices/$id"),writes.toList())
        } finally {
            PaymentSmsDeviceCredentials.clear(app,id)
        }
    }

    @Test fun adminCanRemoveExistingProfileWithoutPermission() {
        fresh(false)
        try {
            configured=true
            linked=true
            PaymentSmsDeviceCredentials.save(app,id,synthetic,listOf(sender))
            openAdmin()
            node("merchant-sms-settings").performScrollTo().assertIsDisplayed()
            ui.onNodeWithTag("merchant-sms-warning").assertExists()
            ui.onNodeWithTag("merchant-pair").assertDoesNotExist()
            removeAndCheck()
            assertFalse(permitted())
            assertEquals(listOf("DELETE $devices/$id"),writes.toList())
        } finally {
            PaymentSmsDeviceCredentials.clear(app,id)
        }
    }
}
