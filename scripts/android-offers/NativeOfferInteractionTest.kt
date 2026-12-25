package com.jobly.android

import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.io.IOException
import java.util.concurrent.CopyOnWriteArrayList

private const val firstTitle = "Analyste QA"
private const val ticket = "REF-041"
private const val sentAt = "2026-12-25T10:25:00Z"
private const val receiptLabel = "Candidature reçue · $ticket · $sentAt"
private const val applyTag = "desk-apply"

private fun sampleOffer(title: String = firstTitle, id: String = "offer01", source: String = "recruiter") =
    JSONObject().put("title", title).put("id", id).put("source", source)
        .put("description", "Mission de test").put("companyName", "Atelier QA")
        .put("status", "published")

private fun recordedApplication() = JSONObject()
    .put("id", ticket).put("job", sampleOffer()).put("recruiterJobId", "offer01")
    .put("status", "SUBMITTED").put("submittedAt", sentAt).put("jobTitle", firstTitle)
    .put("candidateName", "Profil QA")

/** All requests, including login, terminate here. No APK credentials, files or real delivery. */
private class OfferTransport(val role: String = "talent", val owner: String = "person01") : JoblyTransport {
    val offers = mutableListOf(sampleOffer())
    val applications = mutableListOf<JSONObject>()
    val reads = CopyOnWriteArrayList<String>()
    val writes = CopyOnWriteArrayList<Pair<String, JSONObject>>()
    val actions get() = writes.filter { it.first.startsWith("/jobs/") }.map { it.second.getString("action") }

    var prepareGate: CompletableDeferred<Unit>? = null
    var submitGate: CompletableDeferred<Unit>? = null
    var preparation = "READY"
    var submission = "RECEIVED"
    var revision = "rev1"
    var version = "2026-12-21T00:00:00Z"
    var loseResponse = false
    var revoked = false
    var unavailableInbox = false

    fun login() = JoblySession(this).also { runBlocking { it.login("fixture", "local") } }

    private fun receipt() = JSONObject().put("state", "RECEIVED").put("revision", revision)
        .put("reference", ticket).put("submittedAt", sentAt)

    override suspend fun request(path: String, method: String, body: JSONObject?, bearer: String): JSONObject {
        if (path == "/auth/username/login" && method == "POST" && bearer.isBlank()) {
            return JSONObject().put("access_token", "qa-$owner")
        }
        check(bearer == "qa-$owner")
        if (method == "GET") {
            reads.add(path)
            return when (path) {
                "/me" -> JSONObject().put("user", JSONObject().put("role", role).put("authUserId", owner))
                "/jobs?page=1&limit=20", Desk.OFFERS.api -> JSONObject().put("jobs", JSONArray(offers))
                Desk.FILES.api, Desk.INBOX.api -> {
                    if (unavailableInbox) throw JoblyFailure(503)
                    JSONObject().put("applications", JSONArray(applications))
                }
                "/applications/mail01/submit" -> JSONObject().put("channel", "GMAIL")
                    .put("subject", "Test").put("recipient", "fixture@example.test")
                    .put("application", applications.single { it.getString("id") == "mail01" })
                else -> {
                    val offer = offers.single { path == "/jobs/" + it.getString("id") + "?source=" + it.getString("source") }
                    JSONObject().put("source", offer.getString("source")).put("job", JSONObject(offer.toString()))
                }
            }
        }
        check(method == "POST")
        val payload = checkNotNull(body)
        writes.add(path to JSONObject(payload.toString()))
        if (path == "/ai/APPLICATION_COPILOT") {
            return JSONObject().put("ok", true).put("operation", "APPLICATION_COPILOT")
                .put("output", "Projet de lettre QA").put("remaining", 7)
        }
        check(path == "/jobs/offer01" && role == "talent")
        check(payload.getString("owner") == owner && payload.getString("source") == "recruiter")
        return when (payload.getString("action")) {
            "prepare" -> {
                prepareGate?.await()
                if (preparation == "RECEIVED") receipt()
                else JSONObject().put("state", preparation).put("revision", revision).also {
                    if (preparation == "READY") it.put("file", "CV-QA.pdf").put("version", version)
                }
            }
            "render" -> {
                check(payload.getBoolean("rendered") && payload.getString("revision") == revision)
                JSONObject().put("state", "RECORDED")
            }
            "apply" -> {
                check(payload.getBoolean("consent"))
                submitGate?.await()
                if (revoked) throw JoblyFailure(401)
                if (submission != "RECEIVED") return JSONObject().put("state", submission)
                preparation = "RECEIVED"
                applications.add(recordedApplication())
                if (loseResponse) throw IOException("Simulated loss after commit")
                receipt()
            }
            else -> error("Unexpected offer operation")
        }
    }
}

