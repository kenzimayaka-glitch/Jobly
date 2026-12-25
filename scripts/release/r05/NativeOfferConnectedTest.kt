package com.jobly.android

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.io.Closeable
import java.net.HttpURLConnection
import java.net.Proxy
import java.net.URL
import java.time.Instant
import java.util.UUID
import java.util.concurrent.CopyOnWriteArrayList

/** Only copied to androidTest by the isolated Actions job. Never linked from production. */
class NativeOfferConnectedTest {
    @get:Rule val ui = createComposeRule()

    private companion object {
        const val origin = "http://127.0.0.1:18777"
        const val title = "Analyste QA local"
        const val company = "Atelier de recette"

        // Only the initial CI handshake and one fixed job endpoint may use the tunnel.
        suspend fun exchange(path: String, bearer: String? = null, data: JSONObject? = null): JSONObject =
            withContext(Dispatchers.IO) {
                check((path == "/session" && bearer == null && data == null) ||
                      (path.matches(Regex("/jobs/[A-Za-z0-9_-]{1,160}")) && !bearer.isNullOrBlank() && data != null))
                val connection = URL(origin + path).openConnection(Proxy.NO_PROXY) as HttpURLConnection
                try {
                    connection.instanceFollowRedirects = false
                    connection.useCaches = false
                    connection.connectTimeout = 5000
                    connection.readTimeout = 15000
                    connection.requestMethod = if (data == null) "GET" else "POST"
                    connection.setRequestProperty("Connection", "close")
                    connection.setRequestProperty("Cache-Control", "no-store")
                    connection.setRequestProperty("Accept", "application/json")
                    if (data != null) {
                        connection.setRequestProperty("Authorization", "Bearer " + checkNotNull(bearer))
                        connection.setRequestProperty("Content-Type", "application/json")
                        val bytes = data.toString().toByteArray(Charsets.UTF_8)
                        connection.doOutput = true
                        connection.setFixedLengthStreamingMode(bytes.size)
                        connection.outputStream.use { it.write(bytes) }
                    }
                    val status = connection.responseCode
                    if (status !in 200..299) {
                        connection.errorStream?.close()
                        throw AssertionError("Local offer HTTP status $status")
                    }
                    val raw = connection.inputStream.bufferedReader(Charsets.UTF_8).use { input ->
                        val out = StringBuilder()
                        val chunk = CharArray(4096)
                        while (true) {
                            val n = input.read(chunk)
                            if (n < 0) break
                            check(out.length + n <= 65_536)
                            out.append(chunk, 0, n)
                        }
                        out.toString()
                    }
                    try { JSONObject(raw) } catch (_: Exception) {
                        throw AssertionError("Malformed local fixture response")
                    }
                } finally {
                    connection.disconnect()
                }
            }
    }

    private class ConnectedOffers : JoblyTransport, Closeable {
        private var credential = ""
        private var offer = ""
        private var owner = ""
        val calls = CopyOnWriteArrayList<String>()
        val replies = CopyOnWriteArrayList<JSONObject>()

        private fun row() = JSONObject().put("id", offer).put("source", "recruiter")
            .put("title", title).put("companyName", company).put("status", "published")
            .put("description", "Offre de démonstration réservée au runner.")

        override suspend fun request(path: String, method: String, body: JSONObject?, bearer: String): JSONObject {
            if (path == "/auth/username/login") {
                check(method == "POST" && bearer.isEmpty() && credential.isEmpty())
                val handshake = exchange("/session")
                offer = localId(handshake.getString("offer"))
                owner = localId(handshake.getString("owner"))
                credential = handshake.getString("token")
                handshake.remove("token")
                check(credential.isNotBlank() && credential.all { it.code in 33..126 })
                return JSONObject().put("access_token", credential)
            }
            check(credential.isNotBlank() && bearer == credential)
            if (method == "GET") {
                return when (path) {
                    "/me" -> JSONObject().put("user", JSONObject().put("role", "talent").put("authUserId", owner))
                    "/jobs?page=1&limit=20" -> JSONObject().put("jobs", JSONArray().put(row()))
                    "/jobs/$offer?source=recruiter" -> JSONObject().put("source", "recruiter").put("job", row())
                    else -> error("Unexpected fixture read")
                }
            }
            check(method == "POST" && path == "/jobs/$offer" && body != null)
            check(body.getString("owner") == owner && body.getString("source") == "recruiter")
            val action = body.getString("action")
            when (action) {
                "prepare" -> check(!body.has("consent"))
                "render" -> check(body.getBoolean("rendered") && !body.has("consent") &&
                    body.getString("revision") == replies.last().getString("revision"))
                "apply" -> {
                    check(calls.toList() == listOf("prepare", "render") && replies.size == 2)
                    check(replies[1].getString("state") == "RECORDED" && body.getBoolean("consent"))
                    check(body.getString("revision") == replies.first().getString("revision"))
                    check(body.getString("version") == replies.first().getString("version"))
                }
                else -> error("Unexpected offer operation")
            }
            calls.add(action)
            val result = exchange(path, bearer, body)
            replies.add(JSONObject(result.toString()))
            return result
        }

