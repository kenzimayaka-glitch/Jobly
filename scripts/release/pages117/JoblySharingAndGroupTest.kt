package com.jobly.android

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.util.concurrent.CopyOnWriteArrayList

class JoblySharingAndGroupTest {
    @get:Rule val ui=createComposeRule()

    private class Wire:JoblyTransport {
        val writes=CopyOnWriteArrayList<Pair<String,JSONObject>>()
        val queries=CopyOnWriteArrayList<String>()
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
            if(path=="/auth/username/login")return JSONObject().put("access_token","demo")
            check(bearer=="demo")
            if(path=="/me")return JSONObject().put("user",JSONObject().put("authUserId","owner").put("role","talent"))
            if(method=="POST")writes.add(path to requireNotNull(body)) else queries.add(path)
            return when{
                path=="/community"->JSONObject().put("communities",JSONArray().put(
                    JSONObject().put("id","group").put("name","Training").put("isMember",true).put("membershipRole","MEMBER")))
                path=="/community/group/posts" && method=="GET"->JSONObject().put("posts",JSONArray())
                path=="/community/group/posts" && method=="POST"->JSONObject().put("post",
                    JSONObject().put("id","post").put("communityId","group").put("status","PUBLISHED"))
                path=="/ai/APPLICATION_COPILOT"->JSONObject().put("operation","APPLICATION_COPILOT")
                    .put("ok",true).put("output","Reviewed role").put("remaining",12)
                path.startsWith("/jobs?")->JSONObject().put("jobs",JSONArray().put(
                    JSONObject().put("id","sample").put("title","Vente & stratégie"))).put("hasMore",true)
                else->error("Unexpected request: "+path)
            }
        }
    }

    private val wire=Wire()
    private val session=JoblySession(wire)
    private fun open(page:Desk){
        runBlocking{session.login("fixture","local")}
        ui.setContent{DeskContent(session,DeskLanguage(true),page,{error("Unexpected navigation")},{error("Expired")})}
        ui.onNodeWithTag("ready"+page.route).assertExists()
    }

    @Test fun j070RejectsPrivateLinksAndMalformedSharedText(){
        val valid="Annonce\nhttps://jobs.example.org/post/6"
        assertEquals(valid,checkedPosting("  "+valid+"  "))
        for(input in listOf(null," ","a".repeat(6001),"line\u0000end","http://example.org/",
            "https://name@example.org/","https://example.org/job?token=demo",
            "Post https://example.org/#private","content://demo/1","file:///tmp/data",
            "javascript:alert(0)","intent://example","https://example.org/ok http://example.org/unsafe")){
            assertNull(checkedPosting(input))
        }
    }

    @Test fun j070OnlyReviewedPostingIsSubmittedAfterExplicitConfirmation(){
        open(Desk.SHARE_JOB)
        ui.onNodeWithText("Job title").performTextReplacement("Analyst")
        ui.onNodeWithText("Job description").performTextReplacement("https://example.org/job?private=1")
        ui.onNodeWithText("Ask J’IA").assertIsNotEnabled()
        val clean="Analyst at https://example.org/job"
        ui.onNodeWithText("Job description").performTextReplacement(clean)
        ui.onNodeWithText("Ask J’IA").performScrollTo().performClick()
        ui.onNodeWithText("Cancel").performClick()
        ui.runOnIdle{assertTrue(wire.writes.isEmpty())}
        ui.onNodeWithText("Ask J’IA").performScrollTo().performClick()
        ui.onNodeWithText("Confirm").performClick()
        ui.runOnIdle{
            val call=wire.writes.single()
            assertEquals("/ai/APPLICATION_COPILOT",call.first)
            assertEquals(clean,call.second.getString("jobDescription"))
            assertEquals("Analyst",call.second.getString("jobTitle"))
        }
    }

    @Test fun j053GroupPostRemainsLocalUntilConfirmation(){
        open(Desk.GROUPS)
        ui.onNodeWithText("Training").performClick()
        ui.onNodeWithText("Post in group").assertIsNotEnabled()
        ui.onNodeWithText("Your post").performTextReplacement("  Workshop  ")
        ui.onNodeWithText("Post in group").performScrollTo().performClick()
        ui.onNodeWithText("Cancel").performClick()
        ui.runOnIdle{assertTrue(wire.writes.isEmpty())}
        ui.onNodeWithText("Post in group").performScrollTo().performClick()
        ui.onNodeWithText("Confirm").performClick()
        ui.runOnIdle{
            val call=wire.writes.single()
            assertEquals("/community/group/posts",call.first)
            assertEquals("Workshop",call.second.getString("content"))
            assertEquals(1,call.second.length())
            assertEquals(2,wire.queries.count{it=="/community"})
        }
    }

    @Test fun j073SearchIsEncodedAndRetainedAcrossPages(){
        runBlocking{
            session.login("fixture","local")
            val term="Vente & stratégie"
            for(page in 1..2){
                val data=session.readDesk(Desk.JOBS,page,term)
                assertEquals(term,data.rows("jobs").single().field("title"))
                assertEquals("/jobs?page="+page+"&limit=20&q=Vente+%26+strat%C3%A9gie",wire.queries.last())
            }
            session.close()
            assertTrue(runCatching{session.readDesk(Desk.JOBS,3,term)}.isFailure)
            assertEquals(2,wire.queries.size)
        }
    }
}
