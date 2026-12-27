package com.jobly.android

import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.util.concurrent.CopyOnWriteArrayList

/** Real screens and session against local, deterministic responses. No provider, SMS or money moves. */
class JoblyResidualJourneysTest {
    @get:Rule val ui = createComposeRule()

    private data class Call(val method: String, val path: String, val data: JSONObject)
    private val calls = CopyOnWriteArrayList<Call>()
    private val routes = CopyOnWriteArrayList<Desk>()
    private fun writes() = calls.filter { it.method != "GET" }
    private fun readCount() = calls.count { it.method == "GET" }

    private fun open(
        start: Desk, role: String = "talent", english: Boolean = true, follow: Boolean = false,
        reply: (Call) -> String
    ): JoblySession {
        val session = JoblySession(object : JoblyTransport {
            override suspend fun request(path: String, method: String, body: JSONObject?, bearer: String): JSONObject {
                if (path == "/auth/username/login") return JSONObject().put("access_token", "fixture")
                assertEquals("fixture", bearer)
                if (path == "/me") return JSONObject().put("user", JSONObject().put("role", role).put("authUserId", "fixture-owner"))
                val call = Call(method, path, body ?: JSONObject())
                calls.add(call)
                return JSONObject(reply(call))
            }
        })
        runBlocking { session.login("fixture", "local", role) }
        val page = mutableStateOf(start)
        val language = DeskLanguage(english)
        val menu = Desk.allowed(role)
        val navigate: (Desk) -> Unit = {
            assertTrue(it in menu)
            routes.add(it)
            if (follow) page.value = it
        }
        ui.setContent {
            AlphaDesignTheme(if (english) "dark" else "light", motion = false) {
                key(page.value) {
                    if (page.value == menu.first()) DeskHome(session, language, menu, navigate)
                    else DeskContent(session, language, page.value, navigate) { error("Unexpected session expiry") }
                }
            }
        }
        waitPage(start)
        return session
    }

    private fun waitPage(page: Desk) {
        ui.waitUntil(10000) { ui.onAllNodesWithTag("ready" + page.route).fetchSemanticsNodes().isNotEmpty() }
    }
    private fun waitText(text: String, substring: Boolean = false) {
        ui.waitUntil(10000) { ui.onAllNodesWithText(text, substring = substring).fetchSemanticsNodes().isNotEmpty() }
    }
    private fun tap(text: String) = ui.onNodeWithText(text).performScrollTo().performClick()
    private fun select(page: Desk, text: String) {
        ui.onNodeWithTag("ready" + page.route).performScrollToNode(hasText(text))
        ui.onNodeWithText(text).performClick()
    }
    private fun field(index: Int, value: String) {
        ui.onAllNodes(hasSetTextAction())[index].performScrollTo().performTextReplacement(value)
    }
    private fun dialog(text: String) {
        ui.onNodeWithText(text).performClick()
        ui.waitForIdle()
    }

    @Test fun j029FrenchMobilityRoutesDoNotCreateARequest() {
        open(Desk.MOBILITY, english = false) { error("The hub should not send a request") }
        listOf("Demander une aide", "Suivi mobilité", "Programmes de mobilité", "Mon pass").forEach { tap(it) }
        ui.runOnIdle {
            assertEquals(listOf(Desk.REQUEST, Desk.STATUS, Desk.PROGRAMS, Desk.PASS), routes.toList())
            assertTrue(calls.isEmpty())
        }
    }

