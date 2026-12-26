package com.jobly.android

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import androidx.work.WorkManager
import java.text.Normalizer
import java.util.Locale
import java.util.concurrent.TimeUnit
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

internal data class MerchantConfig(val provider: String, val account: String, val active: Boolean)
internal data class MerchantDevice(
    val id: String, val provider: String, val account: String, val label: String,
    val senders: List<String>, val active: Boolean, val local: Boolean
)
internal data class MerchantState(val configs: List<MerchantConfig>, val devices: List<MerchantDevice>)
internal class MerchantProblem(val reason: String) : Exception(reason)

/** Only device IDs and senders may leave the encrypted store. */
internal interface MerchantStore {
    fun read(): Map<String, Set<String>>
    fun save(id: String, token: String, senders: List<String>)
    fun clear(id: String)
}

internal class AndroidMerchantStore(context: Context) : MerchantStore {
    private val app = context.applicationContext

    override fun read() = PaymentSmsDeviceCredentials.readAllStrict(app).associate { it.deviceId to it.senderIds }

    override fun save(id: String, token: String, senders: List<String>) {
        PaymentSmsDeviceCredentials.save(app, id, token, senders)
        val saved = PaymentSmsDeviceCredentials.readAllStrict(app).single { it.deviceId == id }
        check(saved.token == token && saved.senderIds == senders.toSet())
    }

    override fun clear(id: String) {
        require(deviceId.matches(id))
        try {
            PaymentSmsDeviceCredentials.clear(app, id)
        } finally {
            try {
                WorkManager.getInstance(app).cancelAllWorkByTag(PaymentSmsReceiver.deviceTag(id))
                    .result.get(10, TimeUnit.SECONDS)
            } finally {
                PaymentSmsReceiver.deleteQueuedFiles(app, id)
            }
        }
    }
}

private const val configPath = "/payments/sms/config"
private const val devicesPath = "/payments/sms/devices"
private val deviceId = Regex("[a-fA-F0-9]{8}-(?:[a-fA-F0-9]{4}-){3}[a-fA-F0-9]{12}")
private val operators = setOf("SMS_MTN", "SMS_ORANGE")
private val merchantMutex = Mutex()

private fun problem(reason: String): Nothing = throw MerchantProblem(reason)
private fun invalidReply(): Nothing = problem("INVALID_RESPONSE")

private fun accountNumber(raw: String, error: String = "INVALID"): String {
    val number = raw.trim().replace(" ", "").replace("-", "").removePrefix("+")
    if (!number.matches(Regex("[0-9]{9,15}"))) problem(error)
    return if (number.length == 9) "237" + number else number
}

private fun senderName(value: String): String =
    Normalizer.normalize(value, Normalizer.Form.NFKC).trim().replace(Regex("\\s+"), " ").uppercase(Locale.ROOT)

private fun senderList(values: List<String>, error: String): List<String> {
    val names = values.map(::senderName)
    if (names.size !in 1..10 || names.any { it.length !in 1..120 || it.any(Char::isISOControl) } ||
        names.distinct().size != names.size) problem(error)
    return names
}

private fun JSONObject.stringValue(name: String) = opt(name) as? String ?: invalidReply()
private fun JSONObject.entriesFor(key: String): List<JSONObject> {
    val rows = optJSONArray(key) ?: invalidReply()
    return List(rows.length()) { rows.optJSONObject(it) ?: invalidReply() }
}

private fun configFrom(row: JSONObject): MerchantConfig {
    val provider = row.stringValue("provider")
    if (provider !in operators) invalidReply()
    val active = row.opt("active") as? Boolean ?: invalidReply()
    val configured = row.opt("configured") as? Boolean ?: invalidReply()
    return MerchantConfig(provider, accountNumber(row.stringValue("merchantAccount"), "INVALID_RESPONSE"),
        active && configured)
}

