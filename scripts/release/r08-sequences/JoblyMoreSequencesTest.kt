package com.jobly.android

import android.os.SystemClock
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import java.util.concurrent.CopyOnWriteArrayList
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.io.File

/** Responses exist only in memory. No external transport, contact, mailbox or camera. */
private class JourneyData(private val role: String) : JoblyTransport {
    val writes = CopyOnWriteArrayList<String>()
    @Volatile var active = true
    fun session() = JoblySession(this).also { runBlocking { it.login("fixture", "local") } }
    override suspend fun request(path: String, method: String, body: JSONObject?, bearer: String): JSONObject {
        if (method == "POST" && path == "/auth/username/login" && bearer.isEmpty())
            return JSONObject().put("access_token", "fixture")
        check(bearer == "fixture")
        if (method == "GET" && path == "/me") return JSONObject().put("user",
            JSONObject().put("role",role).put("authUserId","qa-owner"))
        if (role == "admin" && method == "DELETE" && path == Desk.SPACES.api) {
            check(active && body?.field("code") == "QA_TEAM")
            writes.add("disable")
            active = false
            return JSONObject("""{"workspace":{"code":"QA_TEAM","enabled":false}}""")
        }
        check(method == "GET" && body == null)
        return when (path) {
            Desk.PEOPLE.api -> JSONObject("""{"talents":[
                {"name":"Sam QA","userId":"p1","location":"Douala","headline":"Design"},
                {"name":"Nora QA","userId":"p2","location":"Yaoundé","headline":"Finance"}]}""")
            "/recruiter/talents/profile?userId=p1" -> JSONObject("""{
                "profile":{"userId":"p1","publicDiscoverable":true,"headline":"Product design","location":"Douala"},
                "skills":[{"name":"Figma"}],"experiences":[
                {"title":"Designer","company":"Studio QA","startDate":"2024-05-01"}]}""")
            Desk.SPACES.api -> JSONObject().put("workspaces", JSONArray().put(JSONObject()
                .put("label","Équipe QA").put("code","QA_TEAM").put("enabled",active).put("updatedAt","2026-12-25")))
            Desk.CAREER.api -> JSONObject("""{"readiness":74,"nextBestAction":"Terminer le portfolio",
                "roadmap":[{"title":"Formation design","action":"Préparer une étude de cas"}],"gap":[]}""")
            Desk.BRAIN.api -> JSONObject("""{"context":{"goals":[{"title":"Créer un portfolio"}],
                "missions":[{"title":"Présenter deux projets"}],"reviews":[]}}""")
            Desk.PASS.api -> JSONObject("""{"pass":{"passUsages":0}}""")
            Desk.STATUS.api -> JSONObject("""{"request":{"id":"DEMO-015","status":"SUBMITTED",
                "createdAt":"2026-12-20","departCity":"Douala","arriveeCity":"Yaoundé"},
                "decision":{"reason":"Vérification du dossier en cours"},"costs":[]}""")
            Desk.REFERRAL.api -> JSONObject("""{"code":"DEMO22","link":"https://jobly.test/join?ref=DEMO22","referralKyc":"SUBMITTED"}""")
            else -> error("Unexpected request in isolated sequence")
        }
    }
}

class JoblyMoreSequencesTest {
    @get:Rule val ui = createComposeRule()
    private val files get() = InstrumentationRegistry.getInstrumentation().targetContext.filesDir
    private val language = DeskLanguage(false)
    private fun signal(name: String, ack: String) {
        ui.waitForIdle()
        File(files, name).writeText("ready")
        val deadline = SystemClock.elapsedRealtime() + 40000
        while (!File(files, ack).exists()) {
            check(SystemClock.elapsedRealtime() < deadline) { "No host acknowledgement for $name" }
            SystemClock.sleep(120)
        }
    }
    private fun start() { signal("movieReady", "movieGo"); hold() }
    private fun hold() { ui.waitForIdle(); SystemClock.sleep(1150) }
    private fun end() { hold(); signal("movieDone", "movieStop") }
    private val night = mutableStateOf(false)
    private fun switchTheme(dark: Boolean) {
        ui.runOnIdle { night.value = dark }
        ui.waitForIdle()
    }
    private fun show(content: @Composable () -> Unit) {
        ui.setContent { AlphaDesignTheme(if (night.value) "dark" else "light", motion = true) {
            Surface(Modifier.fillMaxSize()) { Box(Modifier.safeDrawingPadding()) { content() } }
        } }
    }
    private fun visible(label: String): SemanticsNodeInteraction {
        ui.waitUntil(12000) { ui.onAllNodesWithText(label).fetchSemanticsNodes().isNotEmpty() }
        return ui.onNodeWithText(label).performScrollTo().assertIsDisplayed()
    }
    private fun row(page: Desk, label: String): SemanticsNodeInteraction {
        val tag = "ready" + page.route
        ui.waitUntil(12000) { ui.onAllNodes(hasTestTag(tag) and hasScrollToIndexAction()).fetchSemanticsNodes().isNotEmpty() }
        ui.onNodeWithTag(tag).performScrollToNode(hasText(label))
        return ui.onNodeWithText(label).assertIsDisplayed()
    }