/** Compose interactions only. Deduplication time windows and quota are exercised in PostgreSQL. */
class NativeOfferInteractionTest {
    @get:Rule val ui = createComposeRule()
    private val screen = mutableStateOf<Pair<JoblySession, Desk>?>(null)
    private val english = mutableStateOf(false)

    private fun show(transport: OfferTransport, tab: Desk = Desk.JOBS): JoblySession {
        val session = transport.login()
        screen.value = session to tab
        ui.setContent {
            AlphaDesignTheme(if (english.value) "dark" else "light", motion = false) {
                screen.value?.let { (user, page) ->
                    key(user, page) {
                        DeskContent(user, DeskLanguage(english.value), page, { screen.value = user to it }, {
                            user.close()
                            screen.value = null
                        })
                    }
                }
            }
        }
        awaitNode(hasTestTag("ready" + tab.route))
        return session
    }

    private fun switchTo(user: JoblySession, page: Desk) {
        ui.runOnIdle {
            val previous = screen.value?.first
            if (previous !== user) previous?.close()
            screen.value = user to page
        }
        awaitNode(hasTestTag("ready" + page.route))
    }

    private fun awaitNode(matcher: SemanticsMatcher) {
        ui.waitUntil(15_000) { ui.onAllNodes(matcher).fetchSemanticsNodes().isNotEmpty() }
    }

    private fun detail(text: String): SemanticsNodeInteraction {
        awaitNode(hasText(text))
        return ui.onNodeWithText(text).performScrollTo().assertIsDisplayed()
    }

    private fun listing(page: Desk, text: String): SemanticsNodeInteraction {
        awaitNode(hasTestTag("ready" + page.route) and hasScrollToIndexAction())
        ui.onNodeWithTag("ready" + page.route).performScrollToNode(hasText(text))
        return ui.onNodeWithText(text).assertIsDisplayed()
    }

    private fun openJob(title: String = firstTitle) {
        listing(Desk.JOBS, title).performClick()
        awaitNode(hasText("Retour à la liste"))
    }

    private fun applyButton(): SemanticsNodeInteraction {
        awaitNode(hasTestTag(applyTag))
        return ui.onNodeWithTag(applyTag).performScrollTo().assertIsDisplayed()
    }

    private fun noSubmission() {
        ui.onNodeWithTag(applyTag).assertDoesNotExist()
        ui.onNodeWithText("Candidature reçue", substring = true).assertDoesNotExist()
    }

    @Test fun vue01_renderFollowsVisibleDetailAndPreparedRevision() {
        val gate = CompletableDeferred<Unit>()
        val f = OfferTransport().also { it.prepareGate = gate }
        show(f)
        openJob()
        detail("Atelier QA")
        ui.waitUntil(15_000) { "prepare" in f.actions }
        assertEquals(listOf("prepare"), f.actions)
        gate.complete(Unit)
        applyButton().assertIsEnabled()
        assertEquals(listOf("prepare", "render"), f.actions)
        val signal = f.writes.last().second
        assertEquals("rev1", signal.getString("revision"))
        assertTrue(signal.getBoolean("rendered"))
        assertFalse(signal.has("consent"))
        assertFalse(signal.has("version"))
    }

