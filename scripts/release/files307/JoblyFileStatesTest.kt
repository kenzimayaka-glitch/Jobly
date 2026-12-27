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
class JoblyFileStatesTest {
    private val gate = kotlinx.coroutines.CompletableDeferred<Unit>()
    private var target = ""
    @Volatile private var attempt = 0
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
            if (path.startsWith(target)) {
                when (++attempt) {
                    1 -> { gate.await(); throw java.net.UnknownHostException() }
                    2 -> throw JoblyFailure(403)
                    3 -> if (target.contains("reports")) return JSONObject("""{"reviews":[]}""")
                         else if (target.contains("community")) return JSONObject("""{"posts":[]}""")
                }
            }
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

    private fun interrupt(id:String, button:String, file:Boolean=false) {
        val progress = SemanticsMatcher.keyIsDefined(androidx.compose.ui.semantics.SemanticsProperties.ProgressBarRangeInfo)
        ui.waitUntil(12000){ ui.onAllNodes(progress).fetchSemanticsNodes().isNotEmpty() }
        ui.onNode(progress).assertIsDisplayed()
        saveFrame016("J-$id-loading")
        gate.complete(Unit)
        val message="Dossier ou avis 360 indisponible."
        visible(if(file) message else language.error(java.net.UnknownHostException()))
        saveFrame016("J-$id-offline")
        visible(button).assertIsEnabled().performClick()
        ui.waitUntil(12000){attempt==2}
        visible(if(file) message else language.error(JoblyFailure(403)))
        saveFrame016("J-$id-denied")
        visible(button).assertIsEnabled().performClick()
    }

    @Test fun application(){
        target="/applications/"
        show { ReviewFile(language,it,"app24"){ fail() } }
        visible("Relire le dossier").performClick()
        interrupt("024","Relire le dossier")
        visible("CV adapté QA")
        ui.onNode(hasSetTextAction()).performTextReplacement("")
        visible("Envoyer par Gmail").assertIsNotEnabled()
        saveFrame016("J-024-empty-letter")
        assertEquals(3,attempt)
    }

    @Test fun negotiation(){
        target="/recruitment360/decisions"
        val row=JSONObject().put("id","app51")
        show { RecruitmentFile(language,it,row){ fail() } }
        visible("Consulter le dossier 360").performClick()
        interrupt("051","Consulter le dossier 360",true)
        visible("345000 XAF")
        saveFrame016("J-051-resumed")
    }

    @Test fun reports(){
        target="/recruitment360/reports"
        val row=JSONObject().put("id","app52")
        show { RecruitmentFile(language,it,row){ fail() } }
        visible("Consulter le dossier 360").performClick()
        interrupt("052","Consulter le dossier 360",true)
        visible("Aucun avis.")
        saveFrame016("J-052-empty")
    }

    @Test fun posts(){
        target="/community/"
        val row=JSONObject().put("id","group53").put("isMember",true)
        show { CommunityInfo(it,row,language,false){ fail() } }
        interrupt("053","Réessayer")
        visible("Aucune publication.")
        saveFrame016("J-053-empty")
    }

    @Test fun event(){
        target="/events/"
        val row=JSONObject().put("id","event61")
        show { EventInfo(it,row,language){ fail() } }
        interrupt("061","Réessayer")
        visible("Salle QA")
        saveFrame016("J-061-resumed")
    }

    @Test fun uncertainSendCannotBeRetriedAsRead(){
        var reads=0
        var sends=0
        val io=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                if(path=="/auth/username/login")return JSONObject().put("access_token","fixture")
                if(path=="/me")return JSONObject("""{"user":{"role":"talent","authUserId":"fixture"}}""")
                assertEquals("/applications/mail24/submit",path)
                if(method=="GET"){
                    reads++
                    return JSONObject("""{"recipient":"contact@example.test","channel":"GMAIL","application":{"id":"mail24","status":"USER_REVIEW","letterText":"Lettre de test"}}""")
                }
                assertEquals("POST",method)
                assertEquals("contact@example.test",body?.optString("expectedRecipient"))
                assertEquals("Lettre de test",body?.optString("letterText"))
                sends++
                throw java.net.SocketTimeoutException()
            }
        }
        val session=JoblySession(io)
        runBlocking{session.login("fixture","local")}
        ui.setContent{AlphaDesignTheme("dark",motion=false){
            Column(Modifier.verticalScroll(rememberScrollState())){
                ReviewFile(language,session,"mail24"){fail()}
            }
        }}
        visible("Relire le dossier").performClick()
        visible("Envoyer par Gmail").performClick()
        ui.onNodeWithText("Annuler").performClick()
        ui.runOnIdle{assertEquals(0,sends)}
        visible("Envoyer par Gmail").performClick()
        ui.onNodeWithText("Envoyer").performClick()
        visible("Vérifiez le dossier et les envois Gmail avant toute nouvelle tentative.")
        ui.onNodeWithText("Relire le dossier").assertDoesNotExist()
        ui.onNodeWithText("Envoyer par Gmail").assertDoesNotExist()
        assertEquals(1,reads)
        assertEquals(1,sends)
        saveFrame016("J-024-uncertain")
    }
}