    private fun screen(data: JourneyData, initial: Desk) {
        val session = data.session()
        val page = mutableStateOf(initial)
        show { key(page.value) {
            DeskContent(session, language, page.value, { page.value = it }, { error("Expired") })
        } }
    }
    private fun awaitText(label: String) {
        ui.waitUntil(12000) { ui.onAllNodesWithText(label).fetchSemanticsNodes().isNotEmpty() }
        ui.onNodeWithText(label).assertIsDisplayed()
    }

    @Test fun profiles() {
        val data = JourneyData("recruiter")
        screen(data, Desk.PEOPLE)
        row(Desk.PEOPLE, "Nora QA")
        start()
        ui.onNode(hasSetTextAction()).performTextReplacement("Sam")
        row(Desk.PEOPLE, "Sam QA")
        ui.onNodeWithText("Nora QA").assertDoesNotExist()
        hold()
        row(Desk.PEOPLE, "Sam QA").performClick()
        visible("Product design")
        visible("Figma")
        hold()
        switchTheme(true)
        visible("Designer · Studio QA")
        hold()
        visible("Retour à la liste").performClick()
        row(Desk.PEOPLE, "Sam QA")
        ui.onNode(hasSetTextAction()).assertTextContains("Sam")
        ui.onNodeWithText("Nora QA").assertDoesNotExist()
        assertTrue(data.writes.isEmpty())
        end()
    }

    @Test fun otp() {
        val state = mutableStateOf(NativeSignupOtpState("sample-nonce-2026"))
        val attempts = mutableListOf<String>()
        var continued = false
        show {
            NativeSignupOtpScreen(state.value, true, {
                attempts.add(it)
                state.value = state.value.copy(busy=true, message="")
            }, { error("No outbound requests") }, { continued=true }, {})
        }
        visible("Vérifier").assertIsNotEnabled()
        start()
        val input = ui.onNode(hasSetTextAction() and hasText("Code reçu par e-mail"))
        input.performScrollTo().performTextReplacement("00000000")
        visible("Vérifier").assertIsEnabled().performClick()
        visible("Vérification en cours…").assertIsNotEnabled()
        ui.onNodeWithText("E-mail vérifié").assertDoesNotExist()
        hold()
        ui.runOnIdle { state.value = state.value.copy(busy=false, message="Code incorrect ou expiré.") }
        visible("Code incorrect ou expiré.")
        visible("Vérifier").assertIsNotEnabled()
        hold()
        input.performScrollTo().performTextReplacement("11111111")
        visible("Vérifier").assertIsEnabled().performClick()
        ui.runOnIdle {
            assertEquals(listOf("00000000","11111111"), attempts)
            assertFalse(continued)
            state.value = state.value.copy(verified=true, busy=false)
        }
        visible("E-mail vérifié")
        hold()
        visible("Continuer").performClick()
        ui.runOnIdle { assertTrue(continued) }
        end()
    }

    @Test fun workspace() {
        val data = JourneyData("admin")
        screen(data, Desk.SPACES)
        row(Desk.SPACES,"Actif")
        start()
        row(Desk.SPACES,"Équipe QA").performClick()
        visible("QA_TEAM")
        visible("Désactiver").performClick()
        awaitText("Annuler")
        hold()
        ui.onNodeWithText("Annuler").performClick()
        ui.runOnIdle { assertTrue(data.active); assertTrue(data.writes.isEmpty()) }
        visible("Désactiver").assertIsEnabled()
        hold()
        switchTheme(true)
        visible("Désactiver").performClick()
        awaitText("Confirmer")
        hold()
        ui.onNodeWithText("Confirmer").performClick()
        awaitText("Inactif")
        row(Desk.SPACES,"Inactif")
        assertEquals(listOf("disable"),data.writes.toList())
        assertFalse(data.active)
        end()
    }

    @Test fun referral() {
        val data = JourneyData("partner")
        val session = data.session()
        val card = NativePartnerReferral("DEMO22","https://jobly.test/join?ref=DEMO22")
        val showCard = mutableStateOf(true)
        val events = mutableListOf<String>()
        show {
            if (showCard.value) NativePartnerReferralScreen(card,"fr",
                onCopy={ check(it==card.link); events.add("copy") },
                onWeb={ error("Web not allowed") }, onShare={ check(it==card.link); events.add("share") },
                kyc="SUBMITTED", onBack={ events.add("back"); showCard.value=false })
            else DeskContent(session, language, Desk.REFERRAL, {}, { error("Expired") })
        }
        visible("DEMO22")
        visible("Dossier transmis, vérification humaine en attente")
        start()
        visible("Copier mon lien").assertIsEnabled().performClick()
        ui.runOnIdle { assertEquals(listOf("copy"),events) }
        hold()
        switchTheme(true)
        visible("Partager mon lien").performClick()
        ui.runOnIdle { assertEquals(listOf("copy","share"),events) }
        visible("Scanner indisponible").assertIsNotEnabled()
        hold()
        visible("Retour à l’espace partenaire").performClick()
        row(Desk.REFERRAL,"KYC · SUBMITTED")
        row(Desk.REFERRAL,"DEMO22")
        ui.runOnIdle { assertEquals(listOf("copy","share","back"),events) }
        assertTrue(data.writes.isEmpty())
        end()
    }