    @Test fun vue02_scrollRefreshAndAbandonedDetailNeverSignalARender() {
        val gate = CompletableDeferred<Unit>()
        val f = OfferTransport().also { it.prepareGate = gate }
        for (i in 2..18) f.offers.add(sampleOffer("Mission $i", "item$i"))
        show(f)
        listing(Desk.JOBS, "Mission 18")
        listing(Desk.JOBS, "Actualiser").performClick()
        ui.waitUntil(15_000) { f.reads.count { it.startsWith("/jobs?") } == 2 }
        assertTrue(f.writes.isEmpty())
        assertFalse(f.reads.any { it.startsWith("/jobs/") })
        openJob()
        ui.waitUntil(15_000) { "prepare" in f.actions }
        detail("Retour à la liste").performClick()
        listing(Desk.JOBS, firstTitle)
        gate.complete(Unit)
        ui.runOnIdle { assertEquals(listOf("prepare"), f.actions) }
    }

    @Test fun vue03_recompositionIsSilentAndReconnectionUsesNewRevision() {
        val f = OfferTransport()
        val session = show(f)
        openJob()
        applyButton()
        ui.runOnIdle { english.value = true }
        detail("This PDF will be sent to the recruiter for this job.")
        ui.runOnIdle { english.value = false }
        applyButton()
        assertEquals(listOf("prepare", "render"), f.actions)
        val again = OfferTransport().also { it.revision = "rev2" }
        switchTo(again.login(), Desk.JOBS)
        assertTrue(session.recent.isEmpty())
        openJob()
        applyButton()
        assertEquals(listOf("prepare", "render"), again.actions)
        assertEquals("rev2", again.writes.last().second.getString("revision"))
    }

    @Test fun vue04_switchingRecruitersDropsTheOldDetailsAndCounters() {
        val a = OfferTransport("recruiter", "org01")
        a.offers.single().put("views", 27)
        val first = show(a, Desk.OFFERS)
        listing(Desk.OFFERS, firstTitle).performClick()
        detail("Vues · 27")
        val b = OfferTransport("recruiter", "org02").also { it.offers.clear() }
        switchTo(b.login(), Desk.OFFERS)
        listing(Desk.OFFERS, "Aucun résultat.")
        ui.onNodeWithText(firstTitle).assertDoesNotExist()
        ui.onNodeWithText("Vues · 27").assertDoesNotExist()
        assertTrue(first.recent.isEmpty())
        assertTrue(a.writes.isEmpty() && b.writes.isEmpty())
    }

    @Test fun vue05_zeroAndUnavailableRemainDistinctInListAndEditor() {
        val f = OfferTransport("recruiter")
        f.offers.single().put("views", 0)
        f.offers.add(sampleOffer("Autre poste", "offer02"))
        f.unavailableInbox = true
        show(f, Desk.OFFERS)
        listing(Desk.OFFERS, "Vues · 0").performClick()
        detail("Vues · 0")
        detail("Candidatures · Indisponible")
        detail("Retour à la liste").performClick()
        listing(Desk.OFFERS, "Vues · Indisponible").performClick()
        detail("Vues · Indisponible")
        ui.onNodeWithText("Vues · 0").assertDoesNotExist()
    }

    @Test fun vue06_viewsReceivedAndOpenedAreNotInterchangeable() {
        val f = OfferTransport("recruiter")
        f.offers.single().put("views", 12)
        f.applications.add(recordedApplication().put("viewedAt", sentAt))
        f.applications.add(recordedApplication().put("id", "REF-042").put("candidateName", "Second profil"))
        f.applications.add(recordedApplication().put("id", "REF-043").put("recruiterJobId", "offer02").put("candidateName", "Autre poste"))
        val user = show(f, Desk.OFFERS)
        listing(Desk.OFFERS, firstTitle).performClick()
        detail("Vues · 12")
        detail("Candidatures · 2")
        switchTo(user, Desk.ATS)
        listing(Desk.ATS, "Profil QA").performClick()
        detail("Consultation · $sentAt")
        detail("Référence · $ticket")
        assertEquals(2, f.reads.count { it == "/recruiter/applications?markViewed=0" })
        assertTrue(f.writes.isEmpty())
    }

