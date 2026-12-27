package com.jobly.android

import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

/** Real session checks against a synthetic transport, without HTTP or a login UI. */
class JoblyPositiveAccessTest {
    @get:Rule val ui = createComposeRule()

    private class Fixture(val role: String, val path: String) : JoblyTransport {
        var member = true
        var reads = 0
        var denied = false
        override suspend fun request(path: String, method: String, body: JSONObject?, bearer: String): JSONObject {
            if (path == "/auth/username/login") {
                check(method == "POST" && bearer.isEmpty())
                return JSONObject().put("access_token", "local-" + role)
            }
            check(bearer == "local-" + role && method == "GET" && body == null)
            if (path == "/me") return JSONObject().put("user", JSONObject()
                .put("authUserId", "fixture-" + role).put("role", role))
            reads++
            check(path == this.path)
            if (denied) throw JoblyFailure(403)
            val row = JSONObject().put("id", "synthetic")
            val rows = JSONArray().also { if (member) it.put(row) }
            return when (path) {
                "/institution/mobility/dashboard" -> JSONObject().put("institutions", rows)
                "/admin/accounts?nativePage=1" -> JSONObject().put("accounts", rows)
                else -> JSONObject().put("profile", row)
            }
        }
    }

    private suspend fun fails403(block: suspend () -> Unit) {
        val failure = runCatching { block() }.exceptionOrNull()
        assertTrue(failure is JoblyFailure && failure.status == 403)
    }

    private fun access(role: String, scope: String, tab: Desk, path: String, other: Desk, wrong: String) = runBlocking {
        val mock = Fixture(role, path)
        val session = JoblySession(mock)
        session.login("fixture", "local", scope)
        assertEquals(role, session.role)
        assertEquals("fixture-" + role, session.owner)
        assertFalse(session.institutionOnly)
        val reply = session.readDesk(tab)
        val item = if (role == "admin") reply.getJSONArray("accounts").getJSONObject(0)
            else reply.getJSONObject("profile")
        assertEquals("synthetic", item.getString("id"))
        assertEquals(1, mock.reads)
        assertEquals(role == "talent", runCatching { session.photoTicket() }.isSuccess)
        assertEquals(role == "recruiter", runCatching { session.recruiterTicket() }.isSuccess)
        assertTrue(runCatching { session.readDesk(other) }.exceptionOrNull() is IllegalArgumentException)
        assertEquals(1, mock.reads)
        mock.denied = true
        fails403 { session.readDesk(tab) }
        assertEquals(2, mock.reads)
        fails403 { session.login("fixture", "local", wrong) }
        assertTrue(session.role.isBlank() && session.owner.isBlank())
        assertTrue(runCatching { session.readDesk(tab) }.isFailure)
        assertEquals(2, mock.reads)
    }

    @Test fun partnerAccess() = access("partner", "partner", Desk.BUSINESS, "/partner/profile", Desk.INBOX, "recruiter")
    @Test fun recruiterAccess() = access("recruiter", "recruiter", Desk.COMPANY, "/recruiter/profile", Desk.ACCOUNTS, "talent")
    @Test fun talentAccess() = access("talent", "talent", Desk.PROFILE, "/profile", Desk.BUSINESS, "partner")
    @Test fun adminAccess() = access("admin", "", Desk.ACCOUNTS, "/admin/accounts?nativePage=1", Desk.PROFILE, "talent")

    @Test fun institutionAccess() = runBlocking {
        val mock = Fixture("recruiter", "/institution/mobility/dashboard")
        val session = JoblySession(mock)
        session.login("fixture", "local", "institution")
        assertTrue(session.institutionOnly)
        for (page in listOf(Desk.INSTITUTE, Desk.INST_MOB)) {
            assertEquals(1, session.readDesk(page).getJSONArray("institutions").length())
        }
        assertEquals(3, mock.reads)
        assertTrue(runCatching { session.recruiterTicket() }.isFailure)
        assertTrue(runCatching { session.photoTicket() }.isFailure)
        assertTrue(runCatching { session.readDesk(Desk.ACCOUNTS) }.exceptionOrNull() is IllegalArgumentException)
        assertTrue(runCatching { session.readDesk(Desk.COMPANY) }.exceptionOrNull() is IllegalArgumentException)
        assertTrue(runCatching { session.readDesk(Desk.INBOX) }.exceptionOrNull() is IllegalArgumentException)
        assertEquals(3, mock.reads)
        mock.member = false
        fails403 { session.login("fixture", "local", "institution") }
        assertFalse(session.institutionOnly)
        assertTrue(session.role.isBlank() && session.owner.isBlank())
        assertEquals(4, mock.reads)
    }

    @Test fun publicPassRecheck() {
        val code = "JOBLY-MOB-" + "a".repeat(32)
        val route = "/pass/" + code
        assertEquals(code, NativePublicPassContract.code(route))
        fun parse(status: String, uses: Int) = NativePublicPassContract.parse(
            JSONObject().put("pass", JSONObject().put("passCode", code).put("status", status)
                .put("passUsages", uses)).toString(), code)
        val state = mutableStateOf<PublicPassResult>(parse("VALID", 2))
        var retries = 0
        ui.setContent {
            AlphaDesignTheme("light", motion = false) {
                PublicPassDetails(route, state.value, DeskLanguage(false), {
                    retries++
                    state.value = if (retries == 1) PublicPassResult.Unavailable else parse("EXPIRED", 2)
                }, {})
            }
        }
        ui.onNodeWithText("Pass actif").assertExists()
        ui.onNodeWithText("Utilisations restantes · 2").assertExists()
        ui.onNodeWithText(code).assertExists()
        ui.waitForIdle()
        saveFrame016("J-093-positive-valid")
        ui.onNodeWithText("Vérifier à nouveau").performScrollTo().performClick()
        ui.onNodeWithText("Vérification indisponible").assertExists()
        ui.waitForIdle()
        saveFrame016("J-093-positive-unavailable")
        ui.onNodeWithText(code).assertDoesNotExist()
        ui.onNodeWithText("Vérifier à nouveau").performScrollTo().performClick()
        ui.onNodeWithText("Pass invalide").assertExists()
        ui.waitForIdle()
        saveFrame016("J-093-positive-expired")
        ui.onNodeWithText("Pass actif").assertDoesNotExist()
        ui.onNodeWithText(code).assertDoesNotExist()
        ui.runOnIdle { assertEquals(2, retries) }
        assertEquals(PublicPassResult.Invalid, parse("VALID", 0))
    }
}
