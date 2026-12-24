package com.jobly.android

import android.graphics.Bitmap
import androidx.compose.runtime.*
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.io.File

/** Emulated content viewports, no user accounts, no live requests. Only installed in the dedicated QA job. */
class FlowVisualTest {
    @get:Rule val ui=createComposeRule()


    private class Local(private val id:Int):JoblyTransport {
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
            if(path=="/auth/username/login")return JSONObject().put("access_token","local")
            if(path=="/auth/android-signup"){
                if(body?.field("action")=="confirm")check(requireNotNull(body).field("tokenHash")=="a".repeat(64))
                return JSONObject().put("requested",true).put("access_token","local")
            }
            if(path=="/me")return JSONObject("""{"user":{"role":"TALENT","authUserId":"qa"}}""")
            check(method=="GET")
            val demo=JSONObject("""{"title":"QA Android","description":"Kotlin","id":"demo","location":"Douala","displayName":"QA Android","headline":"Kotlin","jobTitle":"QA Android","companyName":"QA Android"}""")
            return when{
                path.startsWith("/recruitment360/decisions")->JSONObject().put("workspace",JSONObject()
                    .put("application",JSONObject().put("id","demo").put("recruitment360Status",if(id==52)"HIRED" else "INTERVIEW"))
                    .put("recruitment",JSONObject().put("id","r1").put("currentState",if(id==52)"CLOSED" else "INTERVIEW")))
                path.startsWith("/recruitment360/reports")->JSONObject("""{"reviews":[{"status":"APPROVED","reviewText":"QA Android"}]}""")
                path.startsWith("/cv-share/")->JSONObject().put("user",demo).put("profile",demo)
                path.startsWith("/public/recruitment-listing/")->JSONObject("""{"companyName":"QA Android","posts":[{"title":"Kotlin","entries":["JOB-QA"]}],"errata":[],"stage":"CV","city":"Douala","version":1}""")
                path.startsWith("/shared/analytics/")->JSONObject("""{"title":"QA Android","shareExpiresAt":"2027-02-01","payload":{"total":3}}""")
                path.startsWith("/recruiter/discover/")->JSONObject().put("share",demo).put("talents",org.json.JSONArray().put(JSONObject().put("name","QA").put("matchPercent",76)))
                path=="/events/payments/demo/manual"->JSONObject("""{"payment":{"id":"demo","amount":1000,"currency":"XAF","status":"PENDING","createdAt":"2026-12-24"}}""")
                path.startsWith("/jobs?")->JSONObject().put("jobs",org.json.JSONArray())
                path=="/jobs/demo?source=discovery"->JSONObject().put("source","discovery").put("job",demo)
                else->error("Unexpected path")
            }
        }
    }

    @Test fun shared()=render(listOf(56,94,99,112))
    @Test fun access()=render(listOf(60,65,86,93))
    @Test fun identity()=render(listOf(26,81,28))
    @Test fun professional()=render(listOf(51,52,64,80))
    private fun render(ids:List<Int>){
        val folder=File(InstrumentationRegistry.getInstrumentation().targetContext.filesDir,"evidence")
        folder.mkdirs()
        val links=mapOf(56 to "cv/share",94 to "public/recruitment-listing",99 to "recruiter/discover",112 to "shared/analytics")
        val en=InstrumentationRegistry.getArguments().getString("locale")=="en"
        val t=DeskLanguage(en)
        val state=mutableStateOf(0 to 0)
        val session=JoblySession(Local(0))
        runBlocking{session.login("fixture","local")}
        ui.setContent{
            val (id,index)=state.value
            val dark=if(index==0)en else !en
            val density=LocalDensity.current.density
            CompositionLocalProvider(LocalDensity provides Density(density,if(index==0)1f else 1.5f)){
                AlphaDesignTheme(if(dark)"dark" else "light",motion=false){
                    Surface(Modifier.fillMaxSize().testTag("viewport")){
                        key(id,index){
                            val gateway=remember{Local(id)}
                            when(id){
                                in links.keys->SharedDocument(t,gateway){}
                                60,65,86,93->JoblyDesk(remember{JoblySession(gateway)}){}
                                26,81->JoinJobly(t,gateway){}
                                28->NativeRecoveryScreen(remember{object:NativeRecoveryGateway{
                                    override fun clear(){}
                                    override suspend fun request(payload:JSONObject)=NativeRecoveryReply(200,JSONObject().put("message","ok").put("verified",true))
                                }},false,{},{},NativeIdentityPresentation(if(en)"en" else "fr",true))
                                51,52->{
                                    val logged=remember{JoblySession(gateway)}
                                    var ready by remember{mutableStateOf(false)}
                                    LaunchedEffect(logged){logged.login("fixture","local");ready=true}
                                    Column(Modifier.safeDrawingPadding().padding(16.dp)){
                                        if(ready)RecruitmentFile(t,logged,remember{JSONObject().put("id","demo")},{})
                                    }
                                }
                                64,80->Column(Modifier.safeDrawingPadding()){DeskContent(session,t,if(id==64)Desk.PUBLISH else Desk.JOBS,{},{})}
                                else->Unit
                            }
                        }
                    }
                }
            }
        }
        fun click(label:String){ui.onNodeWithText(label).performScrollTo().performClick()}
        fun input(i:Int,value:String){ui.onAllNodes(hasSetTextAction())[i].performScrollTo().performTextReplacement(value)}
        fun checkText(value:String){ui.waitUntil(10000){ui.onAllNodesWithText(value,substring=true).fetchSemanticsNodes().isNotEmpty()}}
        for(index in 0..1)for(id in ids){
            ui.runOnIdle{state.value=id to index}
            ui.waitForIdle()
            when(id){
                in links.keys->{
                    input(0,BuildConfig.JOBLY_BASE_URL+"/"+links.getValue(id)+"/"+"a".repeat(44))
                    click(t("Consulter","View"))
                    checkText("QA Android")
                }
                26,81->{
                    input(0,"test@example.org")
                    ui.onNode(SemanticsMatcher.keyIsDefined(androidx.compose.ui.semantics.SemanticsProperties.ToggleableState)).performScrollTo().performClick()
                    click(t("Recevoir mon code","Send my code"))
                    checkText(t("Vérifier mon adresse","Verify email"))
                    if(id==81){
                        input(0,BuildConfig.JOBLY_BASE_URL+"/auth/callback?type=email&token_hash="+"a".repeat(64))
                        input(1,"JoblyTest2026!")
                        input(2,"JoblyTest2026!")
                        click(t("Vérifier mon adresse","Verify email"))
                        checkText(t("Prénom","First name"))
                    }
                }
                28->{
                    ui.onNodeWithTag("recovery-email").performScrollTo().performTextReplacement("test@example.org")
                    ui.onNodeWithTag("recovery-submit-request").performScrollTo().performSemanticsAction(androidx.compose.ui.semantics.SemanticsActions.OnClick)
                    ui.waitUntil(15000){ui.onAllNodesWithTag("recovery-stage-verify").fetchSemanticsNodes().isNotEmpty()}
                    ui.onNodeWithTag("recovery-code").performScrollTo().performTextReplacement("123456")
                    ui.onNodeWithTag("recovery-submit-verify").performScrollTo().performSemanticsAction(androidx.compose.ui.semantics.SemanticsActions.OnClick)
                    ui.waitUntil(15000){ui.onAllNodesWithTag("recovery-stage-reset").fetchSemanticsNodes().isNotEmpty()}
                    ui.onNodeWithTag("recovery-password").assertExists()
                }
                60,65,86,93->{
                    val button=ui.onAllNodesWithText(if(en)"English" else "Français")
                    if(button.fetchSemanticsNodes().isNotEmpty())button[0].performClick()
                    if(id==93)ui.onNodeWithTag("native/pass").performScrollTo().performClick()
                    else{
                        ui.onNodeWithTag("native/ecosystem").performScrollTo().performClick()
                        if(id!=60)ui.onNodeWithText(if(id==65)t("Établissement","Institution") else t("Partenaire","Partner")).performClick()
                    }
                }
                51,52->{ui.onNodeWithText(t("Consulter le dossier 360","View 360 file")).performClick();checkText(if(id==52)"QA Android" else "INTERVIEW")}
                64->{click(t("Retrouver un paiement","Find a payment"));input(0,"demo");click(t("Consulter","View"));checkText("XAF")}
                80->{input(0,BuildConfig.JOBLY_BASE_URL+"/offre/demo?source=discovery");click(t("Ouvrir l’offre","View job"));checkText("QA Android")}
            }
            ui.waitForIdle()
            if (id==28 && index==0) {
                ui.onNodeWithText(if(en) "Candidates, " else "Chers talents, ", substring = true).assertExists()
            }
            val bitmap=(if(id==60)ui.onNode(isDialog()) else ui.onNodeWithTag("viewport")).captureToImage().asAndroidBitmap()
            val thumb=Bitmap.createScaledBitmap(bitmap,540,540*bitmap.height/bitmap.width,true)
            val name="J-"+id.toString().padStart(3,'0')+"_"+(if(en)"en" else "fr")+"_"+index+".jpg"
            File(folder,name).outputStream().use{check(thumb.compress(Bitmap.CompressFormat.JPEG,90,it))}
            if(thumb!==bitmap)thumb.recycle()
            bitmap.recycle()
        }
        session.close()
    }
}
