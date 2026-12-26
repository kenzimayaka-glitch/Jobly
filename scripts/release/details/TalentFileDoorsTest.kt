package com.jobly.android

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.util.concurrent.CopyOnWriteArrayList

/** Only synthetic reads. Any accidental business write fails immediately. */
class TalentFileDoorsTest {
    @get:Rule val ui = createComposeRule()
    private val language = DeskLanguage(false)
    private val reads = CopyOnWriteArrayList<String>()
    private val transport = object : JoblyTransport {
        override suspend fun request(path: String, method: String, body: JSONObject?, bearer: String): JSONObject {
            if (path == "/auth/username/login" && method == "POST" && bearer.isEmpty()) {
                return JSONObject().put("access_token", "synthetic")
            }
            assertEquals("synthetic", bearer)
            assertEquals("GET", method)
            assertNull(body)
            if (path == "/me") return JSONObject("""{"user":{"role":"talent","authUserId":"talentQA"}}""")
            reads.add(path)
            return when (path) {
                "/applications/app24/submit" -> JSONObject("""{
                    "subject":"Dossier QA","recipient":"review@example.test","channel":"GMAIL",
                    "application":{"id":"app24","status":"USER_REVIEW","letterText":"Lettre QA","tailoredCvText":"CV adapté QA"}
                }""")
                "/recruitment360/decisions?applicationId=app51" -> JSONObject("""{"workspace":{
                    "application":{"id":"app51","recruitment360Status":"OFFER"},
                    "recruitment":{"id":"rec51","currentState":"NEGOTIATION"},
                    "offer":{"salaryProposed":345000,"salaryCurrency":"XAF","responseDeadline":"2027-02-20"}
                }}""")
                "/recruitment360/decisions?applicationId=app52" -> JSONObject("""{"workspace":{
                    "application":{"id":"app52","recruitment360Status":"HIRED"},
                    "recruitment":{"id":"rec52","currentState":"CLOSED"}
                }}""")
                "/recruitment360/reports?recruitmentId=rec52&applicationId=app52&candidate=1" -> JSONObject("""{
                    "reviews":[{"id":"r52","applicationId":"app52","status":"PENDING","comment":"Commentaire QA",
                    "processRating":4,"experienceRating":3,"joblyRating":5,"recommendation":true}]
                }""")
                "/community/group53/posts" -> JSONObject("""{"posts":[
                    {"content":"Atelier entre membres","createdAt":"2026-12-10T10:00:00Z"}
                ]}""")
                "/events/event61" -> JSONObject("""{"event":{
                    "venue":"Salle QA","organizerName":"Collectif QA","mode":"PHYSICAL",
                    "registrationUrl":"https://example.test/inscription","registrationDeadline":"2027-01-14"
                }}""")
                "/events/payments/ref64/manual" -> JSONObject("""{"payment":{
                    "id":"ref64","status":"PENDING","amount":2500,"currency":"XAF","createdAt":"2026-12-19T09:00:00Z"
                }}""")
                else -> throw AssertionError("Unexpected test request")
            }
        }
    }

    private fun show(content: @Composable (JoblySession) -> Unit) {
        val session = JoblySession(transport)
        runBlocking { session.login("fixture", "local") }
        ui.setContent {
            AlphaDesignTheme("light", motion = false) {
                Column(Modifier.verticalScroll(rememberScrollState())) { content(session) }
            }
        }
    }

    private fun visible(text: String): SemanticsNodeInteraction {
        ui.waitUntil(12_000) { ui.onAllNodesWithText(text).fetchSemanticsNodes().isNotEmpty() }
        return ui.onNodeWithText(text).performScrollTo().assertIsDisplayed()
    }

    @Test fun j024ReviewFileRequiresLetterAndPreservesDraft() {
        show { session -> ReviewFile(language, session, "app24") { fail("Unexpected expiry") } }
        assertTrue(reads.isEmpty())
        visible("Relire le dossier").performClick()
        visible("Dossier QA · review@example.test · GMAIL")
        visible("CV adapté QA")
        visible("Envoyer par Gmail").assertIsEnabled()
        ui.onNode(hasSetTextAction()).assertTextContains("Lettre QA").performTextReplacement("")
        visible("Envoyer par Gmail").assertIsNotEnabled()
        ui.onNode(hasSetTextAction()).performTextReplacement("Brouillon local")
        visible("Envoyer par Gmail").assertIsEnabled()
        ui.onNode(hasSetTextAction()).assertTextContains("Brouillon local")
        assertEquals(listOf("/applications/app24/submit"), reads.toList())
    }

