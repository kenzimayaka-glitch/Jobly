package com.jobly.android

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.json.JSONArray
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class NativeReviewTest {
    @get:Rule val ui=createComposeRule()
    @Test fun confirmedFeedbackIsReadBackFromTheOwnedFile(){
        val id="00000000-0000-4000-8000-000000000012"
        var posted:JSONObject?=null
        var reads=0
        val session=JoblySession(object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                if(path=="/auth/username/login")return JSONObject().put("access_token","local")
                check(bearer=="local")
                if(path=="/me")return JSONObject("""{"user":{"role":"TALENT","authUserId":"owner"}}""")
                if(path=="/recruitment360/decisions?applicationId="+id)
                    return JSONObject().put("workspace",JSONObject().put("application",JSONObject().put("id",id)
                        .put("recruitment360Status","HIRED")).put("recruitment",JSONObject().put("id","r1")))
                if(method=="POST"){
                    check(path=="/recruitment360/reports" && posted==null)
                    val value=requireNotNull(body)
                    check(value.field("action")=="candidateReview" && value.field("applicationId")==id)
                    posted=JSONObject(value.toString()).put("id","review1").put("status","PENDING")
                    return JSONObject().put("id","review1").put("status","PENDING")
                }
                check(path=="/recruitment360/reports?recruitmentId=r1&applicationId="+id+"&candidate=1")
                reads++
                val reviews=JSONArray()
                posted?.let{reviews.put(it)}
                return JSONObject().put("reviews",reviews)
            }
        })
        runBlocking{session.login("fixture","local")}
        val record=JSONObject().put("id",id)
        ui.setContent{Column(Modifier.verticalScroll(rememberScrollState())){
            RecruitmentFile(DeskLanguage(true),session,record){error("unexpected logout")}
        }}
        ui.onNodeWithText("View 360 file").performClick()
        ui.onNodeWithText("Submit my review").assertIsNotEnabled()
        for(desc in listOf("Process 3/5","Experience 4/5","Jobly 5/5"))
            ui.onNodeWithContentDescription(desc).performScrollTo().performSemanticsAction(androidx.compose.ui.semantics.SemanticsActions.OnClick)
        ui.onNodeWithText("Submit my review").performScrollTo().performClick()
        ui.onNodeWithText("Confirm").assertExists()
        assertNull(posted)
        ui.onNodeWithText("Confirm").performClick()
        ui.waitUntil(10000){ui.onAllNodesWithText("Review saved. Awaiting moderation.").fetchSemanticsNodes().isNotEmpty()}
        assertEquals(2,reads)
        assertEquals(3,posted!!.getInt("processRating"))
        assertEquals(4,posted!!.getInt("experienceRating"))
        assertEquals(5,posted!!.getInt("joblyRating"))
        session.close()
    }
}
