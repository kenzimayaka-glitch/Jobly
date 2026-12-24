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
class ExtraVisualTest {
    @get:Rule val ui=createComposeRule()

    private class DetailData(val role:String):JoblyTransport{
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
            if(path=="/auth/username/login")return JSONObject().put("access_token","fixture")
            check(method=="GET" && bearer=="fixture")
            val row=JSONObject("""{"id":"demo","userId":"demo","title":"Jobly QA","source":"discovery","name":"Jobly QA","label":"Jobly QA","organizationName":"Jobly QA","job":{"title":"Jobly QA","companyName":"Studio"},"companyName":"Studio","city":"Douala","location":"Douala","country":"CM","description":"Android • Kotlin • Compose","status":"PREPARED","letterText":"Candidature de démonstration","views":0,"publicDiscoverable":true,"headline":"Développement Android","enabled":true}""")
            val r=JSONObject().put("user",JSONObject().put("authUserId","demo").put("role",role).put("firstName","QA"))
                .put("profile",row).put("account",row).put("source","discovery").put("job",row).put("event",row)
                .put("context",JSONObject().put("principal","ADMIN_MASTER").put("selectedAccountId","demo").put("writeAsPartner",false))
            for(key in listOf("accounts","workspaces","applications","communities","jobs","talents","events"))r.put(key,org.json.JSONArray().put(row))
            for(key in listOf("skills","experiences","posts"))r.put(key,org.json.JSONArray())
            if(path=="/applications/demo/submit")return r.put("application",row).put("recipient","qa@example.invalid").put("subject","Jobly QA")
            return r
        }
    }

    @Test fun publicPages()=render("public",listOf(25,27,58,59,74,75,76,84))
    @Test fun talent()=render("talent",listOf(24,53,57,61,72))
    @Test fun recruiter()=render("recruiter",listOf(100,110))
    @Test fun admin()=render("admin",listOf(3,18))

    private fun render(role:String,ids:List<Int>){
        val folder=File(InstrumentationRegistry.getInstrumentation().targetContext.filesDir,"evidence")
        folder.mkdirs()
        val session=JoblySession(DetailData(role))
        if(role!="public")runBlocking{session.login("fixture","local")}
        val map=mapOf(3 to Desk.ACCOUNTS,18 to Desk.SPACES,24 to Desk.FILES,53 to Desk.GROUPS,61 to Desk.EVENTS,72 to Desk.JOBS,100 to Desk.OFFERS,110 to Desk.PEOPLE)
        val docs=mapOf(58 to "/decouvrir-jobly",59 to "/download",75 to "/legal/privacy",76 to "/legal/terms")
        val en=InstrumentationRegistry.getArguments().getString("locale")=="en"
        val t=DeskLanguage(en)
        val language=NativeIdentityPresentation(if(en)"en" else "fr",true)
        val state=mutableStateOf(ids.first() to 0)
        ui.setContent{
            val (id,index)=state.value
            val dark=if(index==0)en else !en
            val density=LocalDensity.current.density
            CompositionLocalProvider(LocalDensity provides Density(density,if(index==0)1f else 1.5f)){
                AlphaDesignTheme(if(dark)"dark" else "light",motion=false){
                    Surface(Modifier.fillMaxSize().testTag("viewport")){
                        key(id,index){
                            when(id){
                                84->JoblyDesk(session){}
                                74->JoinJobly(t){}
                                25->NativeActivationScreen(remember{NativeActivationApi("https://jobly.test")},false,{},{},language)
                                27->NativeRecoveryScreen(remember{NativeRecoveryApi("https://jobly.test")},false,{},{},language)
                                57->DirectTalent(session,t,Desk.allowed(role),{},{},{},{})
                                in docs.keys->NativePublicPage(docs.getValue(id),{},english=en)
                                else->Column(Modifier.safeDrawingPadding()){DeskContent(session,t,map.getValue(id),{},{})}
                            }
                        }
                    }
                }
            }
        }
        for(index in 0..1)for(id in ids){
            ui.runOnIdle{state.value=id to index}
            if(id in map){
                val item=ui.onNodeWithText("Jobly QA")
                ui.waitUntil(10000){ui.onAllNodesWithText("Jobly QA").fetchSemanticsNodes().isNotEmpty()}
                item.performScrollTo().performClick()
                ui.onNodeWithText(if(en)"Back to list" else "Retour à la liste").assertExists()
                if(id==24)ui.onNodeWithText(if(en)"Review application" else "Relire le dossier").performScrollTo().performClick()
            }
            if(id==84){
                val button=ui.onAllNodesWithText(if(en)"English" else "Français")
                if(button.fetchSemanticsNodes().isNotEmpty())button[0].performClick()
            }
            ui.waitForIdle()
            if ((id==25 || id==27) && index==0) {
                ui.onNodeWithText(if(en) "Candidates, " else "Chers talents, ", substring = true).assertExists()
            }
            val bitmap=ui.onNodeWithTag("viewport").captureToImage().asAndroidBitmap()
            val thumb=Bitmap.createScaledBitmap(bitmap,540,540*bitmap.height/bitmap.width,true)
            val name="J-"+id.toString().padStart(3,'0')+"_"+(if(en)"en" else "fr")+"_"+index+".jpg"
            File(folder,name).outputStream().use{check(thumb.compress(Bitmap.CompressFormat.JPEG,90,it))}
            if(thumb!==bitmap)thumb.recycle()
            bitmap.recycle()
        }
        session.close()
    }
}
