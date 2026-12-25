package com.jobly.android

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

private val testPdf="%PDF-1.7\n%%EOF".toByteArray()
private val testLink="https://"+(if(BuildConfig.JOBLY_PRODUCTION_ORIGIN)"mpoyaegtwtmhookdzqdy" else "ofqqrryamslxoqkklraw")+
    ".supabase.co/storage/v1/object/sign/talent-cvs/person/ee4d3279-3167-4bee-b827-e7265ec24457.pdf?token=t"
private fun profile()=JSONObject("""{"user":{"displayName":"Aline","email":"fixture@example.test","cvOriginalUrl":"private"},
    "profile":{"headline":"Design","phone":"000"},"experiences":[{"title":"UX","company":"QA"}],"skills":[{"name":"Kotlin"}]}""")
private fun eligible()=JSONObject("""{"request":{"id":"D","eligibilityThresholdPercent":50,"eligibilityStatus":"ELIGIBLE",
    "recruiterGuaranteed":true,"recruiterGuaranteeId":"G"},"programApplications":[]}""")
private class ParityFixture(val role:String="talent"):JoblyTransport{
    val posts=mutableListOf<JSONObject>()
    val calls=mutableListOf<String>()
    var current=eligible()
    var replyId="chat1"
    var result="%PDF-1.7".toByteArray()
    var changed=false
    var lost=false
    var stored:JSONObject?=null
    var invalidDocument=false
    var afterExport:()->Unit={}
    override suspend fun extractCv(bytes:ByteArray,bearer:String):JSONObject{
        check(bearer=="sample")
        return JSONObject("""{"ok":true,"originalCv":{"stored":false},"cv":{"fullName":"Rita","skills":["A","B"]}}""")
    }
    override suspend fun exportCv(payload:JSONObject,bearer:String):ByteArray{
        check(bearer=="sample")
        posts.add(payload)
        afterExport()
        return result
    }
    override suspend fun downloadOriginal(link:java.net.URI):ByteArray{
        check(link.toString()==testLink)
        return if(invalidDocument)byteArrayOf(12,17) else testPdf.copyOf()
    }
    suspend fun loggedIn()=JoblySession(this).also{it.login("fixture","local")}
    override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
        if(path=="/auth/username/login")return JSONObject().put("access_token","sample")
        check(bearer=="sample")
        calls.add(path)
        if(method=="POST")posts.add(checkNotNull(body))
        return when{
            path=="/me"->JSONObject().put("user",JSONObject().put("role",role).put("authUserId","person"))
            path=="/admin/jia/chat"->JSONObject("""{"message":{"id":"reply","role":"assistant","content":"Réponse","metadata":{"sources":[{"title":"Bilan"}]}}}""").put("conversationId",replyId)
            path=="/talent/cv/original"->JSONObject().put("ok",true).put("url",testLink).put("expiresIn",60)
            path==Desk.STATUS.api->current
            path=="/mobility/program-applications"->JSONObject("""{"application":{"id":"new","programId":"P","mobilityRequestId":"D","status":"PENDING"}}""")
            path.startsWith("/mobility/request?requestId=")->stored?:throw JoblyFailure(404)
            path==Desk.REQUEST.api->JSONObject("""{"application":{"id":"A","recruiterJobId":"Job"}}""")
            path=="/mobility/request"->{
                val request=JSONObject("""{"applicationId":"A","departCity":"Yaoundé","arriveeCity":"Douala","housingType":"CHAMBRE","salarySource":"RECRUITER_OFFER"}""")
                    .put("id",checkNotNull(body).getString("requestId"))
                if(changed)request.put("arriveeCity","Maroua")
                stored=JSONObject("""{"costs":[{"category":"TRANSPORT"},{"category":"HOUSING"},{"category":"INSTALLATION"}],"decision":{"id":"choice"}}""").put("request",request)
                if(lost)throw java.io.IOException()
                JSONObject().put("request",request)
            }
            path==Desk.PROVIDER.api->JSONObject("""{"provider":{"providerType":"HOUSING","status":"ACTIVE","kycStatus":"VERIFIED"}}""")
            path==Desk.STATS.api+"&nativePage=2"->JSONObject("""{"rows":[],"pagination":{"page":2,"hasNext":false,"hasPrevious":true}}""")
            path==Desk.CHECKS.api+"?nativePage=1&validation=1"->JSONObject().put("assignments",org.json.JSONArray())
            else->error("Unexpected fixture transport")
        }
    }
}

