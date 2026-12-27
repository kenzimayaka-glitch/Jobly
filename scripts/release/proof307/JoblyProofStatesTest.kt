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

class JoblyProofStatesTest {
    @get:Rule val ui = createAndroidComposeRule<ComponentActivity>()
    private val fr = DeskLanguage(false)
    private fun frame(id:String) { ui.waitForIdle(); saveFrame016(id) }
    private fun click(label:String) { ui.onNodeWithText(label).performScrollTo().performClick() }
    private fun fill(tag:String,value:String) { ui.onNodeWithTag(tag).performScrollTo().performTextReplacement(value) }
    private fun tap(tag:String) { ui.onNodeWithTag(tag).performScrollTo().assertIsEnabled().performClick() }
    private fun see(label:String) { ui.waitUntil(12000){ ui.onAllNodesWithText(label).fetchSemanticsNodes().isNotEmpty() } }
    private fun tag(value:String) { ui.waitUntil(12000){ui.onAllNodesWithTag(value).fetchSemanticsNodes().isNotEmpty()} }

    private val gates=List(4){kotlinx.coroutines.CompletableDeferred<Unit>()}
    private fun busy(id:String,i:Int,tag:String="native-signup-close"){
        ui.waitUntil(12000){ui.onAllNodes(hasTestTag(tag) and isNotEnabled()).fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithTag(tag).performScrollTo()
        frame("J-$id-busy")
        gates[i].complete(Unit)
    }
    @Test fun activationCut(){
        var calls=0
        val gateway=object:NativeActivationGateway{
            override fun clear(){}
            override suspend fun request(action:ActivationAction,body:JSONObject):NativeRecoveryReply{
                if(++calls==1){gates[0].await();throw java.io.IOException()}
                return NativeRecoveryReply(200,JSONObject().put("verified",true).put("identifier","JB-TEST"))
            }
        }
        ui.setContent{AlphaDesignTheme("dark",motion=false){NativeActivationScreen(gateway,false,{},{})}}
        tap("activation-submit-code")
        assertEquals(0,calls)
        frame("J-025-empty")
        ui.onNode(hasText("Identifiant") and hasSetTextAction()).performScrollTo().performTextInput("JB-TEST")
        ui.onNodeWithText("Code temporaire (6 chiffres)").performScrollTo().performTextInput("123456")
        tap("activation-submit-code")
        busy("025",0,"activation-submit-code")
        see("Service indisponible. Réessayez ou contactez l’assistance.")
        frame("J-025-offline")
        tap("activation-submit-code")
        tag("activation-stage-setup")
        assertEquals(2,calls)
    }

    @Test fun publicPass(){
        val state=mutableStateOf<PublicPassResult>(PublicPassResult.Loading)
        ui.setContent{AlphaDesignTheme("dark",motion=false){
            PublicPassDetails("/pass/JOBLY-MOB-"+"a".repeat(32),state.value,DeskLanguage(true),{
                state.value=PublicPassResult.Valid(1)
            },{})
        }}
        see("Checking pass…")
        ui.onNodeWithText("Check again").assertDoesNotExist()
        frame("J-093-busy")
        ui.runOnIdle{state.value=PublicPassResult.Unavailable}
        click("Check again")
        see("Active pass")
        frame("J-093-recovered")
    }

    @Test fun j074SignupAndReadback() {
        var writes=0
        var signup=0
        var reads=0
        val io=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                if(path=="/auth/username/check?username=JB-TEST") return JSONObject().put("available",true)
                if(path=="/auth/android-signup"){
                    when(++signup){
                        1->{gates[0].await();throw java.io.IOException()}
                        3->{gates[1].await();throw java.io.IOException()}
                    }
                }
                if(path=="/auth/android-signup")return if(body?.field("action")=="start")JSONObject().put("requested",true)
                    else JSONObject().put("access_token","fixture")
                check(bearer=="fixture")
                if(path=="/auth/complete-signup"){
                    writes++;check(body?.optBoolean("privacyAccepted")==true)
                    return JSONObject("""{"ok":true,"userId":"new","username":"JB-TEST"}""")
                }
                check(path=="/auth/identity-status"); if(++reads==1){gates[2].await();throw java.io.IOException()}
                return JSONObject("""{"userId":"new","hasUsername":true,"needsSetup":false}""")
            }
        }
        ui.setContent{AlphaDesignTheme("light",motion=false){JoinJobly(fr,io){}}}
        fill("native-signup-email","demo@example.org")
        ui.onNodeWithText("Recevoir mon code").assertIsNotEnabled()

