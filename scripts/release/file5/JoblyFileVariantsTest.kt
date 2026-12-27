package com.jobly.android

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.util.concurrent.CopyOnWriteArrayList

/** Only synthetic reads. Any accidental business write fails immediately. */
class JoblyFileVariantsTest {
    @get:Rule val ui = createComposeRule()

    private val reads = CopyOnWriteArrayList<String>()
    private val transport = object : JoblyTransport {
        override suspend fun request(path: String, method: String, body: JSONObject?, bearer: String): JSONObject {
            if (path == "/auth/username/login" && method == "POST" && bearer.isEmpty()) {
                return JSONObject().put("access_token", "synthetic")
            }
            assertEquals("synthetic", bearer)
            assertEquals("GET", method)
            assertNull(body)
            if (path == "/me") return JSONObject("""{"user":{"role":"talent","authUserId":"talentQA"}}""")
            reads.add(path)
            return when (path) {
                "/applications/app24/submit" -> JSONObject("""{
                    "subject":"Dossier QA","recipient":"review@example.test","channel":"GMAIL",
                    "application":{"id":"app24","status":"USER_REVIEW","letterText":"Lettre QA","tailoredCvText":"CV adapté QA"}
                }""")
                "/recruitment360/decisions?applicationId=app51" -> JSONObject("""{"workspace":{
                    "application":{"id":"app51","recruitment360Status":"OFFER"},
                    "recruitment":{"id":"rec51","currentState":"NEGOTIATION"},
                    "offer":{"salaryProposed":345000,"salaryCurrency":"XAF","responseDeadline":"2027-02-20"}
                }}""")
                "/recruitment360/decisions?applicationId=app52" -> JSONObject("""{"workspace":{
                    "application":{"id":"app52","recruitment360Status":"HIRED"},
                    "recruitment":{"id":"rec52","currentState":"CLOSED"}
                }}""")
                "/recruitment360/reports?recruitmentId=rec52&applicationId=app52&candidate=1" -> JSONObject("""{
                    "reviews":[{"id":"r52","applicationId":"app52","status":"PENDING","comment":"Commentaire QA",
                    "processRating":4,"experienceRating":3,"joblyRating":5,"recommendation":true}]
                }""")
                "/community/group53/posts" -> JSONObject("""{"posts":[
                    {"content":"Atelier entre membres","createdAt":"2026-12-10T10:00:00Z"}
                ]}""")
                "/events/event61" -> JSONObject("""{"event":{
                    "venue":"Salle QA","organizerName":"Collectif QA","mode":"PHYSICAL",
                    "registrationUrl":"https://example.test/inscription","registrationDeadline":"2027-01-14"
                }}""")
                "/events/payments/ref64/manual" -> JSONObject("""{"payment":{
                    "id":"ref64","status":"PENDING","amount":2500,"currency":"XAF","createdAt":"2026-12-19T09:00:00Z"
                }}""")
                else -> throw AssertionError("Unexpected test request")
            }
        }
    }


    private fun visible(text:String):SemanticsNodeInteraction {
        ui.waitUntil(12000){ui.onAllNodesWithText(text).fetchSemanticsNodes().isNotEmpty()}
        return ui.onNodeWithText(text).performScrollTo().assertIsDisplayed()
    }
    private fun file(id:String,en:Boolean,theme:String){
        val t=DeskLanguage(en)
        val session=JoblySession(transport)
        runBlocking{session.login("fixture","local")}
        ui.setContent{
            val d=androidx.compose.ui.platform.LocalDensity.current
            androidx.compose.runtime.CompositionLocalProvider(androidx.compose.ui.platform.LocalDensity provides androidx.compose.ui.unit.Density(d.density,2f)){
                AlphaDesignTheme(theme,motion=false){
                    androidx.compose.material3.Surface(Modifier.fillMaxSize()){
                    if(id=="064") DeskContent(session,t,Desk.PUBLISH,{fail()},{fail()})
                    else Column(Modifier.verticalScroll(rememberScrollState())){
                        when(id){
                            "024"->ReviewFile(t,session,"app24"){fail()}
                            "051","052"->RecruitmentFile(t,session,JSONObject().put("id","app"+id.drop(1))){fail()}
                            "053"->CommunityInfo(session,JSONObject().put("id","group53").put("isMember",true),t,false){fail()}
                            "061"->EventInfo(session,JSONObject().put("id","event61"),t){fail()}
                        }
                    }
                    }
                }
            }
        }
        when(id){
            "024"->visible(t("Relire le dossier","Review application")).performClick()
            "051","052"->visible(t("Consulter le dossier 360","View 360 file")).performClick()
            "064"->{
                visible(t("Retrouver un paiement","Find a payment")).performClick()
                ui.onNode(hasSetTextAction()).performScrollTo().performTextReplacement("ref64")
                visible(t("Consulter","View")).performClick()
            }
        }
        visible(mapOf("024" to "CV adapté QA","051" to "345000 XAF","052" to "Commentaire QA","053" to "Atelier entre membres","061" to "Salle QA","064" to "2500 · XAF").getValue(id))
        saveFrame016("J-$id-read-"+(if(en)"en" else "fr")+"-$theme-200")
        assertTrue(reads.isNotEmpty())
    }
    @Test fun j024FrLight()=file("024",false,"light")
    @Test fun j024FrDark()=file("024",false,"dark")
    @Test fun j024EnLight()=file("024",true,"light")
    @Test fun j024EnDark()=file("024",true,"dark")
    @Test fun j051FrLight()=file("051",false,"light")
    @Test fun j051FrDark()=file("051",false,"dark")
    @Test fun j051EnLight()=file("051",true,"light")
    @Test fun j051EnDark()=file("051",true,"dark")
    @Test fun j052FrLight()=file("052",false,"light")
    @Test fun j052FrDark()=file("052",false,"dark")
    @Test fun j052EnLight()=file("052",true,"light")
    @Test fun j052EnDark()=file("052",true,"dark")
    @Test fun j053FrLight()=file("053",false,"light")
    @Test fun j053FrDark()=file("053",false,"dark")
    @Test fun j053EnLight()=file("053",true,"light")
    @Test fun j053EnDark()=file("053",true,"dark")
    @Test fun j061FrLight()=file("061",false,"light")
    @Test fun j061FrDark()=file("061",false,"dark")
    @Test fun j061EnLight()=file("061",true,"light")
    @Test fun j061EnDark()=file("061",true,"dark")
    @Test fun j064FrLight()=file("064",false,"light")
    @Test fun j064FrDark()=file("064",false,"dark")
    @Test fun j064EnLight()=file("064",true,"light")
    @Test fun j064EnDark()=file("064",true,"dark")
}