    @Test fun j043CampusOpensTheSelectedOfferAndWaitsForExplicitCvConsent() {
        val session = open(Desk.CAMPUS, follow = true) { call ->
            when (call.path) {
                "/campus/opportunities" -> """{"items":[{"title":"Finance internship","source":"recruiter","id":"role7","href":"/jobs/role7?source=recruiter","companyName":"School Seven","category":"Internship"}]}"""
                "/jobs?page=1&limit=20" -> """{"jobs":[],"hasMore":false}"""
                "/jobs/role7?source=recruiter" -> """{"source":"recruiter","job":{"id":"role7","companyName":"School Seven","description":"Finance placement"}}"""
                "/jobs/role7" -> when (call.data.getString("action")) {
                    "prepare" -> """{"state":"READY","file":"finance.pdf","version":"cv7","revision":"r7"}"""
                    "render" -> """{"state":"RECORDED"}"""
                    "apply" -> """{"state":"RECEIVED","reference":"RECEIPT-7","submittedAt":"2026-12-25T00:00:00Z"}"""
                    else -> error("Unexpected operation")
                }
                else -> error(call.path)
            }
        }
        select(Desk.CAMPUS, "Finance internship")
        ui.onNodeWithText("School Seven").assertExists()
        assertTrue(writes().isEmpty())
        tap("View job and apply")
        waitPage(Desk.JOBS)
        waitText("finance.pdf", true)
        ui.waitUntil(10000) { writes().size == 2 }
        assertEquals(listOf("prepare", "render"), writes().map { it.data.getString("action") })
        assertTrue(writes().last().data.getBoolean("rendered"))
        assertNull(session.pendingOffer)
        ui.onNodeWithTag("desk-apply").performScrollTo().performClick()
        waitText("Application received · RECEIPT-7", true)
        ui.onNodeWithTag("desk-apply").assertDoesNotExist()
        assertEquals(listOf(Desk.JOBS), routes.toList())
        assertEquals(listOf("prepare", "render", "apply"), writes().map { it.data.getString("action") })
        assertTrue(writes().all { it.method == "POST" && it.path == "/jobs/role7" && it.data.getString("owner") == "fixture-owner" })
        val apply = writes().last().data
        assertTrue(apply.getBoolean("consent"))
        assertEquals("cv7", apply.getString("version"))
        assertEquals("r7", apply.getString("revision"))
    }

    @Test fun j043CampusCannotSubstituteAnotherOfferOrSource() {
        val session = open(Desk.CAMPUS) {
            """{"items":[
                {"title":"First role","source":"recruiter","id":"a","href":"/jobs/b?source=recruiter"},
                {"title":"Second role","source":"discovery","id":"b","href":"/jobs/b?source=recruiter"}
            ]}"""
        }
        for (name in listOf("First role", "Second role")) {
            select(Desk.CAMPUS, name)
            ui.onNodeWithText("View job and apply").assertDoesNotExist()
            tap("Back to list")
        }
        assertNull(session.pendingOffer)
        assertTrue(routes.isEmpty())
        assertEquals(1, calls.size)
    }

    @Test fun j050EveryCareerShortcutKeepsTheReturnedPlanIntact() {
        open(Desk.CAREER) {
            assertEquals("/career-os", it.path)
            """{"readiness":74,"nextBestAction":"Complete portfolio","roadmap":[{"title":"Internship","action":"Prepare references"}],"gap":["Budgeting"]}"""
        }
        listOf("74", "Complete portfolio", "Internship", "Prepare references", "Budgeting").forEach {
            ui.onNodeWithText(it).assertExists()
        }
        listOf("Goals and missions", "Development areas", "Career roadmap", "Career journey").forEach { tap(it) }
        ui.runOnIdle {
            assertEquals(listOf(Desk.BRAIN, Desk.GAP, Desk.GPS, Desk.JOURNEY), routes.toList())
            assertEquals("GET", calls.single().method)
        }
    }

    @Test fun j077MarketSampleKeepsMissingLocationsSeparateFromReportedCities() {
        open(Desk.MARKET, english = false) {
            assertEquals("/jobs?page=1&limit=50", it.path)
            """{"jobs":[
                {"contractType":"CDI","location":"Douala, CM"},
                {"contractType":"CDI","location":" Douala "},
                {"contractType":"CDD","location":"Kribi"},
                {"contractType":"Stage","location":null}
            ]}"""
        }
        listOf("Offres de l’échantillon · 4", "CDI · 2", "CDD · 1", "Stage · 1", "Douala · 2", "Kribi · 1", "Non renseigné · 1").forEach {
            ui.onNodeWithText(it).assertExists()
        }
        tap("Offres")
        ui.runOnIdle { assertEquals(listOf(Desk.JOBS), routes.toList()) }
    }

