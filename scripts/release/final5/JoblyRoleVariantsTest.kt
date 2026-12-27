package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.unit.Density
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

/** Four role-specific journeys. Only the local fixture handles login and reads. */
class JoblyRoleVariantsTest {
    @get:Rule val ui=createComposeRule()

    private class Populated(val role:String):JoblyTransport{
        private val source=DeskRenderTest.ReadOnly(role)
        private fun rows(make:(Int)->JSONObject)=JSONArray().apply{for(n in 1..12)put(make(n))}
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
            if(path=="/auth/username/login" || path=="/me")return source.request(path,method,body,bearer)
            assertEquals("GET",method)
            return when(path){
                "/jobs?page=1&limit=20"->{
                    assertEquals("talent",role)
                    JSONObject().put("totalAvailable",12).put("jobs",rows{n->
                        JSONObject().put("id","job$n").put("source","recruiter").put("title","Analyste $n")
                            .put("companyName","Studio QA").put("location","Douala").put("matchPercent",95-n)
                    })
                }
                Desk.FILES.api->JSONObject("""{"applications":[],"counters":{"envoyees":3}}""")
                Desk.PROFILE.api->JSONObject("""{"user":{"displayName":"QA"},"profile":{"headline":"Analyste","location":"Douala","summary":"QA"},"skills":[{"name":"Kotlin"}],"experiences":[],"education":[]}""")
                "/admin/analytics"->{
                    assertEquals("admin",role)
                    JSONObject("""{"current":{"roleCounts":[{"role":"TALENT","count":24,"available":true},{"role":"RECRUITER","count":8,"available":true}]}}""")
                }
                "/admin/accounts?nativePage=1"->{
                    assertEquals("admin",role)
                    JSONObject().put("accounts",rows{n->
                        JSONObject().put("id","org$n").put("organizationName","Studio $n").put("accountType","PARTNER")
                    })
                }
                Desk.INBOX.api->{
                    assertEquals("recruiter",role)
                    JSONObject().put("applications",rows{n->
                        JSONObject().put("id","file$n").put("candidateName","Profil $n").put("jobTitle","Analyste")
                            .put("status",when(n){1,2->"INTERVIEW";3->"OFFER";else->"PENDING"})
                    })
                }
                Desk.PAY.api+"&page=1"->{
                    assertEquals("partner",role)
                    JSONObject("""{"route":"/partner/payment","page":1,"hasPrevious":false,"hasNext":false,"totals":{"pending":200,"payable":400,"paid":1200}}""")
                        .put("history",rows{n->JSONObject().put("currency","XAF").put("event","Prime $n")
                            .put("createdAt","2026-12-12").put("status",if(n<9)"PAID" else if(n<12)"PAYABLE" else "PENDING")
                            .put("amount",if(n<9)150 else if(n<11)100 else 200)})
                }
                else->error("Unexpected read")
            }
        }
    }
    @Test fun talentVariants()=journey("talent","J-057",Desk.JOBS,"J-073","Analyste 7")
    @Test fun adminVariants()=journey("admin","J-013",Desk.ACCOUNTS,"J-004","Studio 7")
    @Test fun partnerVariants()=journey("partner","J-088",Desk.PAY,"J-089","1200 XAF")
    @Test fun recruiterVariants()=journey("recruiter","J-106",Desk.INBOX,"J-098","Profil 7")

    private fun find(label:String):SemanticsNodeInteraction{
        ui.waitUntil(12000){ui.onAllNodesWithText(label).fetchSemanticsNodes().isNotEmpty()}
        val node=ui.onAllNodesWithText(label)[0]
        node.performScrollTo()
        ui.waitUntil(10000){node.isDisplayed()}
        return node.assertIsDisplayed()
    }
    private fun touch(label:String){find(label).performTouchInput{click()}}
    private fun frame(key:String){
        ui.waitForIdle()
        saveFrame016(key)
    }
    private fun journey(role:String,homeId:String,target:Desk,targetId:String,sample:String){
        val routes=Desk.allowed(role)
        val home=routes.first()
        val index=mutableStateOf(-1)
        val current=mutableStateOf(home)
        val sessions=List(4){
            JoblySession(Populated(role)).also{session->runBlocking{session.login("fixture","local")}}
        }
        val unexpected:()->Unit={error("Unexpected role change")}
        ui.setContent{
            val variant=index.value
            if(variant>=0)key(variant){
                val lang=DeskLanguage(variant>=2)
                val session=sessions[variant]
                val density=Density(LocalDensity.current.density,2f)
                val open:(Desk)->Unit={dest->assertEquals(target,dest);current.value=dest}
                CompositionLocalProvider(LocalDensity provides density){
                    AlphaDesignTheme(if(variant%2==0)"light" else "dark",motion=false){
                        Surface(Modifier.fillMaxSize().safeDrawingPadding()){
                            if(current.value==home){
                                if(role=="talent")DirectTalent(session,lang,routes,open,unexpected,unexpected,unexpected)
                                else DeskHome(session,lang,routes,open)
                            }else DeskContent(session,lang,current.value,open,unexpected)
                        }
                    }
                }
            }
        }
        for(v in 0..3){
            val lang=DeskLanguage(v>=2)
            val suffix="-"+role+"-"+(if(v>=2)"en" else "fr")+"-"+(if(v%2==0)"light" else "dark")+"-200"
            ui.runOnIdle{current.value=home;index.value=v}
            if(role=="talent"){
                ui.waitUntil(12000){ui.onAllNodesWithTag("talent-explore").fetchSemanticsNodes().isNotEmpty()}
                frame(homeId+"-top"+suffix)
                find("56%")
                ui.onNodeWithText("12").assertExists()
                ui.onNodeWithText("3").assertExists()
                frame(homeId+"-metrics"+suffix)
                val explore=ui.onNodeWithTag("talent-explore")
                explore.performScrollTo().assertIsDisplayed().performTouchInput{click()}
            }else{
                find("QA")
                frame(homeId+"-top"+suffix)
                if(role=="admin"){
                    touch(lang("Charger les indicateurs","Load metrics"))
                    find("Talents · 24")
                }else{
                    touch(lang("Afficher mes indicateurs","Show my metrics"))
                    if(role=="partner")find(lang("Déjà payé","Paid")+" · 1200")
                    else {
                        find(lang("Candidatures chargées","Applications loaded")+" · 12")
                        find(lang("Entretiens","Interviews")+" · 2")
                        find(lang("Propositions","Offers")+" · 1")
                    }
                }
                frame(homeId+"-metrics"+suffix)
                if(role=="admin")ui.onNodeWithTag("ready"+home.route).performScrollToNode(hasText(lang.name(target)))
                touch(lang.name(target))
            }
            val tag="ready"+target.route
            ui.waitUntil(12000){ui.onAllNodesWithTag(tag).fetchSemanticsNodes().isNotEmpty()}
            val list=ui.onNodeWithTag(tag).assertIsDisplayed()
            fun offset()=list.fetchSemanticsNode().config[SemanticsProperties.VerticalScrollAxisRange].value()
            val initial=offset()
            list.performTouchInput{swipeUp()}
            ui.waitUntil(10000){offset()>initial}
            frame(targetId+"-swipe"+suffix)
            if(target!=Desk.PAY)list.performScrollToNode(hasText(sample))
            find(sample)
            frame(targetId+"-record"+suffix)
        }
        ui.runOnIdle{index.value=-1}
        ui.waitForIdle()
        sessions.forEach{it.close()}
    }
}
