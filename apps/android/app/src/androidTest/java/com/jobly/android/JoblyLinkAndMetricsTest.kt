package com.jobly.android

import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.SemanticsProperties
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class JoblyLinkAndMetricsTest {
    @get:Rule val ui=createComposeRule()
    private val t=DeskLanguage(true)
    private val gate=CompletableDeferred<Unit>()
    private fun pending(){
        val item=ui.onNodeWithText("Loading…")
        item.assert(SemanticsMatcher.expectValue(SemanticsProperties.LiveRegion,LiveRegionMode.Polite))
        ui.onAllNodes(SemanticsMatcher.keyIsDefined(SemanticsProperties.ProgressBarRangeInfo),useUnmergedTree=true).assertCountEquals(0)
    }
    private fun click(label:String){ui.onNodeWithText(label).performScrollTo().performClick()}
    private fun document(path:String){
        val token="k".repeat(44)
        val link=BuildConfig.JOBLY_BASE_URL.trimEnd('/')+path+token
        var calls=0
        val transport=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                check(method=="GET" && path==shareApi(link) && body==null && bearer.isEmpty())
                when(++calls){
                    1->{gate.await();throw java.net.UnknownHostException()}
                    2->return JSONObject().put("posts",org.json.JSONArray()).put("errata",org.json.JSONArray()).put("title","Preview").put("companyName","Preview")
                        .put("share",JSONObject().put("jobTitle","Preview")).put("user",JSONObject().put("displayName","Preview"))
                        .put("payload",JSONObject())
                    else->throw JoblyFailure(410)
                }
            }
        }
        ui.setContent{AlphaDesignTheme("dark",motion=false){SharedDocument(t,transport,link){}}}
        click("View")
        pending()
        ui.onNodeWithText("View").assertIsNotEnabled()
        ui.runOnIdle{gate.complete(Unit)}
        ui.onNodeWithText("Connection interrupted. Try this link again.").assertExists()
        ui.onNode(hasSetTextAction()).assertTextContains(link)
        click("View")
        ui.onNodeWithText("Preview").assertExists()
        ui.onNode(hasSetTextAction()).performTextReplacement(link)
        ui.onNodeWithText("Preview").assertDoesNotExist()
        click("View")
        ui.onNodeWithText("Invalid, expired or revoked link.").assertExists()
        ui.onNodeWithText("Preview").assertDoesNotExist()
        ui.runOnIdle{assertEquals(3,calls)}
    }
    @Test fun j056Resume()=document("/cv/share/")
    @Test fun j094IncompleteThenEmpty(){
        val link=BuildConfig.JOBLY_BASE_URL.trimEnd('/')+"/public/recruitment-listing/"+"q".repeat(44)
        var calls=0
        val fake=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                check(method=="GET" && path==shareApi(link) && body==null && bearer.isEmpty())
                return when(++calls){
                    1->JSONObject().put("companyName","Partial")
                    2->JSONObject("""{"companyName":"Partial","posts":[42],"errata":[]}""")
                    else->JSONObject("""{"companyName":"Complete","posts":[],"errata":[]}""")
                }
            }
        }
        ui.setContent{AlphaDesignTheme("light",motion=false){SharedDocument(t,fake,link){}}}
        repeat(2){
            click("View")
            ui.onNodeWithText("Incomplete listing. Reload the link.").assertExists()
            ui.onNodeWithText("Partial").assertDoesNotExist()
            ui.onNodeWithText("No published positions.").assertDoesNotExist()
        }
        click("View")
        ui.onNodeWithText("No published positions.").assertExists()
        ui.onNodeWithText("Complete").assertExists()
        ui.runOnIdle{assertEquals(3,calls)}
    }
    @Test fun j094Official()=document("/public/recruitment-listing/")
    @Test fun j099Selection()=document("/recruiter/discover/")
    @Test fun j112Report()=document("/shared/analytics/")

    private fun metrics(role:String,result:String){
        var calls=0
        val session=JoblySession(object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                if(path=="/auth/username/login")return JSONObject().put("access_token","test")
                if(path=="/me")return JSONObject().put("user",JSONObject().put("authUserId","u1").put("role",role))
                check(method=="GET")
                if(++calls==1){gate.await();throw JoblyFailure(503)}
                return when(role){
                    "admin"->JSONObject("""{"current":{"roleCounts":[]}}""")
                    "partner"->JSONObject("""{"route":"/partner/payment","history":[],"totals":{"paid":0},"page":1,"hasNext":false,"hasPrevious":false}""")
                    else->JSONObject("""{"applications":[]}""")
                }
            }
        })
        runBlocking{session.login("fixture","local")}
        ui.setContent{AlphaDesignTheme("light",motion=false){
            androidx.compose.foundation.layout.Column(androidx.compose.ui.Modifier.verticalScroll(rememberScrollState())){
                if(role=="admin")AdminCounts(session,t) else RoleIndicators(session,t,{})
            }
        }}
        click(if(role=="admin")"Load metrics" else "Show my metrics")
        pending()
        ui.runOnIdle{gate.complete(Unit)}
        val error=if(role=="admin")"Metrics unavailable" else "No response available. Check your connection."
        ui.onNodeWithText(error).assert(SemanticsMatcher.expectValue(SemanticsProperties.LiveRegion,LiveRegionMode.Polite))
        click(if(role=="admin")"Refresh" else "Refresh my metrics")
        ui.onNodeWithText(result).assertExists()
        ui.onNodeWithText(error).assertDoesNotExist()
        ui.runOnIdle{assertEquals(2,calls);session.close()}
    }
    @Test fun j013Admin()=metrics("admin","No metrics returned.")
    @Test fun j088Partner()=metrics("partner","Paid · 0")
    @Test fun j106Recruiter()=metrics("recruiter","Applications loaded · 0")
}