class DeskParityTest{
    @Test fun privateOriginalRejectsOtherOwnersAndRedirectParameters(){
        assertEquals(testLink,privateOriginalLink(testLink,"person").toString())
        for(link in listOf(testLink.replace("https:","http:"),testLink.replace("/person/","/other/"),
            testLink.replace("/person/","/person/../"),testLink+"#fragment",testLink+"&redirect=somewhere",
            testLink.replace(".co/",".co.evil.test/"))){
            assertTrue(runCatching{privateOriginalLink(link,"person")}.isFailure)
        }
    }
    @Test fun documentIsBoundedAndCheckedBeforeSaving(){
        assertArrayEquals(testPdf,readDeskPdf(testPdf.inputStream()))
        assertTrue(runCatching{readDeskPdf("plain text".byteInputStream())}.isFailure)
        assertTrue(runCatching{readDeskPdf(testPdf.copyOf(PDF_LIMIT+1).inputStream())}.isFailure)
    }
    @Test fun onlyVisibleFieldsEnterTheExport(){
        val fields=deskProfileCv(profile())
        assertEquals("UX · QA",fields["experience"])
        assertEquals("Kotlin",fields["skills"])
        val packet=deskCvPayload(fields,"ATS","")
        assertFalse(packet.has("paymentId"))
        assertFalse(packet.toString().contains("private"))
        assertTrue(runCatching{deskCvPayload(fields,"FREE","")}.isFailure)
        assertTrue(runCatching{deskCvPayload(fields+("token" to "x"),"ATS","")}.isFailure)
    }
    @Test fun pdfExtractionAndExportDoNotChangeProfile()=runBlocking{
        val fixture=ParityFixture()
        val session=fixture.loggedIn()
        val extracted=session.extractDraft(testPdf)
        assertEquals("A, B",extracted["skills"])
        session.exportDraft(extracted,"OPTIMIZED","receipt1")
        assertEquals("receipt1",fixture.posts.single().getString("paymentId"))
        assertFalse(fixture.calls.contains("/profile"))
        assertArrayEquals(testPdf,session.originalDocument())
        fixture.invalidDocument=true
        assertTrue(runCatching{session.originalDocument()}.isFailure)
    }
    @Test fun expiredSessionDiscardsDownloadedBytes()=runBlocking{
        val fixture=ParityFixture()
        val session=fixture.loggedIn()
        fixture.afterExport={session.close()}
        assertTrue(runCatching{session.exportDraft(deskProfileCv(profile()),"ATS")}.isFailure)
        assertTrue(fixture.result.all{it.toInt()==0})
    }
    @Test fun wrongRolesStopBeforeTransport()=runBlocking{
        val fixture=ParityFixture("recruiter")
        val user=fixture.loggedIn()
        assertTrue(runCatching{user.extractDraft(testPdf)}.isFailure)
        assertTrue(runCatching{user.exportDraft(deskProfileCv(profile()),"ATS")}.isFailure)
        assertTrue(runCatching{user.originalDocument()}.isFailure)
        assertTrue(runCatching{user.askAdmin("KPI",null)}.isFailure)
        assertTrue(runCatching{user.applyMobility("P","D")}.isFailure)
        assertEquals(listOf("/me"),fixture.calls)
    }
    @Test fun adminChatNeverReusesAnUnrelatedThread()=runBlocking{
        val fixture=ParityFixture("admin")
        val user=fixture.loggedIn()
        val reply=user.askAdmin(" KPI ",null)
        assertEquals(listOf("Bilan"),reply.sources)
        assertFalse(fixture.posts.single().has("conversationId"))
        assertEquals("KPI",fixture.posts.single().getString("message"))
        fixture.replyId="chat2"
        assertTrue(runCatching{user.askAdmin("Suite",reply.conversation)}.isFailure)
        assertEquals("chat1",fixture.posts.last().getString("conversationId"))
        assertTrue(runCatching{user.askAdmin("   ",null)}.isFailure)
        assertEquals(2,fixture.posts.size)
    }
    @Test fun requestIdIsStableAndScoped(){
        val draft=MobilityDraft("YAOUNDE","DOUALA","CHAMBRE")
        val key=draft.requestId("person","A")
        assertEquals(key,draft.copy().requestId("person","A"))
        assertNotEquals(key,draft.requestId("other","A"))
        assertNotEquals(key,draft.requestId("person","B"))
        assertNotEquals(key,draft.copy(housing="STUDIO").requestId("person","A"))
        assertEquals(4,java.util.UUID.fromString(key).version())
        assertTrue(runCatching{draft.copy(from="DOUALA")}.isFailure)
    }
    @Test fun lostMobilityReceiptTriggersOnlyReadback()=runBlocking{
        val fixture=ParityFixture().apply{lost=true}
        val user=fixture.loggedIn()
        val draft=MobilityDraft("YAOUNDE","DOUALA","CHAMBRE")
        val id=user.submitMobility("A",draft)
        assertEquals(id,user.submitMobility("A",draft))
        assertEquals(1,fixture.posts.size)
    }
    @Test fun neverConfirmChangedDestinationOrReplay()=runBlocking{
        val fixture=ParityFixture().apply{changed=true}
        val user=fixture.loggedIn()
        val draft=MobilityDraft("YAOUNDE","DOUALA","CHAMBRE")
        repeat(2){assertTrue(runCatching{user.submitMobility("A",draft)}.isFailure)}
        assertEquals(1,fixture.posts.size)
    }
    @Test fun firstApplicationRequiresGuaranteeAndCorrectReceipt()=runBlocking{
        val fixture=ParityFixture()
        val user=fixture.loggedIn()
        fixture.current.getJSONObject("request").put("recruiterGuaranteed",false)
        assertTrue(runCatching{user.applyMobility("P","D")}.isFailure)
        fixture.current=eligible()
        assertTrue(runCatching{user.applyMobility("P","old")}.isFailure)
        assertTrue(fixture.posts.isEmpty())
        assertEquals("new",user.applyMobility("P","D"))
        fixture.current.getJSONArray("programApplications").put(JSONObject().put("programId","P"))
        assertTrue(runCatching{user.applyMobility("P","D")}.isFailure)
        assertEquals(1,fixture.posts.size)
    }
    @Test fun invalidPassIsNeverRenderedAsUsable(){
        val code="JOBLY-MOB-"+"1".repeat(32)
        val pass=JSONObject().put("passCode",code)
        val data=JSONObject().put("pass",pass)
        for(count in listOf(0,-1,1.5,"1")){pass.put("passUsages",count);assertNull(mobilityPass(data))}
        pass.put("passUsages",2)
        assertEquals(code to 2,mobilityPass(data))
        pass.put("passCode","unknown")
        assertNull(mobilityPass(data))
    }
    @Test fun onlyVerifiedProvidersSeeTheirOwnQueue(){
        val p=JSONObject().put("status","ACTIVE").put("kycStatus","VERIFIED")
        val f=JSONObject().put("provider",p)
        val allowed=mapOf("FINANCE" to listOf(Desk.FOLDERS,Desk.FUND),"HOUSING" to listOf(Desk.DEMAND,Desk.HOUSING),
            "TRANSPORT" to listOf(Desk.TRIPS,Desk.CHECKS))
        for((role,pages) in allowed){
            p.put("providerType",role)
            assertEquals(pages+Desk.STATS,providerTargets(f))
        }
        p.put("kycStatus","PENDING")
        assertTrue(providerTargets(f).isEmpty())
    }
    @Test fun reportingUsesProviderSpecificPagination()=runBlocking{
        val user=ParityFixture("partner").loggedIn()
        assertEquals(2,user.readDesk(Desk.STATS,2).getJSONObject("pagination").getInt("page"))
        assertTrue(user.readDesk(Desk.CHECKS).getBoolean("providerDenied"))
    }
}