    @Test fun j051RecruitmentFileShowsOfferAndDeadlineWithoutClosingReview() {
        val row = JSONObject().put("id","app51")
        show { session -> RecruitmentFile(language, session, row) { fail("Unexpected expiry") } }
        visible("Consulter le dossier 360").performClick()
        visible("Négociation")
        visible("Proposition d’embauche")
        visible("345000 XAF")
        visible("20 février 2027")
        ui.onNodeWithText("Avis de clôture").assertDoesNotExist()
        assertEquals(listOf("/recruitment360/decisions?applicationId=app51"), reads.toList())
    }

    @Test fun j052ReadOwnClosedFileAndOpenSavedScoresWithoutWriting() {
        val row = JSONObject().put("id","app52")
        show { session -> RecruitmentFile(language, session, row) { fail("Unexpected expiry") } }
        visible("Consulter le dossier 360").performClick()
        visible("Clôturé")
        visible("Embauche confirmée")
        visible("En attente")
        visible("Avis de clôture")
        visible("Commentaire QA")
        visible("Modifier mon avis").performClick()
        visible("Processus · 4/5")
        visible("Expérience · 3/5")
        visible("Jobly · 5/5")
        ui.onNode(hasSetTextAction()).assertTextContains("Commentaire QA")
        visible("Envoyer mon avis").assertIsEnabled()
        assertEquals(listOf("/recruitment360/decisions?applicationId=app52",
            "/recruitment360/reports?recruitmentId=rec52&applicationId=app52&candidate=1"), reads.toList())
    }

    @Test fun j053CommunityPostsOnlyLoadForAnActiveMember() {
        val row = mutableStateOf(JSONObject().put("id","group53").put("membershipRole","BANNED"))
        show { session ->
            CommunityInfo(session, row.value, language, false) { fail("Unexpected membership change") }
        }
        visible("Accès suspendu.")
        ui.onNodeWithText("Rejoindre la communauté").assertDoesNotExist()
        ui.runOnIdle { row.value = JSONObject().put("id","group53").put("isMember",false) }
        visible("Rejoindre la communauté").assertIsEnabled()
        assertTrue(reads.isEmpty())
        ui.runOnIdle { row.value = JSONObject().put("id","group53").put("isMember",true).put("memberCount",9) }
        visible("Publications")
        visible("Atelier entre membres")
        visible(deskLocalDate("2026-12-10T10:00:00Z", language, showTime = false))
        assertEquals(listOf("/community/group53/posts"), reads.toList())
    }

    @Test fun j061ReadEventWithoutFollowingRegistrationLink() {
        val row = JSONObject().put("id","event61")
        show { session -> EventInfo(session, row, language) { fail("Unexpected session expiry") } }
        visible("Salle QA")
        visible("En présentiel")
        ui.onNodeWithText("PHYSICAL").assertDoesNotExist()
        visible("Collectif QA")
        visible("https://example.test/inscription")
        visible("14 janvier 2027")
        assertEquals(listOf("/events/event61"), reads.toList())
    }

    @Test fun j064FindPaymentAndReturnWithoutPublishingOrPaying() {
        show { session ->
            val scope = rememberCoroutineScope()
            PublishEvent(language, session, false,
                { _, _ -> fail("Unexpected publication request") },
                { read -> scope.launch { read() }; Unit })
        }
        visible("Créer").assertIsNotEnabled()
        visible("Retrouver un paiement").performClick()
        visible("Consulter").assertIsNotEnabled()
        ui.onNode(hasSetTextAction()).performTextReplacement("../wrong")
        visible("Consulter").assertIsNotEnabled()
        assertTrue(reads.isEmpty())
        ui.onNode(hasSetTextAction()).performTextReplacement("ref64")
        visible("Consulter").assertIsEnabled().performClick()
        visible("2500 · XAF")
        visible("En attente")
        visible(deskLocalDate("2026-12-19T09:00:00Z", language, showTime = false))
        visible("Revenir au formulaire").performClick()
        visible("Créer").assertIsNotEnabled()
        ui.onNodeWithText("2500 · XAF").assertDoesNotExist()
        assertEquals(listOf("/events/payments/ref64/manual"), reads.toList())
    }
}