    @Test fun j082MatchingExplainsAndWritesTheSelectedOpinionOnce() {
        open(Desk.MATCH) {
            assertEquals("/opportunities", it.path)
            if (it.method == "POST") """{"ok":true}"""
            else """{"opportunities":[{"title":"Payroll","id":"offer7","matchPercent":80,"why":["Ville souhaitée","Contrat souhaité"],"location":"Douala"}]}"""
        }
        ui.onNodeWithText("Match · 80 %").assertExists()
        select(Desk.MATCH, "Payroll")
        ui.onNodeWithText("Preferred city · Preferred contract").assertExists()
        ui.onNodeWithText("Match · 80 %").assertExists()
        assertTrue(writes().isEmpty())
        tap("Not relevant")
        waitText("Saved.")
        assertEquals(listOf("GET", "POST", "GET"), calls.map { it.method })
        val vote = writes().single().data
        assertEquals("offer7", vote.getString("jobId"))
        assertEquals("NOT_RELEVANT", vote.getString("feedback"))
        assertEquals("discovery", vote.getString("source"))
    }

    @Test fun j082UnavailableCannotPresentStaleSuggestions() {
        open(Desk.MATCH) {
            """{"matching":{"unavailable":true},"opportunities":[{"title":"Stale suggestion","id":"role9","matchPercent":99}]}"""
        }
        waitText("Matches unavailable.")
        ui.onNodeWithText("Stale suggestion").assertDoesNotExist()
        ui.onNodeWithText("No results.").assertDoesNotExist()
        assertTrue(writes().isEmpty())
    }

    @Test fun j082FailedFeedbackDoesNotReportSuccessOrRepeatItself() {
        open(Desk.MATCH) {
            if (it.method == "GET") """{"opportunities":[{"title":"Retail","id":"role9"}]}"""
            else """{"ok":false}"""
        }
        select(Desk.MATCH, "Retail")
        tap("Interested")
        waitText("Unconfirmed.", true)
        ui.onNodeWithText("Saved.").assertDoesNotExist()
        ui.onNodeWithText("Interested").assertIsEnabled()
        assertEquals("INTERESTED", writes().single().data.getString("feedback"))
        assertEquals(1, readCount())
    }

    @Test fun j083RadarCanFilterAndRecoverFromPartialSourceFailure() {
        open(Desk.RADAR) {
            assertEquals("/career-journey/radar", it.path)
            if (calls.size == 1) """{"observedOfferCount":16,"matching":{"unavailable":true},"topMatches":[]}"""
            else """{"observedOfferCount":17,"matching":{"unavailable":false},"topMatches":[
                {"id":"first","title":"Accounts","source":"recruiter","location":"Douala","matchPercent":92},
                {"id":"second","title":"Research","source":"discovery","location":"Yaoundé","matchPercent":81,"contractType":"CDD"}
            ]}"""
        }
        ui.onNodeWithText("Observed jobs · 16").assertExists()
        ui.onNodeWithText("Matches unavailable.").assertExists()
        ui.onNodeWithText("No results.").assertDoesNotExist()
        tap("Refresh")
        waitText("Observed jobs · 17")
        ui.onNodeWithText("Matches unavailable.").assertDoesNotExist()
        field(0, "yaounde")
        waitText("Results on this page · 1 / 2")
        ui.onNodeWithText("Accounts").assertDoesNotExist()
        select(Desk.RADAR, "Research")
        listOf("Yaoundé", "CDD", "81").forEach { ui.onNodeWithText(it).assertExists() }
        assertEquals(listOf("GET", "GET"), calls.map { it.method })
    }

    @Test fun j088PartnerMetricsDistinguishZeroFromUnavailableAndRefresh() {
        open(Desk.PARTNER, "partner") {
            assertEquals("/partner/native-referral?view=/partner/payment&page=1", it.path)
            val values = if (calls.size == 1) """{"pending":1500,"paid":0}"""
            else """{"pending":0,"paid":1500,"payable":400}"""
            """{"route":"/partner/payment","page":1,"hasPrevious":false,"hasNext":false,"history":[],"totals":$values}"""
        }
        assertTrue(calls.isEmpty())
        tap("Show my metrics")
        waitText("Pending · 1500")
        ui.onNodeWithText("Paid · 0").assertExists()
        ui.onNodeWithText("Payable · —").assertExists()
        tap("Refresh my metrics")
        waitText("Paid · 1500")
        ui.onNodeWithText("Payable · 400").assertExists()
        ui.onNodeWithText("Pending · 0").assertExists()
        ui.onNodeWithText("Pending · 1500").assertDoesNotExist()
        assertEquals(listOf("GET", "GET"), calls.map { it.method })
    }

