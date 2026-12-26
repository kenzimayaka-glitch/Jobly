package com.jobly.android

import android.graphics.Bitmap
import androidx.compose.ui.graphics.asAndroidBitmap
import android.os.SystemClock
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.io.File
import java.util.concurrent.CopyOnWriteArrayList

/** Isolated Android 15. Real screens, synthetic responses. No external account or document. */
class JoblyR08ExtraTest {
    @get:Rule val ui = createComposeRule()
    private val fr = DeskLanguage(false)
    private val dark = mutableStateOf(false)
    private val requests = CopyOnWriteArrayList<String>()

    private fun session(role:String = "talent", answer:(String,JSONObject?) -> String):JoblySession {
        val api = object:JoblyTransport {
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
                if(path=="/auth/username/login" && method=="POST")return JSONObject().put("access_token","fixture")
                assertEquals("fixture",bearer)
                if(path=="/me")return JSONObject().put("user",JSONObject().put("authUserId","qa-r08").put("role",role))
                val key = "$method $path"
                requests.add(key)
                return JSONObject(answer(key,body))
            }
        }
        return JoblySession(api).also { runBlocking { it.login("fixture","local",role) } }
    }

    private fun show(content:@Composable ()->Unit) {
        ui.setContent {
            AlphaDesignTheme(if(dark.value)"dark" else "light",motion=false){
                Surface(Modifier.fillMaxSize()) { Box(Modifier.fillMaxSize().safeDrawingPadding().imePadding().clipToBounds().testTag("r08-viewport")) { content() } }
            }
        }
    }
    private fun display(session:JoblySession,page:Desk) {
        show { DeskContent(session,fr,page,{error("Unexpected navigation")},{error("Session expired")}) }
        ui.waitUntil(12000){ui.onAllNodesWithTag("ready"+page.route).fetchSemanticsNodes().isNotEmpty()}
    }
    private fun text(label:String):SemanticsNodeInteraction {
        ui.waitUntil(10000){ui.onAllNodesWithText(label).fetchSemanticsNodes().isNotEmpty()}
        return ui.onNodeWithText(label).performScrollTo().assertIsDisplayed()
    }
    private fun assertFieldInViewport(field: SemanticsNodeInteraction) {
        ui.waitForIdle()
        val viewport = ui.onNodeWithTag("r08-viewport").getUnclippedBoundsInRoot()
        val input = field.assertIsDisplayed().getUnclippedBoundsInRoot()
        assertTrue("Field label outside the safe area", input.top >= viewport.top - 1.dp)
        assertTrue("Field cut off by keyboard or navigation", input.bottom <= viewport.bottom + 1.dp)
    }

    private fun capture(name:String) {
        ui.waitForIdle()
        SystemClock.sleep(350)
        val device=InstrumentationRegistry.getInstrumentation()
        // Synchronise the target surface before reading pixels. Window changes can leave
        // UiAutomation one frame behind. Keep system dialogs in the device captures.
        val bitmap=if(name.startsWith("22-") || name.startsWith("23-") || name.startsWith("24-")){
            ui.onRoot().captureToImage().asAndroidBitmap().copy(Bitmap.Config.ARGB_8888,false)
        }else{
            var pixels:Bitmap?=null
            val deadline=SystemClock.elapsedRealtime()+6000
            while(pixels==null && SystemClock.elapsedRealtime()<deadline){
                val frame=device.uiAutomation.takeScreenshot()
                if(frame!=null){
                    val sample=Bitmap.createScaledBitmap(frame,54,120,true)
                    var low=255
                    var high=0
                    for(y in 10 until 110)for(x in 2 until 52){
                        val gray=android.graphics.Color.green(sample.getPixel(x,y))
                        low=minOf(low,gray)
                        high=maxOf(high,gray)
                    }
                    if(sample!==frame)sample.recycle()
                    if(high-low>=40)pixels=frame else frame.recycle()
                }
                if(pixels==null)SystemClock.sleep(150)
            }
            requireNotNull(pixels){"No rendered content before capture"}
        }
        try {
            val dir=File(device.targetContext.filesDir,"r08-extra")
            check(dir.isDirectory || dir.mkdirs())
            val file=File(dir,"$name.png")
            check(!file.exists())
            file.outputStream().use { check(bitmap.compress(Bitmap.CompressFormat.PNG,100,it)) }
        } finally { bitmap.recycle() }
    }

    @Test fun pdfConsentToReceipt() {
        val actions=CopyOnWriteArrayList<String>()
        val session=session { key,body ->
            when(key){
                "GET /jobs?page=1&limit=20" -> """{"jobs":[{"id":"offer1","title":"Analyste junior","location":"Douala","companyName":"Atelier QA","source":"recruiter"}]}"""
                "GET /jobs/offer1?source=recruiter" -> """{"source":"recruiter","job":{"id":"offer1","title":"Analyste junior","companyName":"Atelier QA","location":"Douala","contract":"CDI","description":"Suivi des stocks et rapprochement des écarts."}}"""
                "POST /jobs/offer1" -> {
                    val payload=requireNotNull(body)
                    val action=payload.getString("action")
                    actions.add(action)
                    when(action){
                        "prepare" -> """{"state":"READY","file":"CV-Analyste.pdf","version":"2026-12-20T10:00:00Z","revision":"r1"}"""
                        "render" -> """{"state":"RECORDED"}"""
                        "apply" -> {
                            assertTrue(payload.getBoolean("consent"))
                            assertEquals("r1",payload.getString("revision"))
                            assertEquals("2026-12-20T10:00:00Z",payload.getString("version"))
                            """{"state":"RECEIVED","reference":"DEMO-072","submittedAt":"2026-12-26T08:00:00Z"}"""
                        }
                        else -> error(action)
                    }
                }
                else -> error(key)
            }
        }
        display(session,Desk.JOBS)
        ui.onNodeWithTag("ready/jobs").performScrollToNode(hasText("Analyste junior"))
        ui.onNodeWithText("Analyste junior").assertIsDisplayed().performClick()
        text("CV · CV-Analyste.pdf · " + deskLocalDate("2026-12-20T10:00:00Z", fr, showTime = false))
        text("Ce PDF sera envoyé au recruteur de cette offre.")
        val submit=ui.onNodeWithTag("desk-apply").performScrollTo().assertIsEnabled()
        ui.waitUntil(8000){actions.size==2}
        assertEquals(listOf("prepare","render"),actions.toList())
        capture("01-offre-consentement-pdf")
        submit.performClick()
        text("Candidature reçue · DEMO-072 · " + deskLocalDate("2026-12-26T08:00:00Z", fr))
        ui.onNodeWithText("2026-12-26T08:00:00Z", substring = true).assertDoesNotExist()
        ui.onNodeWithTag("desk-apply").assertDoesNotExist()
        assertEquals(listOf("prepare","render","apply"),actions.toList())
        capture("02-offre-recu-candidature")
    }

    @Test fun submissionInterviewAndHiring() {
        val states=listOf("SUBMITTED","INTERVIEW","OFFER")
        var revision=0
        val session=session { key,_ ->
            when(key) {
                "GET /applications" -> {
                    val state=states[revision++]
                    val date=if(state=="SUBMITTED") "" else "2026-12-28T09:00:00Z"
                    """{"applications":[{"id":"DEMO-072","recruiterJobId":"offer1","job":{"title":"Analyste junior","companyName":"Atelier QA"},"status":"$state","submittedAt":"2026-12-26T08:00:00Z","interviewAt":"$date"}]}"""
                }
                "GET /recruitment360/decisions?applicationId=DEMO-072" ->
                    """{"workspace":{"application":{"id":"DEMO-072","recruitment360Status":"HIRED"},"recruitment":{"id":"rec52","currentState":"CLOSED"}}}"""
                "GET /recruitment360/reports?recruitmentId=rec52&applicationId=DEMO-072&candidate=1" ->
                    """{"reviews":[{"id":"r52","applicationId":"DEMO-072","status":"PENDING","comment":"Équipe disponible","processRating":4,"experienceRating":3,"joblyRating":5,"recommendation":true}]}"""
                else -> error(key)
            }
        }
        display(session,Desk.FILES)
        fun detail(expected:String) {
            ui.onNodeWithTag("ready/candidatures").performScrollToNode(hasText("Analyste junior"))
            ui.onNodeWithText("Analyste junior").performClick()
            text("Référence · DEMO-072")
            text(expected)
        }
        detail("Envoyée")
        capture("03-suivi-envoi")
        text("Retour à la liste").performClick()
        text("Actualiser").performClick()
        detail("Entretien")
        text("Entretien · " + deskLocalDate("2026-12-28T09:00:00Z", fr))
        ui.onNodeWithText("2026-12-28T09:00:00Z", substring = true).assertDoesNotExist()
        capture("04-suivi-entretien")
        text("Retour à la liste").performClick()
        text("Actualiser").performClick()
        detail("Proposition d’embauche")
        capture("05-suivi-proposition")
        text("Consulter le dossier 360").performClick()
        text("Clôturé")
        text("Embauche confirmée")
        text("En attente")
        listOf("CLOSED","HIRED","PENDING").forEach { ui.onNodeWithText(it).assertDoesNotExist() }
        assertEquals(3,revision)
        capture("06-suivi-decision-360")
    }

    @Test fun sharedResumeRevocationClearsPersonalFields() {
        val token="demonstration-uniquement"
        val url=BuildConfig.JOBLY_BASE_URL+"/cv/share/"+token
        val api=object:JoblyTransport {
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
                assertEquals("/cv-share/"+token,path)
                assertEquals("GET",method)
                assertEquals("",bearer)
                assertNull(body)
                requests.add(path)
                if(requests.size==2)throw JoblyFailure(404)
                return JSONObject("""{"user":{"displayName":"Camille Démo"},"profile":{"headline":"Analyste des opérations","summary":"Gestion des flux et analyse des écarts."},"experiences":[{"title":"Analyste","company":"Atelier QA"}],"education":[{"degree":"Licence","school":"Campus Démo"}],"skills":[{"name":"Gestion des stocks","level":"Avancé"}]}""")
            }
        }
        show { SharedDocument(fr,api,url){error("Unexpected exit")} }
        text("Consulter").performClick()
        text("Camille Démo")
        text("Gestion des stocks · Avancé")
        capture("07-cv-partage")
        text("Enregistrer le PDF").performClick()
        ui.onNodeWithText("La copie enregistrée reste accessible après révocation du lien. Choisissez un emplacement privé.").assertIsDisplayed()
        capture("08-cv-avertissement-export")
        ui.onNodeWithText("Annuler").performClick()
        ui.onNode(hasSetTextAction()).performScrollTo().performTextReplacement(url)
        text("Consulter").performClick()
        text("Lien invalide, expiré ou révoqué.")
        ui.onNodeWithText("Camille Démo").assertDoesNotExist()
        ui.onNodeWithText("Enregistrer le PDF").assertDoesNotExist()
        assertEquals(2,requests.size)
        capture("09-cv-partage-revoque")
    }

    @Test fun localVariantsSurviveThemeWithoutCrossContamination() {
        val session=session { key,_ ->
            assertEquals("GET /profile",key)
            """{"user":{"displayName":"Camille Démo","email":"demo@example.invalid"},"profile":{"headline":"Analyste","summary":"Suivi des livraisons."},"experiences":[{"title":"Assistante","company":"Atelier QA"}],"education":[{"degree":"Licence","school":"Campus Démo"}],"skills":[{"name":"Logistique"}]}"""
        }
        display(session,Desk.CVS)
        text("Préparer une variante").performClick()
        val field=ui.onNodeWithTag("desk-cv-headline")
        field.performScrollTo().performClick().performTextReplacement("Analyste des opérations")
        assertFieldInViewport(field)
        capture("10-cv-variante-ats")
        ui.runOnIdle{dark.value=true}
        field.performScrollTo().assertTextContains("Analyste des opérations")
        assertFieldInViewport(field)
        capture("11-cv-variante-ats-sombre")
        text("Optimisé").performClick()
        field.performScrollTo().assertTextContains("Analyste")
        field.performTextReplacement("Analyste logistique")
        text("ATS").performClick()
        field.performScrollTo().assertTextContains("Analyste des opérations")
        text("Optimisé").performClick()
        field.performScrollTo().assertTextContains("Analyste logistique").assertIsNotFocused()
        assertEquals(listOf("GET /profile"),requests.toList())
        capture("12-cv-variante-optimisee")
    }

    @Test fun activeAndExhaustedPass() {
        val code="JOBLY-MOB-"+"a".repeat(32)
        val session=session { key,_ ->
            assertEquals("GET /mobility/pass",key)
            val uses=if(requests.size==1)2 else 0
            """{"pass":{"passCode":"$code","passUsages":$uses}}"""
        }
        display(session,Desk.PASS)
        text(code)
        text("Utilisations restantes · 2")
        capture("13-pass-actif")
        text("Actualiser").performClick()
        text("Ce pass est épuisé.")
        ui.onNodeWithText(code).assertDoesNotExist()
        assertEquals(2,requests.size)
        capture("14-pass-epuise")
    }

    @Test fun incompleteKycCannotBeSentAndReviewedFileCannotBeReplaced() {
        val session=session("partner") { key,_ ->
            assertEquals("GET /partner/ba-onboarding",key)
            val state=if(requests.size==1)"DRAFT" else "SUBMITTED"
            """{"partner":{"partnerType":"BRAND_AMBASSADOR"},"kyc":{"status":"$state"},"agreement":{"documentContent":"Convention de démonstration"},"termsVersion":"BA-2026.09"}"""
        }
        display(session,Desk.PARTNER_START)
        text("Choisir le recto")
        text("Choisir le verso")
        capture("15-kyc-pieces-requises")
        val consent=ui.onNodeWithText("J’accepte les règles de confidentialité et de protection des données.")
        consent.performScrollTo().assertIsOff().performClick()
        consent.assertIsOn()
        ui.onNodeWithText("Soumettre le dossier").assertDoesNotExist()
        capture("16-kyc-consentement-partiel")
        // Separate server state after refresh. This test never uploads an identity document.
        ui.onNodeWithTag("ready"+Desk.PARTNER_START.route).performScrollToIndex(0)
        text("Actualiser").performClick()
        text("Dossier transmis")
        ui.onNodeWithText("SUBMITTED").assertDoesNotExist()
        ui.onNodeWithText("BRAND_AMBASSADOR").assertDoesNotExist()
        ui.onNodeWithText("Choisir le recto").assertDoesNotExist()
        ui.onNodeWithText("Soumettre le dossier").assertDoesNotExist()
        assertEquals(2,requests.size)
        capture("17-kyc-dossier-verrouille")
    }

    @Test fun overdueOfferCannotBeAccepted() {
        val session=session { key,_ ->
            assertEquals("GET /recruitment360/decisions?applicationId=app51",key)
            """{"workspace":{"application":{"id":"app51","recruitment360Status":"NEGOTIATION"},"recruitment":{"id":"rec51","currentState":"OPEN"},"offer":{"id":"of51","salaryProposed":350000,"salaryCurrency":"XAF","status":"SENT","responseDeadline":"2026-01-01T00:00:00Z"}}}"""
        }
        val record=JSONObject().put("id","app51")
        show { Column(Modifier.verticalScroll(rememberScrollState()).padding(horizontal=16.dp,vertical=8.dp)){RecruitmentFile(fr,session,record){error("Expired")}} }
        text("Consulter le dossier 360").performClick()
        text("350000 XAF")
        text(deskLocalDate("2026-01-01T00:00:00Z", fr))
        text("Délai de réponse dépassé.")
        capture("18-proposition-delai-depasse")
        // Send real touch events to each disabled control and verify effects independently of screenshots.
        for (label in listOf("Négocier","Accepter","Refuser")) {
            text(label).assertIsNotEnabled().performTouchInput { click() }
            ui.waitForIdle()
            text(label).assertIsNotEnabled()
            text("Délai de réponse dépassé.")
            assertEquals(listOf("GET /recruitment360/decisions?applicationId=app51"),requests.toList())
        }
        SystemClock.sleep(350)
        ui.waitForIdle()
        assertEquals(1,requests.size)
        capture("19-proposition-reponse-bloquee")
    }

    @Test fun pendingPaymentInFrench() {
        val session=session { key,_ ->
            assertEquals("GET /events/payments/ref64/manual",key)
            """{"payment":{"id":"ref64","status":"PENDING","amount":2500,"currency":"XAF","createdAt":"2026-12-19T09:00:00Z"}}"""
        }
        val data=JSONObject()
        show { Column(Modifier.verticalScroll(rememberScrollState()).padding(horizontal=16.dp,vertical=8.dp)){DirectTools(Desk.PUBLISH,data,fr,session,{},{error("Expired")})} }
        text("Retrouver un paiement").performClick()
        ui.onNode(hasSetTextAction()).performTextReplacement("ref64")
        text("Consulter").performClick()
        text("2500 · XAF")
        text("En attente")
        ui.onNodeWithText("PENDING").assertDoesNotExist()
        text(deskLocalDate("2026-12-19T09:00:00Z",fr,showTime=false))
        ui.onNode(hasSetTextAction()).assertIsNotFocused()
        capture("20-paiement-evenement")
    }

    // This is a regression check on the rendered logo and its white backing.
    // It does not certify the contrast of the entire screen.
    private fun checkWordmark() {
        val image=ui.onNodeWithContentDescription("JOBLY").assertIsDisplayed().captureToImage()
        val pixels=IntArray(image.width*image.height)
        image.readPixels(pixels)
        var paper=0
        var navy=0
        for(color in pixels){
            val luminance=android.graphics.Color.luminance(color)
            if(luminance>=0.88f)paper++
            if(luminance<=0.15f && android.graphics.Color.blue(color)>android.graphics.Color.red(color)+35)navy++
        }
        // These two bands have contrast >= (0.88 + 0.05)/(0.15 + 0.05) = 4.65.
        // Require sizable regions: one stray pixel cannot pass the check.
        assertTrue("Missing light logo backing",paper>pixels.size/5)
        assertTrue("Missing dark blue lettering",navy>pixels.size/100)
    }

    @Test fun authenticationLogoContrast() {
        val state=NativeSignupOtpState("sample-nonce-2026")
        show {
            NativeSignupOtpScreen(state,false,{error("Unexpected verification")},
                {error("Unexpected resend")},{error("Unexpected continuation")},{})
        }
        ui.onNodeWithText("Vérifiez votre adresse e-mail").assertIsDisplayed()
        ui.onNodeWithText("Vérifier").assertIsNotEnabled()
        capture("21-logo-inscription")
        checkWordmark()
        assertTrue(requests.isEmpty())
    }

    @Test fun talentHomeWithoutPortrait() {
        dark.value=true
        val sample=NativeTalentHomeData(firstName="Sam",offers=3,applications=1,completion=87,
            recommendations=listOf(NativeTalentOffer("job01","recruiter","Analyste","Atelier","Douala",93)))
        show {
            NativeTalentHomeScreen(sample,"fr",{error("Unexpected navigation")},{error("Unexpected search")},{},motion=false)
        }
        ui.onNodeWithContentDescription("Votre portrait de profil").assertDoesNotExist()
        ui.onNodeWithText("Bonjour, Sam !").assertIsDisplayed()
        ui.onNodeWithText("Parler à J’IA").assertIsDisplayed().assertIsEnabled()
        val intro=ui.onNodeWithText("Je cherche, j’analyse, je prépare et je vous accompagne vers les meilleures opportunités.")
        val bodyWidth=intro.assertIsDisplayed().fetchSemanticsNode().boundsInRoot.width
        val screenWidth=ui.onRoot().fetchSemanticsNode().boundsInRoot.width
        assertTrue("Hero text still reserves the empty portrait column",bodyWidth>screenWidth*0.60f)
        checkWordmark()
        capture("22-accueil-sans-portrait")
        assertTrue(requests.isEmpty())
    }

    @Test fun homeReloadsTheSentCountAcrossTwoLoginsWithLargeType() {
        fun connect()=session { route,_ ->
            when(route){
                "GET /profile" -> """{"user":{"displayName":"QA"},"profile":{"headline":"Analyste"},"skills":[],"experiences":[],"education":[]}"""
                "GET /jobs?page=1&limit=20" -> """{"jobs":[],"totalAvailable":8}"""
                "GET /applications" -> """{"applications":[{"status":"SUBMITTED"},{"status":"USER_REVIEW"}],"counters":{"envoyees":1}}"""
                else -> error("Unexpected API path")
            }
        }
        val first=connect()
        val active=mutableStateOf<JoblySession?>(first)
        show {
            val density=androidx.compose.ui.platform.LocalDensity.current
            CompositionLocalProvider(androidx.compose.ui.platform.LocalDensity provides
                androidx.compose.ui.unit.Density(density.density,1.4f)){
                active.value?.let { account ->
                    key(account){DirectTalent(account,fr,Desk.allowed("talent"),{},{},{},{error("Unexpected expiry")})}
                }
            }
        }
        text("Candidatures envoyées")
        text("1")
        text("22%")
        assertEquals(1,requests.count{it=="GET /applications"})
        capture("23-accueil-grande-police")
        ui.runOnIdle { active.value=null }
        ui.waitForIdle()
        ui.onNodeWithText("Candidatures envoyées").assertDoesNotExist()
        first.close()
        val second=connect()
        assertNotSame(first,second)
        ui.runOnIdle { dark.value=true;active.value=second }
        text("Candidatures envoyées")
        text("22%")
        text("1")
        assertEquals(2,requests.count{it=="GET /applications"})
        capture("24-accueil-reconnexion-sombre")
        ui.runOnIdle { active.value=null }
        ui.waitForIdle()
        second.close()
    }
}
