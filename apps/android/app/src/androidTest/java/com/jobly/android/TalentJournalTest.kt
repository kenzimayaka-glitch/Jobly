package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Rule
import org.junit.Test

class TalentJournalTest{
    @get:Rule val ui=createComposeRule()
    private class Coach:JoblyTransport {
        var mismatched=false
        val saved=mutableListOf<String>()
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
            if(path=="/auth/username/login")return JSONObject().put("access_token","test")
            check(bearer=="test")
            if(path=="/me")return JSONObject("""{"user":{"authUserId":"owner","role":"talent","firstName":"Test"}}""")
            if(path=="/talent/ai-bonus"){
                if(method=="GET")return JSONObject("""{"firstDashboardVisit":true,"remaining":7,"granted":12}""")
                check(method=="POST");saved.add("dismiss");return JSONObject().put("ok",true)
            }
            if(method=="GET")return JSONObject("""{"jobs":[],"applications":[],"user":{},"totalAvailable":0,"count":0,"hasMore":false}""")
            check(path=="/career-journey" && method=="POST" && body!=null)
            val result=JSONObject().put("ok",true)
            val action=body.getString("action")
            saved.add(action)
            return when(action){
                "CREATE_MISSION"->result.put("mission",JSONObject(body.toString()).put("journeyId","j1").put("id","m1"))
                "ADD_EVIDENCE"->{
                    check(body.getBoolean("acceptedByUser") && !body.has("verified") && body.getString("missionId")=="m1")
                    result.put("evidence",JSONObject(body.toString()).put("id",body.getString("requestId"))
                        .put("type","DECLARATION").put("provenance","DECLARED").put("verified",mismatched))
                }
                "CREATE_REVIEW"->result.put("review",JSONObject("""{"id":"r1","journeyId":"j1","frequency":"MONTHLY"}"""))
                "REVIEW_FREQUENCY"->result.put("journey",JSONObject("""{"id":"j1","consentFollowUp":true,"reviewFrequency":"WEEKLY"}"""))
                "REASSESS"->result.put("journey",JSONObject().put("id","j1")).put("assessment",JSONObject())
                else->error("Unexpected action")
            }
        }
    }
    @Test fun journal(){
        val api=Coach()
        val session=JoblySession(api)
        runBlocking{session.login("fixture","local")}
        val data=JSONObject("""{"ok":true,"journey":{"id":"j1","consentFollowUp":true,"reviewFrequency":"MONTHLY"},"entitlements":{"maxActiveMissions":3,"canPeriodicReview":true,"canReassess":true},"missions":[{"id":"m1","journeyId":"j1","title":"Préparer un entretien","status":"ACCEPTED"}],"reviews":[]}""")
        ui.setContent{AlphaDesignTheme("light",motion=false){
            Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())){
                CareerJournal(session,DeskLanguage(false),data,false){task->runBlocking{task()}}
            }
        }}
        fun tap(text:String)=ui.onNodeWithText(text).performScrollTo().performClick()
        ui.onNodeWithTag("journal-evidence").performClick()
        tap("Préparer un entretien")
        ui.onNodeWithTag("entry-title").performTextInput("Entretien blanc")
        ui.onNodeWithTag("entry-notes").performTextInput("Exercice")
        tap("Enregistrer ma déclaration")
        ui.onNodeWithText("Annuler").performClick()
        check(api.saved.isEmpty())
        tap("Enregistrer ma déclaration")
        ui.onNodeWithText("Confirmer").performClick()
        ui.waitForIdle()
        check(api.saved==listOf("ADD_EVIDENCE"))
        runBlocking{
            for(a in listOf("CREATE_MISSION","REVIEW_FREQUENCY","CREATE_REVIEW","REASSESS")){
                val req=JSONObject().put("action",a)
                when(a){
                    "CREATE_MISSION"->req.put("title","Essai").put("objective","Lire le descriptif")
                    "REVIEW_FREQUENCY"->req.put("reviewFrequency","WEEKLY").put("expectedFrequency","MONTHLY")
                    "CREATE_REVIEW"->req.put("expectedFrequency","MONTHLY")
                }
                saveCareerEntry(session,"j1",req)
            }
            api.mismatched=true
            val evidence=JSONObject("""{"action":"ADD_EVIDENCE","acceptedByUser":true,"title":"Note","missionId":"m1","requestId":"e1"}""")
            check(runCatching{saveCareerEntry(session,"j1",evidence)}.isFailure)
        }
        check(api.saved.size==6)
    }
    @Test fun credits(){
        val api=Coach()
        val session=JoblySession(api)
        runBlocking{session.login("fixture","local")}
        ui.setContent{AlphaDesignTheme("light",motion=false){
            DirectTalent(session,DeskLanguage(false),Desk.allowed("talent"),{},{},{},{})
        }}
        ui.waitUntil(12000){ui.onAllNodesWithText("Solde du bonus · 7",substring=true).fetchSemanticsNodes().isNotEmpty()}
        check(api.saved.isEmpty())
        ui.onNodeWithText("Fermer").performScrollTo().performClick()
        ui.waitUntil(12000){ui.onAllNodesWithText("Solde du bonus · 7",substring=true).fetchSemanticsNodes().isEmpty()}
        check(api.saved==listOf("dismiss"))
    }
}