        tap("native-signup-consent")
        tap("terms-accept")
        click("Recevoir mon code")
        busy("074",0)
        see("Enregistrement non confirmé.")
        frame("J-074-offline")
        click("Recevoir mon code")
        tag("native-signup-proof")
        ui.onNodeWithText("Vérifier mon adresse").assertIsNotEnabled()
        frame("J-026-empty")
        val edits=ui.onAllNodes(hasSetTextAction())
        edits[0].performScrollTo().performTextReplacement("123456")
        edits[1].performScrollTo().performTextReplacement("Example-307")
        edits[2].performScrollTo().performTextReplacement("Wrong-307")
        ui.onNodeWithText("Vérifier mon adresse").performScrollTo().assertIsNotEnabled()

        edits[2].performScrollTo().performTextReplacement("Example-307")
        click("Vérifier mon adresse")
        busy("026",1)
        see("Enregistrement non confirmé.")
        ui.onNodeWithText("Vérifier mon adresse").assertIsNotEnabled()
        frame("J-026-offline")
        listOf("123456","Example-307","Example-307").forEachIndexed{i,v->edits[i].performScrollTo().performTextReplacement(v)}
        click("Vérifier mon adresse")
        tag("native-signup-firstName")
        ui.onNodeWithText("Finaliser mon profil").performScrollTo().assertIsNotEnabled()
        frame("J-081-empty")
        for((k,v) in mapOf("firstName" to "Test","lastName" to "Exemple","phone" to "000","country" to "CM","username" to "JB-TEST"))fill("native-signup-"+k,v)
        click("Finaliser mon profil")
        busy("081",2)
        tag("native-signup-readback")
        see("Vérification indisponible. Réessayez sans renvoyer votre profil.")
        ui.onNodeWithText("Enregistrement non confirmé.").assertDoesNotExist()
        frame("J-081-check-only")
        tap("native-signup-readback")
        see("Compte créé")

        assertEquals(1,writes); assertEquals(2,reads)
    }

    @Test fun j027RecoveryRetry() {
        var calls=0
        val gateway=object:NativeRecoveryGateway {
            override fun clear(){}
            override suspend fun request(payload:JSONObject):NativeRecoveryReply {
                when(++calls){
                    1->gates[0].await()
                    3->{gates[1].await();throw java.io.IOException()}
                }
                return NativeRecoveryReply(200,JSONObject().put("message","ok").put("verified",true).put("changed",true).put("revocationConfirmed",false))
            }
        }
        ui.setContent{AlphaDesignTheme("light",motion=false){NativeRecoveryScreen(gateway,false,{},{},presentation=NativeIdentityPresentation(language="fr"))}}
        tap("recovery-submit-request")
        assertEquals(0,calls)
        frame("J-027-empty")
        fill("recovery-email","demo@example.org")
        tap("recovery-submit-request")
        busy("027",0,"recovery-submit-request")
        tag("recovery-code")

        fill("recovery-code","123456")
        tap("recovery-submit-verify")
        tag("recovery-password")
        tap("recovery-submit-reset")
        assertEquals(2,calls)
        frame("J-028-empty")
        fill("recovery-password","Example-307")
        fill("recovery-confirmation","Wrong-307")
        tap("recovery-submit-reset")
        assertEquals(2,calls)

        fill("recovery-confirmation","Example-307")
        tap("recovery-submit-reset")
        busy("028",1,"recovery-submit-reset")
        see("Connexion indisponible. Réessayez.")
        frame("J-028-offline")
        tap("recovery-submit-reset")
        tag("recovery-stage-done")
        assertEquals(4,calls)
    }
}