private fun deviceFrom(row: JSONObject, local: Boolean): MerchantDevice {
    val id = row.stringValue("id")
    val provider = row.stringValue("provider")
    val label = row.stringValue("label")
    if (!deviceId.matches(id) || provider !in operators || label.isBlank() || label.length > 100) invalidReply()
    val senders = row.optJSONArray("senderIds") ?: invalidReply()
    val names = senderList(List(senders.length()) { senders.opt(it) as? String ?: invalidReply() }, "INVALID_RESPONSE")
    val active = when (row.stringValue("status")) {
        "ACTIVE" -> if (row.isNull("revokedAt")) true else invalidReply()
        "REVOKED" -> if (row.stringValue("revokedAt").isNotBlank()) false else invalidReply()
        else -> invalidReply()
    }
    return MerchantDevice(id, provider, accountNumber(row.stringValue("merchantAccount"), "INVALID_RESPONSE"),
        label, names, active, local)
}

internal class MerchantPairing(
    private val session: JoblySession,
    private val store: MerchantStore,
    private val permission: () -> Boolean
) {
    constructor(session: JoblySession, context: Context) : this(session, AndroidMerchantStore(context), {
        context.applicationContext.checkSelfPermission(Manifest.permission.RECEIVE_SMS) == PackageManager.PERMISSION_GRANTED
    })

    private fun admin(): Long {
        if (session.role != "admin" || session.institutionOnly || session.owner.isBlank()) problem("ADMIN")
        return session.reportGeneration(true)
    }

    // Check generation on the same dispatcher that opens and closes Jobly sessions.
    // JoblySession.call captures its bearer before suspending, and checks generation again on return.
    private suspend fun request(
        ticket: Long, path: String, method: String = "GET", body: JSONObject? = null
    ): JSONObject = withContext(Dispatchers.Main.immediate) {
        if (admin() != ticket) problem("ADMIN")
        if (path == devicesPath && method == "POST" && !permission()) problem("PERMISSION")
        session.call(path, method, body)
    }

    private suspend fun <T> serialized(block: suspend (Long) -> T): T {
        val ticket = withContext(Dispatchers.Main.immediate) { admin() }
        return merchantMutex.withLock {
            val result = block(ticket)
            withContext(Dispatchers.Main.immediate) { if (admin() != ticket) problem("ADMIN") }
            result
        }
    }

    private suspend fun localRecords(): Map<String, Set<String>> = withContext(Dispatchers.IO) {
        try { store.read() } catch (e: CancellationException) { throw e }
        catch (_: Exception) { problem("STORAGE") }
    }

    private suspend fun devices(ticket: Long, local: Map<String, Set<String>>): List<MerchantDevice> {
        val rows = mutableListOf<MerchantDevice>()
        val seen = mutableSetOf<String>()
        fun append(reply: JSONObject, requested: Set<String>? = null) {
            for (row in reply.entriesFor("devices")) {
                val id = row.stringValue("id")
                if ((requested != null && id !in requested) || !seen.add(id)) invalidReply()
                rows.add(deviceFrom(row, id in local))
            }
        }
        append(request(ticket, devicesPath))
        // The ordinary list is limited to active profiles. Absence alone is never proof of revocation.
        val missing = local.keys.filter { deviceId.matches(it) && it !in seen }
        for (ids in missing.chunked(10)) {
            val reply = request(ticket, devicesPath + "?localIds=" + ids.joinToString(","))
            append(reply, ids.toSet())
        }
        return rows
    }

    private suspend fun state(ticket: Long, local: Map<String, Set<String>>): MerchantState {
        val configs = request(ticket, configPath).entriesFor("configs").map(::configFrom)
        if (configs.distinctBy { it.provider }.size != configs.size) invalidReply()
        return MerchantState(configs, devices(ticket, local))
    }

    suspend fun load(): MerchantState = serialized { state(it, localRecords()) }

    suspend fun configure(provider: String, account: String, code: String): MerchantConfig = serialized { ticket ->
        val number = accountNumber(account)
        val merchantCode = code.trim()
        if (provider !in operators || !merchantCode.matches(Regex("[A-Za-z0-9_-]{1,40}"))) problem("INVALID")
        val body = JSONObject().put("provider", provider).put("merchantAccount", number).put("merchantCode", merchantCode)
        val response = try { request(ticket, configPath, "POST", body) }
            finally { body.remove("merchantCode") }
        val saved = configFrom(response.optJSONObject("config") ?: invalidReply())
        if (saved != MerchantConfig(provider, number, true)) invalidReply()
        saved
    }

    suspend fun pair(provider: String, account: String, label: String, senders: List<String>): MerchantDevice =
        serialized { ticket ->
            if (!permission()) problem("PERMISSION")
            val number = accountNumber(account)
            val title = label.trim()
            val names = senderList(senders, "INVALID")
            if (provider !in operators || title.length !in 1..100 || title.any(Char::isISOControl)) problem("INVALID")
            val local = localRecords()
            val current = state(ticket, local)
            if (MerchantConfig(provider, number, true) !in current.configs) problem("CONFIG")
            val enabled = current.devices.filter { it.active }
            if (enabled.any { it.provider == provider && it.account == number }) problem("DUPLICATE")
            if (enabled.any { it.senders.any(names::contains) } ||
                local.values.any { ids -> ids.any { senderName(it) in names } }) problem("SENDER_CONFLICT")

            val body = JSONObject().put("provider", provider).put("merchantAccount", number)
                .put("label", title).put("senderIds", JSONArray(names)).put("timeZone", "Africa/Douala")
            currentCoroutineContext().ensureActive()
            // Once the device POST starts, finish either its secure installation or compensation.
            withContext(NonCancellable) {
                val response = try { request(ticket, devicesPath, "POST", body) }
                    catch (e: JoblyFailure) { throw e }
                    catch (e: MerchantProblem) { throw e }
                    catch (_: Exception) { problem("REVOKE_REQUIRED") }
                val token = response.remove("deviceToken") as? String
                val row = response.optJSONObject("device") ?: invalidReply()
                val id = row.stringValue("id")
                // Never delete or overwrite an earlier device on a malformed or replayed reply.
                if (!deviceId.matches(id) || id in local || current.devices.any { it.id == id }) invalidReply()
                var attemptedSave = false
                try {
                    val device = deviceFrom(row, true)
                    if (!device.active || device.provider != provider || device.account != number ||
                        device.label != title || device.senders.toSet() != names.toSet() ||
                        token == null || !token.matches(Regex("[a-zA-Z0-9_-]{43}"))) invalidReply()
                    if (!permission()) problem("PERMISSION")
                    attemptedSave = true
                    withContext(Dispatchers.IO) {
                        store.save(id, token, names)
                        check(store.read() == local + (id to names.toSet()))
                    }
                    withContext(Dispatchers.Main.immediate) {
                        if (admin() != ticket) problem("ADMIN")
                        if (!permission()) problem("PERMISSION")
                    }
                    device
                } catch (failure: Exception) {
                    val revoked = runCatching { revokeRemote(ticket, id, provider, number) }.isSuccess
                    val cleared = !attemptedSave || runCatching { clearLocal(id) }.isSuccess
                    if (!revoked) problem("REVOKE_REQUIRED")
                    if (!cleared) problem("LOCAL_CLEANUP")
                    if (failure is MerchantProblem) throw failure
                    problem("STORAGE")
                }
            }
        }

    private suspend fun revokeRemote(ticket: Long, id: String, provider: String, account: String) {
        val row = request(ticket, "$devicesPath/$id", "DELETE").optJSONObject("device") ?: invalidReply()
        if (row.stringValue("id") != id || row.stringValue("provider") != provider ||
            accountNumber(row.stringValue("merchantAccount"), "INVALID_RESPONSE") != account ||
            row.stringValue("status") != "REVOKED" || row.stringValue("revokedAt").isBlank()) invalidReply()
    }

    private suspend fun clearLocal(id: String) = withContext(Dispatchers.IO) {
        try {
            store.clear(id)
            check(id !in store.read())
        } catch (_: Exception) { problem("LOCAL_CLEANUP") }
    }

    suspend fun revoke(device: MerchantDevice): Unit = serialized { ticket ->
        if (!deviceId.matches(device.id) || device.provider !in operators) problem("INVALID")
        val number = accountNumber(device.account)
        currentCoroutineContext().ensureActive()
        withContext(NonCancellable) {
            if (device.active) {
                revokeRemote(ticket, device.id, device.provider, number)
            } else {
                // Another administrator may have already revoked this device.
                val row = devices(ticket, localRecords()).singleOrNull { it.id == device.id } ?: invalidReply()
                if (row.active || !row.local || row.provider != device.provider || row.account != number) invalidReply()
            }
            if (device.local || device.id in localRecords()) clearLocal(device.id)
        }
    }
}
