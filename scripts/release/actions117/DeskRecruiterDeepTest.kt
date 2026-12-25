package com.jobly.android

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

/** Isolated recruiter flows using the DeskContent entry point. No actual publication or account. */
class DeskRecruiterDeepTest {
    @get:Rule val ui=createComposeRule()
    private val writes=mutableListOf<Triple<String,String,JSONObject?>>()
    private fun open(page:Desk,list:String,handle:(String,String,JSONObject?)->JSONObject){
        val wire=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                if(path=="/auth/username/login")return JSONObject().put("access_token","token")
                check(bearer=="token")
                if(path=="/me")return JSONObject().put("user",JSONObject().put("authUserId","test").put("role","recruiter"))
                if(method=="GET" && path.substringBefore('?')==page.api.substringBefore('?'))return JSONObject(list)
                if(method!="GET")writes.add(Triple(method,path,body))
                return handle(path,method,body)
            }
        }
        val session=JoblySession(wire)
        runBlocking{session.login("fixture","local")}
        ui.setContent{DeskContent(session,DeskLanguage(true),page,{error("Unexpected navigation")},{error("Unexpected expiry")})}
        ui.waitUntil(10000){ui.onAllNodesWithTag("ready"+page.route).fetchSemanticsNodes().isNotEmpty()}
    }
    private fun select(page:Desk,label:String){
        ui.onNodeWithTag("ready"+page.route).performScrollToNode(hasText(label))
        ui.onNodeWithText(label).performClick()
    }
    private fun click(label:String){ui.onNodeWithText(label).performScrollTo().performClick()}
    private fun confirmAfterCancel(label:String){
        click(label)
        ui.onNodeWithText("Cancel").performClick()
        ui.runOnIdle{assertTrue(writes.isEmpty())}
        click(label)
        ui.onNodeWithText("Confirm").performClick()
    }
    private fun waitFor(text:String){
        ui.waitUntil(10000){ui.onAllNodesWithText(text,substring=true).fetchSemanticsNodes().isNotEmpty()}
    }

    @Test fun j096RejectRequiresReasonAndExplicitDecision(){
        open(Desk.PROCESS,"""{"applications":[{"id":"case7","letterText":"Letter body","assessment":{"atsScore":83,"profileCompleteness":70}}]}"""){_,_,_->
            JSONObject("""{"shortlist":{"status":"REJECTED"}}""")
        }
        select(Desk.PROCESS,"case7")
        ui.onNodeWithText("ATS · 83").assertExists()
        ui.onNodeWithText("Reject").assertDoesNotExist()
        ui.onNode(hasSetTextAction()).performScrollTo().performTextInput("No")
        ui.onNodeWithText("Reject").assertDoesNotExist()
        ui.onNode(hasSetTextAction()).performTextReplacement("Training required")
        confirmAfterCancel("Reject")
        waitFor("Saved.")
        ui.runOnIdle{
            val (method,path,body)=writes.single()
            assertEquals("POST",method)
            assertEquals(Desk.PROCESS.api,path)
            val payload=requireNotNull(body)
            assertEquals("case7",payload.getString("applicationId"))
            assertEquals("shortlist",payload.getString("action"))
            assertEquals("Training required",payload.getString("reason"))
            assertEquals("REJECTED",payload.getString("status"))
        }
    }

    @Test fun j097ForeignReceiptCannotConfirmInterview(){
        open(Desk.ATS,"""{"applications":[{"id":"app7","candidateName":"Candidate Seven","jobTitle":"Analyst","status":"SUBMITTED"}]}"""){_,_,_->
            JSONObject("""{"application":{"id":"other","status":"INTERVIEW"}}""")
        }
        select(Desk.ATS,"Candidate Seven")
        confirmAfterCancel("Interview")
        waitFor("Unconfirmed.")
        ui.onNodeWithText("Saved.").assertDoesNotExist()
        ui.runOnIdle{
            val (method,path,data)=writes.single()
            assertEquals("PATCH",method)
            assertEquals("/recruiter/applications/app7",path)
            assertEquals("INTERVIEW",data?.getString("status"))
        }
    }

    @Test fun j103OnlyPublishedVersionsAndExplicitStageGoToExport(){
        open(Desk.LISTINGS,"""{"recruitments":[{"id":"job7","job":{"title":"Community manager"},"versions":[{"id":"hidden","versionNumber":3,"title":"Private draft","status":"DRAFT"},{"id":"version2","versionNumber":2,"title":"Public notice","status":"PUBLISHED"}]}]}"""){_,_,_->
            val host=if(BuildConfig.JOBLY_PRODUCTION_ORIGIN)"mpoyaegtwtmhookdzqdy.supabase.co" else "ofqqrryamslxoqkklraw.supabase.co"
            val path="job7/version2/test.pdf"
            JSONObject().put("ok",true).put("export",JSONObject().put("status","READY").put("checksum","a".repeat(64)).put("storagePath",path))
                .put("downloadUrl","https://$host/storage/v1/object/sign/recruitment-listings/$path?token=fixture")
        }
        select(Desk.LISTINGS,"Community manager")
        ui.onNodeWithText("Private draft",substring=true).assertDoesNotExist()
        ui.onNodeWithText("V2 · Public notice").assertExists()
        click("Test")
        confirmAfterCancel("Publish and generate PDF")
        waitFor("Save PDF")
        ui.runOnIdle{
            val (method,path,body)=writes.single()
            assertEquals("POST",method)
            assertEquals(Desk.LISTINGS.api,path)
            val payload=requireNotNull(body)
            assertEquals("job7",payload.getString("recruitmentId"))
            assertEquals("version2",payload.getString("versionId"))
            assertEquals("TEST",payload.getString("stage"))
            assertEquals("PDF",payload.getString("format"))
            assertEquals("en",payload.getString("language"))
        }
    }

    @Test fun j108NoSelfRevocationAndOtherDeviceNeedsConfirmation(){
        open(Desk.RSET,"""{"devices":[{"label":"Current phone","deviceId":"own","active":true,"current":true},{"label":"Old phone","deviceId":"other","active":true,"current":false}]}"""){_,_,_->
            JSONObject("""{"ok":true,"revokedDeviceId":"other"}""")
        }
        select(Desk.RSET,"Current phone")
        ui.onNodeWithText("Sign out this device").assertDoesNotExist()
        click("Back to list")
        select(Desk.RSET,"Old phone")
        click("Sign out this device")
        ui.onNodeWithText("Cancel").performClick()
        ui.runOnIdle{assertTrue(writes.isEmpty())}
        click("Sign out this device")
        ui.onNodeWithText("Sign out").performClick()
        waitFor("Saved.")
        ui.runOnIdle{
            val (method,path,_)=writes.single()
            assertEquals("DELETE",method)
            assertEquals("/device-sessions/other",path)
        }
    }
}
