package com.jobly.android

import android.graphics.Bitmap
import android.os.ParcelFileDescriptor
import androidx.compose.runtime.*
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.unit.Density
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import java.io.ByteArrayOutputStream

/** Synthetic data only. Production screens keep SecureOn; screenshots use the shared
 * content in the isolated Compose test activity, never an authenticated window. */
@RunWith(AndroidJUnit4::class)
class NativeCareerWaveQualificationTest {
    @get:Rule val compose=createComposeRule()
    private val dark=mutableStateOf(false)
    private var action=""
    private var offer=""
    private var mutation=""

    @Composable private fun FixtureTheme(content:@Composable ()->Unit){
        val density=LocalDensity.current
        CompositionLocalProvider(LocalDensity provides Density(density.density,if(dark.value)1.5f else 1f)){
            AlphaDesignTheme(if(dark.value)"dark" else "light",motion=false,content=content)
        }
    }

    @OptIn(ExperimentalTestApi::class)
    private fun capture(tag:String,name:String){
        compose.waitForIdle()
        val bitmap=compose.onNodeWithTag(tag).captureToImage().asAndroidBitmap()
        assertTrue(bitmap.width>100&&bitmap.height>100)
        val bytes=ByteArrayOutputStream().also{assertTrue(bitmap.compress(Bitmap.CompressFormat.PNG,100,it))}.toByteArray()
        assertTrue(bytes.size>1000)
        require(name.matches(Regex("[a-z-]+")))
        val automation=InstrumentationRegistry.getInstrumentation().uiAutomation
        val dir="/data/local/tmp/jobly-career-visual"
        val path="$dir/$name.png"
        fun shell(command:String)=ParcelFileDescriptor.AutoCloseInputStream(
            automation.executeShellCommand(command)
        ).use{it.readBytes().decodeToString().trim()}
        shell("mkdir -p $dir")
        // UiAutomation command arguments are not a portable shell redirection context.
        // dd consumes stdin directly; no 'cat > path', quoting or public app storage.
        val fds=automation.executeShellCommandRw("dd of=$path")
        ParcelFileDescriptor.AutoCloseInputStream(fds[0]).use{output->
            ParcelFileDescriptor.AutoCloseOutputStream(fds[1]).use{input->input.write(bytes)}
            output.readBytes()
        }
        val expected=java.security.MessageDigest.getInstance("SHA-256").digest(bytes)
            .joinToString(""){"%02x".format(it.toInt() and 0xff)}
        val actual=shell("sha256sum $path").substringBefore(" ")
        assertEquals("Fixture PNG transfer integrity: $name",expected,actual)
    }
    private fun twoViews(tag:String,name:String,title:String){
        compose.onNodeWithText(title).assertIsDisplayed()
        capture(tag,name+"-fr-light")
        compose.runOnIdle{dark.value=true}
        compose.onNodeWithText(title).assertIsDisplayed()
        compose.onNodeWithText(if(name=="journey")"Your recorded progress" else "Recorded JOBLY assessment").assertIsDisplayed()
        capture(tag,name+"-en-dark-large")
        compose.runOnIdle{dark.value=false}
    }
    private fun show(data:NativeCareerProjection){
        compose.setContent{FixtureTheme{
            NativeCareerProjectionContent(data,if(dark.value)"en" else "fr",{action=it},{offer=it}){_,content->content()}
        }}
    }
    private fun scroll(text:String)=compose.onNodeWithTag("native-career-projection").performScrollToNode(hasText(text))
    @Test fun gpsRoadmapAndNativeNavigation(){
        show(NativeCareerProjection("gps",72.0,2,3,2,"Finaliser le CV",listOf(NativeCareerRow("Compléter le profil","Ajouter les compétences",null,true,1),NativeCareerRow("Préparer le CV","Adapter au poste",null,false,2)),false))
        twoViews("native-career-projection","gps","Career GPS")
        compose.onNodeWithText("Actualiser").performClick()
        compose.runOnIdle{assertEquals("refresh",action)}
        scroll("Étape 2 · Préparer le CV")
        compose.onNodeWithText("Étape 2 · Préparer le CV").assertIsDisplayed()
        scroll("À réaliser")
        compose.onNodeWithText("À réaliser").assertIsDisplayed()
    }
    @Test fun gapPriorityOrderAndAction(){
        show(NativeCareerProjection("gap",42.0,null,null,2,null,listOf(NativeCareerRow("Renforcer les compétences",null,null,null),NativeCareerRow("Actualiser le profil",null,null,null)),false))
        twoViews("native-career-projection","gap","Career Gap")
        compose.onNodeWithText("Journey 360°").performClick()
        compose.runOnIdle{assertEquals("careerJourney",action)}
        scroll("Actualiser le profil")
        compose.onNodeWithText("Priorité 2").assertIsDisplayed()
        compose.onNodeWithText("Actualiser le profil").assertIsDisplayed()
    }
    @Test fun readinessDisplaysActualSupportingEvidence(){
        show(NativeCareerProjection("readiness",68.5,null,null,null,null,listOf(NativeCareerRow("Compétences",null,68.5,null,evidence=listOf("Trois compétences renseignées"))),false))
        twoViews("native-career-projection","readiness","Career Readiness")
        scroll("Voir les éléments pris en compte")
        compose.onNodeWithText("Voir les éléments pris en compte").performClick()
        scroll("Trois compétences renseignées")
        compose.onNodeWithText("Trois compétences renseignées").assertIsDisplayed()
        capture("native-career-projection","readiness-evidence")
    }
    @Test fun readinessEvidenceSurvivesLazyScrollAndCanBeClosed(){
        val evidence = "Pièce justificative fictive"
        val rows = listOf(NativeCareerRow("Compétences", null, 68.5, null, evidence=listOf(evidence))) +
            (1..22).map { NativeCareerRow("Dimension $it", null, null, null) }
        show(NativeCareerProjection("readiness",68.5,null,null,null,null,rows,false))
        val open = "Voir les éléments pris en compte"
        val close = "Masquer les éléments"
        scroll(open)
        compose.onNodeWithText(open).performClick()
        scroll(evidence)
        compose.onNodeWithText(evidence).assertIsDisplayed()
        scroll("Dimension 22")
        compose.onNodeWithText("Dimension 22").assertIsDisplayed()
        scroll("Compétences")
        scroll(evidence)
        compose.onNodeWithText(evidence).assertIsDisplayed()
        scroll(close)
        compose.onNodeWithText(close).performClick()
        scroll(open)
        compose.onNodeWithText(evidence).assertDoesNotExist()
    }
    @Test fun radarExactOfferAndExpiry(){
        val active=NativeRadarOffer("fixture-active","recruiter","Ingénieur projet","Entreprise fictive","Douala","CDI","Hybride",82.0,null)
        val expired=NativeRadarOffer("fixture-expired","discovery","Offre clôturée",null,null,null,null,null,1L)
        show(NativeCareerProjection("radar",null,null,null,null,null,emptyList(),false,listOf(active,expired),listOf("Gestion de projet"),"Douala",2))
        twoViews("native-career-projection","radar","Opportunity Radar")
        compose.onNodeWithTag("native-career-projection").performScrollToNode(hasTestTag("native-radar-offer-recruiter-fixture-active"))
        compose.onNodeWithTag("native-radar-offer-recruiter-fixture-active").performClick()
        compose.runOnIdle{assertEquals("/jobs/fixture-active?source=recruiter",offer)}
        compose.onNodeWithTag("native-career-projection").performScrollToNode(hasTestTag("native-radar-offer-discovery-fixture-expired"))
        compose.onNodeWithTag("native-radar-offer-discovery-fixture-expired").assertIsNotEnabled()
    }
    @Test fun journeyReadEvidenceScenarioAndExplicitGoal(){
        val data=NativeCareerJourneyData(72,2,1,1,true,"Préparer la prochaine mission",missionRows=listOf(NativeJourneyMission("fixture-mission","Mission terrain","Évaluer les besoins","ACCEPTED",20)),goalRows=listOf(NativeJourneyGoal("fixture-goal","Objectif commercial","Développer les compétences")),evidenceRows=listOf(NativeJourneyEvidence("fixture-proof","Résultat terrain","Déclaration fictive",false,"Dossiers",3.0,"unités")),scenarioRows=listOf(NativeJourneyScenario("fixture-scenario","Autre trajectoire","Responsable projet")),missingData=listOf("Formation"))
        compose.setContent{FixtureTheme{NativeCareerJourneyContent(data,if(dark.value)"en" else "fr",{action=it},{mutation=it}){_,content->content()}}}
        twoViews("native-career-journey","journey","Career Journey 360°")
        val list=compose.onNodeWithTag("native-career-journey")
        list.performScrollToNode(hasText("Résultat terrain"))
        compose.onNodeWithText("Non vérifiée").assertIsDisplayed()
        capture("native-career-journey","journey-evidence")
        list.performScrollToNode(hasText("Autre trajectoire"))
        compose.onNodeWithText("Responsable projet").assertIsDisplayed()
        list.performScrollToNode(hasTestTag("native-journey-new-goal"))
        compose.onNodeWithTag("native-journey-new-goal").performClick()
        compose.onNodeWithTag("native-journey-title").performTextInput("Objectif fictif")
        compose.onNodeWithText("Continuer").performClick()
        compose.runOnIdle{assertEquals("",mutation)}
        // Cancelling the final review returns to the same local draft, without sending.
        compose.onNodeWithTag("native-journey-confirm-cancel").performClick()
        compose.onNodeWithTag("native-journey-title").assertTextContains("Objectif fictif")
        compose.runOnIdle{assertEquals("",mutation)}
        compose.onNodeWithText("Continuer").performClick()
        compose.onNodeWithTag("native-journey-confirm").performClick()
        compose.runOnIdle{
            assertTrue(NativeCareerJourneyContract.permits(data,mutation))
            assertEquals("CREATE_GOAL",JSONObject(mutation).getString("action"))
            assertEquals("Objectif fictif",JSONObject(mutation).getString("title"))
        }
    }
    @Test fun journeyRecoveryNeverDismissesPendingOrRetriesWithoutPermission(){
        val recovery=NativeCareerJourneyContract.empty("recovery")
        for(state in listOf(null,"pending")) {
            val data=recovery.copy(recoveryState=state,canRetryEvidence=true)
            assertTrue(NativeCareerJourneyContract.permitsAction(data,"refresh"))
            assertTrue(!NativeCareerJourneyContract.permitsAction(data,"journeyRecoveryDismiss"))
            assertTrue(!NativeCareerJourneyContract.permitsAction(data,"journeyRecoveryRetry"))
        }
        for(state in listOf("rejected","uncertain")) {
            val data=recovery.copy(recoveryState=state)
            assertTrue(NativeCareerJourneyContract.permitsAction(data,"journeyRecoveryDismiss"))
            assertTrue(!NativeCareerJourneyContract.permitsAction(data,"journeyRecoveryRetry"))
            assertTrue(NativeCareerJourneyContract.permitsAction(data.copy(canRetryEvidence=true),"journeyRecoveryRetry"))
        }
    }

}
