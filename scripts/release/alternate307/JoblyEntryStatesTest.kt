package com.jobly.android

import androidx.activity.ComponentActivity
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import kotlinx.coroutines.delay
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class JoblyEntryStatesTest {
    @get:Rule val ui = createAndroidComposeRule<ComponentActivity>()
    private val fr = DeskLanguage(false)
    private fun frame(id:String) { ui.waitForIdle(); saveFrame016(id) }
    private fun click(label:String) { ui.onNodeWithText(label).performScrollTo().performClick() }
    private fun fill(tag:String,value:String) { ui.onNodeWithTag(tag).performScrollTo().performTextReplacement(value) }
    private fun tap(tag:String) { ui.onNodeWithTag(tag).performScrollTo().assertIsEnabled().performClick() }
    private fun see(label:String) { ui.waitUntil(12000){ ui.onAllNodesWithText(label).fetchSemanticsNodes().isNotEmpty() } }
    private fun tag(value:String) { ui.waitUntil(12000){ui.onAllNodesWithTag(value).fetchSemanticsNodes().isNotEmpty()} }

    @Test fun j025ActivationSteps() {
        val actions = mutableListOf<ActivationAction>()
        var cleared = false
        val gateway = object : NativeActivationGateway {
            override fun clear() { cleared = true }
            override suspend fun request(action: ActivationAction, body: JSONObject): NativeRecoveryReply {
                actions.add(action)
                delay(150)
                return when(action) {
                    ActivationAction.VERIFY_TEMP -> {
                        assertEquals("123456", body.getString("code"))
                        NativeRecoveryReply(200, JSONObject().put("verified", true).put("identifier", "JB-TEST"))
                    }
                    ActivationAction.SETUP -> {
                        assertEquals(setOf("identifier", "password", "confirmation"), body.keys().asSequence().toSet())
                        assertEquals("testpass123",body.getString("password"))
                        assertEquals("testpass123",body.getString("confirmation"))
                        NativeRecoveryReply(200, JSONObject().put("configured", true).put("emailVerificationRequired", true).put("identifier", "JB-TEST"))
                    }
                    ActivationAction.REQUEST_EMAIL -> NativeRecoveryReply(200, JSONObject().put("message", "accepted"))
                    ActivationAction.VERIFY_EMAIL -> {
                        assertEquals("12345678", body.getString("code"))
                        NativeRecoveryReply(200, JSONObject().put("activated", true))
                    }
                }
            }
        }
        ui.setContent { AlphaDesignTheme("dark",motion=false) { NativeActivationScreen(gateway, false, {}, {}) } }
        ui.onNode(hasText("Identifiant") and hasSetTextAction()).performScrollTo().performTextInput("JB-TEST")
        ui.onNodeWithText("Code temporaire (6 chiffres)").performScrollTo().performTextInput("123456")
        ui.onNodeWithText("Continuer").performScrollTo().performClick()
        ui.waitUntil(15_000) { ui.onAllNodes(hasTestTag("activation-stage-setup")).fetchSemanticsNodes().size == 1 }
        frame("J-025-setup-dark")
        ui.onNodeWithTag("activation-new-password").performScrollTo().performClick().performTextReplacement("testpass123")
        ui.onNodeWithTag("activation-confirm-password").performScrollTo().performClick().performTextReplacement("testpass123")
        ui.onNodeWithText("Configurer mon compte").performScrollTo().performClick()
        ui.waitUntil(15_000) { ui.onAllNodes(hasText("Confirmez votre e-mail", substring = false)).fetchSemanticsNodes().size == 1 }
        ui.onNodeWithText("Confirmez votre e-mail").assertExists()
        ui.onNodeWithText("Compte activé").assertDoesNotExist(); frame("J-025-configured")
        ui.onNodeWithText("Recevoir le code").performScrollTo().performClick()
        ui.waitUntil(15_000) { ui.onAllNodes(hasTestTag("activation-code-contact")).fetchSemanticsNodes().size == 1 }
        ui.onNodeWithText("Code reçu par e-mail (6 à 10 chiffres)").assertExists()
        ui.onNodeWithTag("activation-code-contact").performScrollTo().performClick().performTextReplacement("12345678")
        frame("J-025-mail")
        ui.onNodeWithText("Confirmer", substring = false).assertIsEnabled()
        ui.onNodeWithTag("activation-submit-contact").performScrollTo().assertIsEnabled()
            .performSemanticsAction(SemanticsActions.OnClick)
        ui.waitUntil(5_000) { ui.runOnIdle { actions.lastOrNull() == ActivationAction.VERIFY_EMAIL } }
        ui.waitUntil(15_000) { ui.onAllNodes(hasTestTag("activation-stage-done")).fetchSemanticsNodes().size == 1 }
        ui.onNodeWithText("Compte activé", substring = false).assertExists()
        ui.runOnIdle { assertEquals(ActivationAction.values().toList(), actions); assertTrue(cleared) }
        frame("J-025-done")
    }

    @Test fun j074SignupAndReadback() {
        var writes=0
        var reads=0
        val io=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                if(path=="/auth/username/check?username=JB-TEST") return JSONObject().put("available",true)
                if(path=="/auth/android-signup")return if(body?.field("action")=="start")JSONObject().put("requested",true)
                    else JSONObject().put("access_token","fixture")
                check(bearer=="fixture")
                if(path=="/auth/complete-signup"){
                    writes++;check(body?.optBoolean("privacyAccepted")==true)
                    return JSONObject("""{"ok":true,"userId":"new","username":"JB-TEST"}""")
                }
                check(path=="/auth/identity-status"); if(++reads==1) throw JoblyFailure(503)
                return JSONObject("""{"userId":"new","hasUsername":true,"needsSetup":false}""")
            }
        }
        ui.setContent{AlphaDesignTheme("dark",motion=false){JoinJobly(fr,io){}}}
        fill("native-signup-email","demo@example.org")
        ui.onNodeWithText("Recevoir mon code").assertIsNotEnabled()
        frame("J-074-consent-required")
        tap("native-signup-consent")
        tap("terms-accept")
        click("Recevoir mon code")
        tag("native-signup-proof")
        val edits=ui.onAllNodes(hasSetTextAction())
        edits[0].performScrollTo().performTextReplacement("123456")
        edits[1].performScrollTo().performTextReplacement("Example-307")
        edits[2].performScrollTo().performTextReplacement("Wrong-307")
        ui.onNodeWithText("Vérifier mon adresse").performScrollTo().assertIsNotEnabled()
        frame("J-026-mismatch")
        edits[2].performScrollTo().performTextReplacement("Example-307")
        click("Vérifier mon adresse")
        tag("native-signup-firstName")
        for((k,v) in mapOf("firstName" to "Test","lastName" to "Exemple","phone" to "000","country" to "CM","username" to "JB-TEST"))fill("native-signup-"+k,v)
        click("Finaliser mon profil")
        tag("native-signup-readback")
        frame("J-081-pending")
        tap("native-signup-readback")
        see("Compte créé")
        frame("J-081-verified")
        assertEquals(1,writes); assertEquals(2,reads)
    }

    @Test fun j027RecoveryRetry() {
        var calls=0
        val gateway=object:NativeRecoveryGateway {
            override fun clear(){}
            override suspend fun request(payload:JSONObject):NativeRecoveryReply {
                if(++calls==1)throw java.io.IOException()
                return NativeRecoveryReply(200,JSONObject().put("message","ok").put("verified",true).put("changed",true).put("revocationConfirmed",false))
            }
        }
        ui.setContent{AlphaDesignTheme("dark",motion=false){NativeRecoveryScreen(gateway,false,{},{},presentation=NativeIdentityPresentation(language="fr"))}}
        fill("recovery-email","demo@example.org")
        tap("recovery-submit-request")
        see("Connexion indisponible. Réessayez.")
        frame("J-027-offline")
        tap("recovery-submit-request")
        tag("recovery-code")
        frame("J-027-retry")
        fill("recovery-code","123456")
        tap("recovery-submit-verify")
        tag("recovery-password")
        fill("recovery-password","Example-307")
        fill("recovery-confirmation","Wrong-307")
        tap("recovery-submit-reset")
        assertEquals(3,calls)
        frame("J-028-mismatch")
        fill("recovery-confirmation","Example-307")
        tap("recovery-submit-reset")
        tag("recovery-stage-done")
        assertEquals(4,calls)
        frame("J-028-revocation-warning")
    }

    private class ReadOnly(val role:String):JoblyTransport {
        var attempts=0
        val requests=java.util.concurrent.CopyOnWriteArrayList<String>()
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
            if(path=="/auth/username/login" && ++attempts==1)throw JoblyFailure(401)
            if(path=="/auth/username/login")return JSONObject().put("access_token","test")
            check(method=="GET" && bearer=="test")
            requests.add(path)
            if(path=="/partner/native-referral?view=/partner/payment&page=1")return JSONObject("""{"route":"/partner/payment","history":[],"totals":{"payable":0,"pending":0,"paid":0},"page":1,"hasNext":false,"hasPrevious":false}""")
            val response=JSONObject().put("user",JSONObject().put("authUserId","u1").put("role",role).put("firstName","QA"))
            for(name in listOf("jobs","events","communities","items","programs","topMatches","goals","recruitments","applications","reports","promoCodes","submissions","configs","opportunities","talents","tickets","devices","notifications","accounts","workspaces","layers","expenses","messages","roadmap","experiences","commissions","skills","education","gap"))
                response.put(name,org.json.JSONArray())
            return response.put("publicDiscoverable",false).put("profile",JSONObject()).put("readiness",70)
        }
    }
    @Test fun j084RetryToDashboard(){
        val io=ReadOnly("talent")
        val session=JoblySession(io)
        ui.setContent{ AlphaDesignTheme("dark",motion=false){JoblyDesk(session){}} }
        if(ui.onAllNodesWithText("English").fetchSemanticsNodes().isNotEmpty()) click("English")
        tap("native/join")
        tag("native-signup-email")
        ui.runOnIdle{ui.activity.onBackPressedDispatcher.onBackPressed()}
        tag("desk-user")
        fill("desk-user","fixture")
        fill("desk-password","Example-307")
        tap("terms-accept")
        click("Sign in")
        see("Session expired or invalid credentials.")
        ui.onNodeWithText("Sign in").assertIsNotEnabled()
        frame("J-084-denied")
        fill("desk-password","Example-307")
        tap("terms-accept")
        click("Sign in")
        tag("native-talent-direct")
        ui.waitUntil(12000){listOf("/profile","/jobs?page=1&limit=20","/applications").all{it in io.requests}}
        assertEquals(2,io.attempts)
        frame("J-057-resumed")
    }

    @Test fun j093PassRetry(){
        val result=mutableStateOf<PublicPassResult>(PublicPassResult.Valid(2))
        var home=false
        ui.setContent{AlphaDesignTheme("dark",motion=false){
            PublicPassDetails("/pass/JOBLY-MOB-"+"a".repeat(32),result.value,DeskLanguage(true),{
                result.value=if(result.value is PublicPassResult.Valid)PublicPassResult.Unavailable else PublicPassResult.Invalid
            },{home=true})
        }}
        see("Active pass")
        frame("J-093-active")
        click("Check again")
        see("Verification unavailable")
        ui.onNodeWithText("Active pass").assertDoesNotExist()
        frame("J-093-unavailable")
        click("Check again")
        see("Invalid pass")
        frame("J-093-invalid")
        click("Back to JOBLY")
        ui.runOnIdle{assertTrue(home)}
    }
}