    @Test fun j090PayoutChangeValidatesCancelsConfirmsAndMasksTheReloadedNumber() {
        open(Desk.BUSINESS, "partner") {
            assertEquals("/partner/profile", it.path)
            when {
                it.method == "PUT" -> """{"ok":true,"payoutProvider":"ORANGE_MONEY"}"""
                writes().isEmpty() -> """{"partner":{"payoutProvider":"MTN_MOMO","payoutPhone":"+237600001111"}}"""
                else -> """{"partner":{"payoutProvider":"ORANGE_MONEY","payoutPhone":"+237600002222"}}"""
            }
        }
        ui.onNodeWithText("•••• 1111").assertExists()
        ui.onNodeWithText("+237600001111", substring = true).assertDoesNotExist()
        tap("Orange Money")
        field(0, "42")
        ui.onNodeWithText("Update payout details").assertDoesNotExist()
        field(0, "+237 600-002222")
        tap("Update payout details")
        ui.onNodeWithText("Confirm future payout details · Orange Money · +237600002222").assertExists()
        dialog("Cancel")
        assertTrue(writes().isEmpty())
        tap("Update payout details")
        dialog("Confirm")
        waitText("•••• 2222")
        ui.onNodeWithText("•••• 1111").assertDoesNotExist()
        ui.onNodeWithText("+237600002222", substring = true).assertDoesNotExist()
        ui.onNodeWithText("Orange Money").assertIsSelected()
        assertEquals(listOf("GET", "PUT", "GET"), calls.map { it.method })
        val payload = writes().single().data
        assertEquals(2, payload.length())
        assertEquals("+237600002222", payload.getString("payoutPhone"))
        assertEquals("ORANGE_MONEY", payload.getString("payoutProvider"))
    }

    @Test fun j090WrongProviderReceiptKeepsTheFormUnconfirmed() {
        open(Desk.BUSINESS, "partner") {
            if (it.method == "GET") """{"partner":{"payoutProvider":"MTN_MOMO"}}"""
            else """{"ok":true,"payoutProvider":"ORANGE_MONEY"}"""
        }
        field(0, "600003333")
        tap("Update payout details")
        dialog("Confirm")
        waitText("Unconfirmed.", true)
        ui.onNodeWithText("Saved.").assertDoesNotExist()
        assertEquals("MTN_MOMO", writes().single().data.getString("payoutProvider"))
        assertEquals(1, readCount())
    }

    @Test fun j092PartnerSettingsExposeOnlyTheExpectedRoutes() {
        open(Desk.PSET, "partner") {
            assertEquals("/partner/native-referral?view=/partner/settings", it.path)
            """{"route":"/partner/settings","kyc":"VERIFIED","payout":"MTN_MOMO"}"""
        }
        listOf("Verified", "MTN MoMo").forEach { ui.onNodeWithText(it).assertExists() }
        listOf("VERIFIED", "MTN_MOMO").forEach { ui.onNodeWithText(it).assertDoesNotExist() }
        ui.onNodeWithText("Terms").assertDoesNotExist()
        listOf("Edit payout details", "Connected devices", "Notifications").forEach { tap(it) }
        ui.runOnIdle {
            assertEquals(listOf(Desk.BUSINESS, Desk.SECURITY, Desk.ALERTS), routes.toList())
            assertEquals("GET", calls.single().method)
        }
    }