    @Test fun activation() {
        val actions = mutableListOf<ActivationAction>()
        val gateway = object : NativeActivationGateway {
            override fun clear() = Unit
            override suspend fun request(action: ActivationAction, body: JSONObject): NativeRecoveryReply {
                check(action == ActivationAction.VERIFY_TEMP && body.getString("code") == "123456")
                actions.add(action)
                return NativeRecoveryReply(200, JSONObject().put("verified", true).put("identifier", "JB-TEST"))
            }
        }
        show { NativeActivationScreen(gateway, false, {}, {}) }
        visible("Première connexion")
        start()
        ui.onNode(hasText("Identifiant") and hasSetTextAction()).performScrollTo().performTextReplacement("JB-TEST")
        ui.onNodeWithTag("activation-code-code").performScrollTo().performTextReplacement("123456")
        visible("Continuer").assertIsEnabled()
        hold()
        visible("Continuer").performClick()
        visible("Activez votre accès")
        ui.onNodeWithTag("activation-new-password").assertExists()
        ui.onNodeWithTag("activation-confirm-password").assertExists()
        ui.onNodeWithText("Compte activé").assertDoesNotExist()
        hold()
        switchTheme(true)
        visible("Configurer mon compte").assertIsDisplayed()
        assertEquals(listOf(ActivationAction.VERIFY_TEMP),actions)
        end()
    }

    @Test fun portrait() {
        // A geometric silhouette, no personal photograph or camera input.
        val image = Bitmap.createBitmap(120,180,Bitmap.Config.ARGB_8888)
        val canvas = Canvas(image)
        val ink = Paint(Paint.ANTI_ALIAS_FLAG).apply { color=Color.rgb(253,195,89) }
        canvas.drawCircle(60f,48f,33f,ink)
        ink.color=Color.rgb(30,162,212)
        canvas.drawRoundRect(9f,88f,111f,177f,32f,32f,ink)
        val sample = NativeTalentHomeData(firstName="Sam",offers=3,applications=2,completion=82)
        val data = mutableStateOf(sample)
        show { NativeTalentHomeScreen(data.value,"fr",{}, {}, {}, motion=true) }
        val portrait = ui.onNodeWithContentDescription("Votre portrait de profil")
        portrait.assertDoesNotExist()
        start()
        ui.runOnIdle { data.value = sample.copy(portrait=image.asImageBitmap(),cutout=true) }
        portrait.assertIsDisplayed()
        hold()
        val list = ui.onNode(SemanticsMatcher.keyIsDefined(SemanticsProperties.VerticalScrollAxisRange))
        fun move(dp: Int) {
            val amount = dp * InstrumentationRegistry.getInstrumentation().targetContext.resources.displayMetrics.density
            val range = list.fetchSemanticsNode().config[SemanticsProperties.VerticalScrollAxisRange]
            val before = range.value()
            list.performSemanticsAction(SemanticsActions.ScrollBy) { action -> check(action(0f,amount)) }
            ui.waitForIdle()
            assertEquals(amount, range.value()-before, 2f)
            portrait.assertIsDisplayed()
        }
        move(96)
        hold()
        switchTheme(true)
        move(-96)
        ui.onNodeWithContentDescription("Candidatures").assertIsDisplayed()
        end()
    }

    @Test fun mobility() {
        val data = JourneyData("talent")
        screen(data,Desk.PASS)
        row(Desk.PASS,"Ce pass est épuisé.")
        start()
        row(Desk.PASS,"Suivi mobilité").performClick()
        row(Desk.STATUS,"DEMO-015")
        row(Desk.STATUS,"Envoyée")
        hold()
        switchTheme(true)
        row(Desk.STATUS,"Douala → Yaoundé")
        row(Desk.STATUS,"Vérification du dossier en cours")
        hold()
        row(Desk.STATUS,"Actualiser").performClick()
        row(Desk.STATUS,"DEMO-015")
        assertTrue(data.writes.isEmpty())
        end()
    }

    @Test fun career() {
        val data = JourneyData("talent")
        screen(data,Desk.CAREER)
        row(Desk.CAREER,"74")
        row(Desk.CAREER,"Formation design")
        start()
        row(Desk.CAREER,"Objectifs et missions").performClick()
        row(Desk.BRAIN,"Créer un portfolio")
        row(Desk.BRAIN,"Présenter deux projets")
        hold()
        switchTheme(true)
        row(Desk.BRAIN,"Bilans")
        row(Desk.BRAIN,"Aucun élément.")
        hold()
        row(Desk.BRAIN,"Actualiser").performClick()
        row(Desk.BRAIN,"Créer un portfolio")
        assertTrue(data.writes.isEmpty())
        end()
    }
}