class DeskParityUiTest{
    @get:Rule val ui=createComposeRule()
    @Test fun adminComposesAndSendsOnlyAfterAnExplicitTap(){
        val fixture=ParityFixture("admin")
        val user=runBlocking{fixture.loggedIn()}
        ui.setContent{AlphaDesignTheme("light",motion=false){
            Column(Modifier.verticalScroll(rememberScrollState())){DeskAdminChat(user,DeskLanguage(false),{})}
        }}
        ui.onNodeWithTag("admin-send").assertIsNotEnabled()
        ui.onNodeWithTag("admin-question").performTextInput("Indicateurs")
        ui.runOnIdle{assertTrue(fixture.posts.isEmpty())}
        ui.onNodeWithTag("admin-send").performScrollTo().performClick()
        ui.waitUntil(10000){ui.onAllNodesWithText("Réponse").fetchSemanticsNodes().isNotEmpty()}
        ui.runOnIdle{assertEquals(1,fixture.posts.size)}
    }
    @Test fun candidateCanSeparateVariantsWithoutAnUpload(){
        val fixture=ParityFixture()
        val user=runBlocking{fixture.loggedIn()}
        val data=profile()
        ui.setContent{AlphaDesignTheme("dark",motion=false){
            Column(Modifier.verticalScroll(rememberScrollState())){DeskCvStudio(user,DeskLanguage(true),data,{})}
        }}
        ui.onNodeWithTag("cv-studio").performClick()
        ui.onNodeWithTag("desk-cv-headline").performTextReplacement("Android")
        ui.onNodeWithText("Optimized").performScrollTo().performClick()
        ui.onNodeWithTag("desk-cv-headline").assertTextContains("Design")
        ui.onNodeWithText("ATS").performScrollTo().performClick()
        ui.onNodeWithTag("desk-cv-headline").assertTextContains("Android")
        ui.runOnIdle{assertTrue(fixture.posts.isEmpty())}
    }
}