        override fun close() {
            credential = ""
            owner = ""
            offer = ""
            calls.clear()
            replies.clear()
        }
    }

    private fun openOffer() {
        val tag = "ready" + Desk.JOBS.route
        val list = hasTestTag(tag) and hasScrollToIndexAction()
        ui.waitUntil(15_000) { ui.onAllNodes(list).fetchSemanticsNodes().isNotEmpty() }
        ui.onNode(list).performScrollToNode(hasText(title))
        ui.onNodeWithText(title).assertIsDisplayed().performClick()
        detail(company)
    }

    private fun detail(text: String): SemanticsNodeInteraction {
        ui.waitUntil(15_000) { ui.onAllNodesWithText(text).fetchSemanticsNodes().isNotEmpty() }
        return ui.onNodeWithText(text).performScrollTo().assertIsDisplayed()
    }

    private fun receipt(reply: JSONObject) {
        assertEquals("RECEIVED", reply.getString("state"))
        val ref = reply.getString("reference")
        assertEquals(UUID.fromString(ref).toString(), ref.lowercase())
        val stamp = reply.getString("submittedAt")
        Instant.parse(stamp)
        detail("Candidature reçue · $ref · $stamp")
        ui.onNodeWithTag("desk-apply").assertDoesNotExist()
    }

    @Test fun visibleOfferPostsOnceThenReopensItsServerReceipt() {
        ConnectedOffers().use { transport ->
            val session = JoblySession(transport)
            try {
                runBlocking { session.login("fixture", "local") }
                ui.setContent {
                    AlphaDesignTheme("light", motion = false) {
                        DeskContent(session, DeskLanguage(false), Desk.JOBS, { error("Unexpected navigation") },
                            { error("Expired isolated session") })
                    }
                }
                openOffer()
                ui.waitUntil(40_000) { transport.replies.size >= 2 }
                assertEquals(listOf("prepare", "render"), transport.calls.toList())
                val ready = transport.replies[0]
                assertEquals("READY", ready.getString("state"))
                assertEquals("RECORDED", transport.replies[1].getString("state"))
                val file = ready.getString("file")
                val version = ready.getString("version")
                assertTrue(file.isNotBlank() && version.isNotBlank())
                detail("CV · $file · " + version.take(10))
                detail("Ce PDF sera envoyé au recruteur de cette offre.")
                detail("Une copie privée reste attachée à cette candidature même si vous remplacez votre CV.")
                ui.onNodeWithTag("desk-apply").performScrollTo().assertIsDisplayed().assertIsEnabled().performClick()
                ui.waitUntil(25_000) { transport.replies.size >= 3 }
                val first = transport.replies[2]
                receipt(first)
                detail("Retour à la liste").performClick()
                openOffer()
                ui.waitUntil(40_000) { transport.replies.size >= 5 }
                val reopened = transport.replies[3]
                receipt(reopened)
                assertEquals(first.getString("reference"), reopened.getString("reference"))
                // Node may normalize the Postgres timestamp to milliseconds on readback.
                assertEquals(Instant.parse(first.getString("submittedAt")).toEpochMilli(),
                    Instant.parse(reopened.getString("submittedAt")).toEpochMilli())
                assertEquals("RECORDED", transport.replies[4].getString("state"))
                assertEquals(listOf("prepare", "render", "apply", "prepare", "render"), transport.calls.toList())
            } finally {
                session.close()
            }
        }
    }
}