    @Test fun apply01_singleExplicitTapUsesOnlyDisplayedVersionAndShowsReceipt() {
        val f = OfferTransport()
        show(f)
        openJob()
        detail("CV · CV-QA.pdf · 2026-12-21")
        detail("Ce PDF sera envoyé au recruteur de cette offre.")
        assertFalse("apply" in f.actions)
        applyButton().assertIsEnabled().performClick()
        detail(receiptLabel)
        ui.onNodeWithTag(applyTag).assertDoesNotExist()
        val payload = f.writes.single { it.second.optString("action") == "apply" }.second
        assertEquals("person01", payload.getString("owner"))
        assertEquals(f.revision, payload.getString("revision"))
        assertEquals(f.version, payload.getString("version"))
        assertTrue(payload.getBoolean("consent"))
        assertEquals(setOf("owner", "source", "action", "revision", "version", "consent"), payload.keys().asSequence().toSet())
    }

    @Test fun apply02_secondTouchWhileAwaitingReceiptDoesNotPostAgain() {
        val gate = CompletableDeferred<Unit>()
        val f = OfferTransport().also { it.submitGate = gate }
        show(f)
        openJob()
        applyButton().performClick()
        ui.waitUntil(15_000) { "apply" in f.actions }
        applyButton().assertIsNotEnabled().performTouchInput { click() }
        ui.runOnIdle { assertEquals(1, f.actions.count { it == "apply" }) }
        ui.onNodeWithText(receiptLabel).assertDoesNotExist()
        gate.complete(Unit)
        detail(receiptLabel)
        assertEquals(1, f.actions.count { it == "apply" })
    }

    @Test fun apply03_staleVersionRequiresFreshConsentAndClosureHasNoReceipt() {
        val f = OfferTransport().also { it.submission = "STALE" }
        show(f)
        openJob()
        applyButton().performClick()
        detail("Actualiser le dossier")
        noSubmission()
        ui.runOnIdle {
            f.version = "2026-12-23T08:00:00Z"
            f.revision = "rev2"
            f.submission = "CLOSED"
        }
        detail("Actualiser le dossier").performClick()
        detail("CV · CV-QA.pdf · 2026-12-23")
        assertEquals(1, f.actions.count { it == "apply" })
        applyButton().performClick()
        detail("Offre clôturée.")
        noSubmission()
        assertEquals(listOf("rev1", "rev2"), f.writes.map { it.second }
            .filter { it.optString("action") == "apply" }.map { it.getString("revision") })
    }

    @Test fun apply04_revokedSessionDropsPreparedDocumentBeforeAccountSwitch() {
        val f = OfferTransport().also { it.revoked = true }
        val first = show(f)
        openJob()
        applyButton().performClick()
        ui.waitUntil(15_000) { screen.value == null }
        noSubmission()
        ui.onNodeWithText("CV-QA.pdf", substring = true).assertDoesNotExist()
        assertEquals("", first.owner)
        val next = OfferTransport(owner = "person02").also { it.preparation = "EXISTING" }
        switchTo(next.login(), Desk.JOBS)
        openJob()
        detail("Un dossier existe déjà. Consultez vos candidatures.")
        noSubmission()
        assertFalse("apply" in next.actions)
        assertTrue(next.writes.all { it.second.getString("owner") == "person02" })
    }

    @Test fun apply05_missingCvThenQuotaOfferNoAutomaticResubmission() {
        val f = OfferTransport().also { it.preparation = "CV_REQUIRED" }
        show(f)
        openJob()
        detail("Ajoutez votre PDF dans Mes CV.")
        noSubmission()
        detail("Retour à la liste").performClick()
        ui.runOnIdle {
            f.preparation = "READY"
            f.submission = "QUOTA"
        }
        openJob()
        assertFalse("apply" in f.actions)
        applyButton().performClick()
        detail("Quota hebdomadaire atteint.")
        noSubmission()
        assertEquals(1, f.actions.count { it == "apply" })
        assertTrue(f.applications.isEmpty())
    }

