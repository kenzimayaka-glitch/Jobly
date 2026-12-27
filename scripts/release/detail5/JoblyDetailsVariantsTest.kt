package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.net.UnknownHostException

/** No device credentials or network. Only synthetic replies can reach these components. */
class JoblyDetailsVariantsTest {
    @get:Rule val ui=createComposeRule()
    private val expired:()->Unit={error("Unexpected expiry")}
    private val blocked:(Desk)->Unit={error("Unexpected navigation")}
    private fun session(role:String="admin",answer:(String,String,JSONObject?)->JSONObject):JoblySession {
        val transport=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
                if(path=="/auth/username/login")return JSONObject().put("access_token","sample")
                assertEquals("sample",bearer)
                if(path=="/me")return JSONObject().put("user",JSONObject().put("role",role).put("authUserId","sample-user"))
                return answer(path,method,body)
            }
        }
        return runBlocking { JoblySession(transport).also{it.login("sample","local")} }
    }

    private fun visible(label:String):SemanticsNodeInteraction{
        ui.waitUntil(12000){ui.onAllNodesWithText(label).fetchSemanticsNodes().isNotEmpty()}
        val node=ui.onNodeWithText(label)
        node.performScrollTo()
        ui.waitUntil(10000){node.isDisplayed()}
        return node.assertIsDisplayed()
    }
    private fun detail(id:String,en:Boolean,theme:String){
        val t=DeskLanguage(en)
        val role=when(id){"003","018"->"admin";"072","080"->"talent";else->"recruiter"}
        val s=session(role){path,method,body->
            if(method!="GET")check(path=="/jobs/job1" && body?.field("action")=="prepare")
            when(path){
                "/admin/accounts/ac3"->JSONObject("""{"context":{"principal":"ADMIN_MASTER","selectedAccountId":"ac3","writeAsPartner":false},"account":{"id":"ac3","organizationName":"Sample 307","accountType":"PARTNER","status":"ACTIVE"}}""")
                "/admin/workspaces"->JSONObject("""{"workspaces":[{"code":"QA307","label":"Sample workspace","enabled":true}]}""")
                Desk.OFFERS.api->JSONObject("""{"jobs":[{"id":"job1","title":"Analyst","location":"Douala","description":"Quality review","status":"published","applicationReady":true,"applicationProfile":{"channel":"JOBLY","adapterKey":"JOBLY_ATS_CV_ONLY"}}]}""")
                Desk.INBOX.api->JSONObject("""{"applications":[]}""")
                "/recruiter/talents/profile?userId=p3"->JSONObject("""{"skills":[],"experiences":[],"profile":{"userId":"p3","publicDiscoverable":true,"headline":"Public analyst"}}""")
                "/jobs/job1?source=recruiter"->JSONObject("""{"source":"recruiter","job":{"id":"job1","companyName":"Sample 307","description":"Quality review"}}""")
                "/jobs/job1"->JSONObject("""{"state":"STALE"}""")
                else->error("Unexpected fixture")
            }
        }
        var selection:JSONObject?=null
        val row=JSONObject("""{"id":"job1","source":"recruiter"}""")
        ui.setContent{
            val d=androidx.compose.ui.platform.LocalDensity.current
            CompositionLocalProvider(androidx.compose.ui.platform.LocalDensity provides androidx.compose.ui.unit.Density(d.density,2f)){
                AlphaDesignTheme(theme,motion=false){
                    Surface(Modifier.fillMaxSize()){
                        if(id=="018" || id=="100")DeskContent(s,t,if(id=="018")Desk.SPACES else Desk.OFFERS,blocked,expired)
                        else Column(Modifier.safeDrawingPadding().verticalScroll(rememberScrollState())){
                            when(id){
                                "003"->ManagedAccount(t,s,remember{JSONObject().put("id","ac3")},expired)
                                "072"->DetailOffer(s,t,row,expired)
                                "080"->OfferLink(t){selection=it}
                                "110"->ProfileDetails(s,t,remember{JSONObject().put("userId","p3")},expired)
                            }
                        }
                    }
                }
            }
        }
        when(id){
            "018"->visible("Sample workspace").performClick()
            "100"->visible("Analyst").performClick()
            "080"->{
                ui.onNode(hasSetTextAction()).performScrollTo().performTextReplacement(BuildConfig.JOBLY_BASE_URL.trimEnd('/')+"/jobs/job1?source=recruiter")
                visible(t("Ouvrir l’offre","View job")).performClick()
                ui.runOnIdle{assertEquals("job1",selection?.field("id"))}
            }
        }
        visible(when(id){
            "018"->t("Désactiver","Disable")
            "100"->t("Candidature en un clic · CV PDF seul","One-click application · PDF CV only")
            "072"->t("Actualiser le dossier","Refresh application")
            "080"->t("Ouvrir l’offre","View job")
            "110"->"Public analyst"
            else->"Sample 307"
        })
        if(id=="018")visible(t("Mise à jour · Date indisponible","Last update · Date unavailable"))
        saveFrame016("J-$id-detail-"+(if(en)"en" else "fr")+"-$theme-200")
    }
    @Test fun j003FrLight()=detail("003",false,"light")
    @Test fun j003FrDark()=detail("003",false,"dark")
    @Test fun j003EnLight()=detail("003",true,"light")
    @Test fun j003EnDark()=detail("003",true,"dark")
    @Test fun j018FrLight()=detail("018",false,"light")
    @Test fun j018FrDark()=detail("018",false,"dark")
    @Test fun j018EnLight()=detail("018",true,"light")
    @Test fun j018EnDark()=detail("018",true,"dark")
    @Test fun j072FrLight()=detail("072",false,"light")
    @Test fun j072FrDark()=detail("072",false,"dark")
    @Test fun j072EnLight()=detail("072",true,"light")
    @Test fun j072EnDark()=detail("072",true,"dark")
    @Test fun j080FrLight()=detail("080",false,"light")
    @Test fun j080FrDark()=detail("080",false,"dark")
    @Test fun j080EnLight()=detail("080",true,"light")
    @Test fun j080EnDark()=detail("080",true,"dark")
    @Test fun j100FrLight()=detail("100",false,"light")
    @Test fun j100FrDark()=detail("100",false,"dark")
    @Test fun j100EnLight()=detail("100",true,"light")
    @Test fun j100EnDark()=detail("100",true,"dark")
    @Test fun j110FrLight()=detail("110",false,"light")
    @Test fun j110FrDark()=detail("110",false,"dark")
    @Test fun j110EnLight()=detail("110",true,"light")
    @Test fun j110EnDark()=detail("110",true,"dark")
}