    @Test fun j095ReadinessEvidenceCanExpandAndCollapseIndependently() {
        open(Desk.READY, english = false) {
            assertEquals("/career-os", it.path)
            """{"readiness":70,"dimensions":{
                "Profil":{"score":92,"evidence":["Profil renseigné","CV disponible"]},
                "Expérience":{"score":48,"evidence":["Deux stages"]}
            }}"""
        }
        ui.onNodeWithText("70").assertExists()
        ui.onNodeWithText("CV disponible").assertDoesNotExist()
        ui.onNodeWithText("Deux stages").assertDoesNotExist()
        tap("Profil · 92")
        ui.onNodeWithText("Profil renseigné").assertExists()
        ui.onNodeWithText("CV disponible").assertExists()
        ui.onNodeWithText("Deux stages").assertDoesNotExist()
        tap("Expérience · 48")
        tap("Profil · 92")
        ui.onNodeWithText("Deux stages").assertExists()
        ui.onNodeWithText("CV disponible").assertDoesNotExist()
        assertEquals("GET", calls.single().method)
    }

    @Test fun j098RecruiterInboxMovesOneApplicationOnlyAfterConfirmation() {
        open(Desk.INBOX, "recruiter") {
            if (it.method == "GET") {
                assertEquals("/recruiter/applications?markViewed=0", it.path)
                val status = if (writes().isEmpty()) "SUBMITTED" else "OFFER"
                """{"applications":[{"id":"file7","candidateName":"Applicant Seven","jobTitle":"Analyst","status":"$status"}]}"""
            } else """{"application":{"id":"file7","status":"OFFER"}}"""
        }
        select(Desk.INBOX, "Applicant Seven")
        ui.onNodeWithText("Reference · file7").assertExists()
        tap("Job offer")
        dialog("Cancel")
        assertTrue(writes().isEmpty())
        tap("Job offer")
        dialog("Confirm")
        waitText("Saved.")
        assertEquals(listOf("GET", "PATCH", "GET"), calls.map { it.method })
        assertEquals("/recruiter/applications/file7", writes().single().path)
        assertEquals("OFFER", writes().single().data.getString("status"))
        select(Desk.INBOX, "Applicant Seven")
        ui.onNodeWithText("Job offer").assertExists()
        ui.onNodeWithText("Submitted").assertDoesNotExist()
        ui.onNode(hasText("Job offer") and hasClickAction()).assertDoesNotExist()
    }

    @Test fun j105CompanySetupRequiresANameAndReadsBackTheStoredCompany() {
        open(Desk.START_COMPANY, "recruiter") {
            assertEquals("/recruiter/profile", it.path)
            if (writes().isEmpty()) """{"profile":{}}"""
            else """{"profile":{"companyName":"Fixture Ltd","sector":"Energy","location":"Buea"}}"""
        }
        ui.onNodeWithText("Save").assertIsNotEnabled()
        field(0, "    ")
        ui.onNodeWithText("Save").assertIsNotEnabled()
        field(0, "  Fixture Ltd ")
        field(1, "Energy")
        field(3, "Buea")
        tap("Save")
        waitText("Saved.")
        assertEquals(listOf("GET", "PUT", "GET"), calls.map { it.method })
        val result = writes().single().data
        assertEquals("Fixture Ltd", result.getString("companyName"))
        assertEquals("Energy", result.getString("sector"))
        assertEquals("Buea", result.getString("location"))
        ui.onNodeWithText("Fixture Ltd").assertExists()
        ui.onNodeWithText("Buea").assertExists()
    }

    @Test fun j106RecruiterCountsFollowPassiveInboxAndDiscardStaleData() {
        open(Desk.EMPLOYER, "recruiter") {
            assertEquals("/recruiter/applications?markViewed=0", it.path)
            if (calls.size == 1) """{"applications":[{"status":"SUBMITTED"},{"status":"INTERVIEW"},{"status":"OFFER"},{"status":"INTERVIEW"}]}"""
            else """{"applications":[]}"""
        }
        assertTrue(calls.isEmpty())
        tap("Show my metrics")
        waitText("Applications loaded · 4")
        ui.onNodeWithText("Interviews · 2").assertExists()
        ui.onNodeWithText("Offers · 1").assertExists()
        tap("Refresh my metrics")
        waitText("Applications loaded · 0")
        ui.onNodeWithText("Interviews · 0").assertExists()
        ui.onNodeWithText("Offers · 0").assertExists()
        ui.onNodeWithText("Interviews · 2").assertDoesNotExist()
        assertEquals(listOf("GET", "GET"), calls.map { it.method })
    }