    @Test fun apply06_externalRoutesAndCancelledGmailSendNeverCreateAReceipt() {
        val f = OfferTransport()
        val channels = listOf("GMAIL", "EXTERNAL", "WHATSAPP")
        channels.forEachIndexed { i, channel ->
            f.offers.add(sampleOffer(channel, "external$i", "discovery")
                .put("applicationProfile", JSONObject().put("channel", channel)))
        }
        f.applications.add(JSONObject().put("id", "mail01").put("job", sampleOffer("Dossier courrier"))
            .put("status", "USER_REVIEW").put("letterText", "Lettre de test"))
        val user = show(f)
        for (channel in channels) {
            openJob(channel)
            detail("Offre externe. Consultez les modalités de candidature de l’annonce.")
            noSubmission()
            detail("Retour à la liste").performClick()
        }
        assertTrue(f.writes.isEmpty())
        switchTo(user, Desk.FILES)
        listing(Desk.FILES, "Dossier courrier").performClick()
        detail("Relire le dossier").performClick()
        detail("Envoyer par Gmail").performClick()
        awaitNode(hasText("Confirmer l’envoi à fixture@example.test"))
        ui.onNodeWithText("Annuler").performClick()
        detail("Envoyer par Gmail")
        ui.onNodeWithText("Envoi confirmé", substring = true).assertDoesNotExist()
        assertTrue(f.writes.isEmpty())
        assertEquals(1, f.reads.count { it == "/applications/mail01/submit" })
    }

    @Test fun apply07_afterCommitNetworkLossReconcilesByReadbackOnly() {
        val f = OfferTransport().also { it.loseResponse = true }
        show(f)
        openJob()
        applyButton().performClick()
        detail("Envoi non confirmé. Vérifiez vos candidatures avant de réessayer.")
        ui.onNodeWithText(receiptLabel).assertDoesNotExist()
        applyButton().assertIsNotEnabled()
        detail("Vérifier à nouveau").performClick()
        detail(receiptLabel)
        ui.onNodeWithTag(applyTag).assertDoesNotExist()
        assertEquals(listOf("prepare", "render", "apply", "prepare", "render"), f.actions)
        assertEquals(1, f.applications.size)
    }

    @Test fun apply08_followUpAndSimulatedCoachRequireIndependentConsent() {
        val f = OfferTransport()
        val user = show(f)
        openJob()
        applyButton().performClick()
        detail(receiptLabel)
        switchTo(user, Desk.FILES)
        listing(Desk.FILES, firstTitle).performClick()
        detail("Référence · $ticket")
        detail("Envoi · $sentAt")
        assertEquals(1, f.reads.count { it == Desk.FILES.api })
        switchTo(user, Desk.WRITER)
        val ask = "Demander à J’IA"
        listing(Desk.WRITER, ask).assertIsNotEnabled()
        ui.onAllNodes(hasSetTextAction())[0].performTextReplacement("Analyste QA")
        listing(Desk.WRITER, ask).assertIsEnabled().performClick()
        awaitNode(hasText("Les champs seront transmis à J’IA et des crédits pourront être décomptés."))
        ui.onNodeWithText("Annuler").performClick()
        ui.runOnIdle { assertFalse(f.writes.any { it.first.startsWith("/ai/") }) }
        listing(Desk.WRITER, ask).performClick()
        ui.onNodeWithText("Confirmer").performClick()
        listing(Desk.WRITER, "Projet de lettre QA\n\nCrédits restants · 7")
        val prompt = f.writes.single { it.first == "/ai/APPLICATION_COPILOT" }.second
        assertEquals("Analyste QA", prompt.getString("jobTitle"))
        assertEquals(1, prompt.length())
        assertEquals(1, f.actions.count { it == "apply" })
    }
}