    @Test fun j107CompanyProfileDiscardsCancelledChangesAndReloadsTheSavedAddress() {
        open(Desk.COMPANY, "recruiter") {
            assertEquals("/recruiter/profile", it.path)
            val location = if (writes().isEmpty()) "Douala" else "Kribi"
            """{"profile":{"companyName":"Sample Agency","location":"$location","sector":"Logistics"}}"""
        }
        tap("Edit profile")
        field(0, "Wrong company")
        tap("Cancel")
        ui.onNodeWithText("Sample Agency").assertExists()
        assertTrue(writes().isEmpty())
        tap("Edit profile")
        field(3, "  Kribi  ")
        tap("Save")
        waitText("Saved.")
        ui.onNodeWithText("Kribi").assertExists()
        ui.onNodeWithText("Douala").assertDoesNotExist()
        val result = writes().single().data
        assertEquals("Sample Agency", result.getString("companyName"))
        assertEquals("Logistics", result.getString("sector"))
        assertEquals("Kribi", result.getString("location"))
        assertEquals(listOf("GET", "PUT", "GET"), calls.map { it.method })
    }

    @Test fun j111WrongRevocationReceiptCannotConfirmSignOut() {
        open(Desk.SECURITY) {
            if (it.method == "GET") """{"devices":[
                {"label":"New phone","deviceId":"current","active":true,"current":true},
                {"label":"Old phone","deviceId":"previous","active":true,"current":false}
            ]}"""
            else """{"ok":true,"revokedDeviceId":"unrelated"}"""
        }
        select(Desk.SECURITY, "New phone")
        ui.onNodeWithText("Sign out this device").assertDoesNotExist()
        tap("Back to list")
        select(Desk.SECURITY, "Old phone")
        tap("Sign out this device")
        dialog("Sign out")
        waitText("Unconfirmed.", true)
        ui.onNodeWithText("Saved.").assertDoesNotExist()
        assertEquals("DELETE", writes().single().method)
        assertEquals("/device-sessions/previous", writes().single().path)
        assertEquals(1, readCount())
    }

    @Test fun j116TalentSummaryWritesOnlyTheChangedFieldAndReopensWithoutLosingHistory() {
        open(Desk.PROFILE) {
            assertEquals("/profile", it.path)
            if (it.method == "PUT") """{"ok":true}"""
            else {
                val summary = if (writes().isEmpty()) "Junior accountant" else "Budget lead"
                """{"user":{"displayName":"Talent Sample"},"profile":{"headline":"Accounting","summary":"$summary","location":"Buea","targetRoles":["Auditor"]},"experiences":[{"title":"Intern","company":"Sample Agency"}]}"""
            }
        }
        tap("Edit profile")
        field(1, " Budget lead ")
        tap("Save")
        // The editable profile and the confirmation are separate items in a lazy list.
        // Wait for the read after the write, then bring the confirmation into view.
        ui.waitUntil(10000) { readCount() == 2 }
        assertEquals(listOf("GET", "PUT", "GET"), calls.map { it.method })
        waitPage(Desk.PROFILE)
        val page = ui.onNodeWithTag("ready" + Desk.PROFILE.route)
        page.performScrollToIndex(0)
        waitText("Saved.")
        ui.onNodeWithText("Saved.").assertIsDisplayed()
        page.performScrollToNode(hasText("Budget lead"))
        ui.onNodeWithText("Budget lead").assertIsDisplayed()
        ui.onNodeWithText("Junior accountant").assertDoesNotExist()
        ui.onNodeWithText("Intern · Sample Agency").assertExists()
        ui.onNodeWithText("Auditor").assertExists()
        assertEquals(listOf("GET", "PUT", "GET"), calls.map { it.method })
        val payload = writes().single().data
        assertEquals(2, payload.length())
        assertEquals("profil", payload.getString("section"))
        assertEquals("Budget lead", payload.getString("summary"))
    }
}
