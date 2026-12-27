package com.jobly.android

import androidx.activity.ComponentActivity
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.test.platform.app.InstrumentationRegistry
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import kotlinx.coroutines.delay
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class JoblySpacesTest {
    @get:Rule val ui = createAndroidComposeRule<ComponentActivity>()
    private val fr = DeskLanguage(false)
    private fun frame(id:String) { ui.waitForIdle(); saveFrame016(id) }
    private fun click(label:String) { ui.onNodeWithText(label).performScrollTo().performClick() }
    private fun fill(tag:String,value:String) { ui.onNodeWithTag(tag).performScrollTo().performTextReplacement(value) }
    private fun tap(tag:String) { ui.onNodeWithTag(tag).performScrollTo().assertIsEnabled().performClick() }
    private fun see(label:String) { ui.waitUntil(12000){ ui.onAllNodesWithText(label).fetchSemanticsNodes().isNotEmpty() } }
    private fun tag(value:String) { ui.waitUntil(12000){ui.onAllNodesWithTag(value).fetchSemanticsNodes().isNotEmpty()} }

    private class ReadOnly(val role:String):JoblyTransport {
        var attempts=0
        val requests=java.util.concurrent.CopyOnWriteArrayList<String>()
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
            if(path=="/auth/username/login" && ++attempts==1)throw JoblyFailure(401)
            if(path=="/auth/username/login")return JSONObject().put("access_token","test")
            check(method=="GET" && bearer=="test")
            requests.add(path)
            if(path=="/partner/native-referral?view=/partner/payment&page=1")return JSONObject("""{"route":"/partner/payment","history":[],"totals":{"payable":0,"pending":0,"paid":0},"page":1,"hasNext":false,"hasPrevious":false}""")
            val response=JSONObject().put("user",JSONObject().put("authUserId","u1").put("role",role).put("firstName","QA"))
            for(name in listOf("jobs","events","communities","items","programs","topMatches","goals","recruitments","applications","reports","promoCodes","submissions","configs","opportunities","talents","tickets","devices","notifications","accounts","workspaces","layers","expenses","messages","roadmap","experiences","commissions","skills","education","gap"))
                response.put(name,org.json.JSONArray())
            return response.put("publicDiscoverable",false).put("profile",JSONObject()).put("readiness",70)
        }
    }

    private fun dialog(suffix:String){
        ui.waitForIdle()
        val image=ui.onNode(isDialog()).captureToImage().asAndroidBitmap()
        val dir=java.io.File(InstrumentationRegistry.getInstrumentation().targetContext.filesDir,"screens016").apply{mkdirs()}
        java.io.File(dir,"J-060-dialog-$suffix.jpg").outputStream().use{
            check(image.compress(android.graphics.Bitmap.CompressFormat.JPEG,92,it))
        }
    }
    @Test fun frenchLightPicker()=picker(false,"light")
    @Test fun frenchDarkPicker()=picker(false,"dark")
    @Test fun englishLightPicker()=picker(true,"light")
    @Test fun englishDarkPicker()=picker(true,"dark")

    private fun picker(en:Boolean,theme:String){
        val net=ReadOnly("talent")
        val session=JoblySession(net)
        val t=DeskLanguage(en)
        val suffix=(if(en)"en" else "fr")+"-"+theme+"-200"
        ui.setContent{
            CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density,2f)){
                AlphaDesignTheme(theme,motion=false){JoblyDesk(session){}}
            }
        }
        val language=t("Français","English")
        if(ui.onAllNodesWithText(language).fetchSemanticsNodes().isNotEmpty())click(language)
        tap("native/ecosystem")
        see(t("Établissement","Institution"))
        for(label in listOf("Talent",t("Recruteur","Recruiter"),t("Partenaire","Partner"),t("Établissement","Institution"),t("Selon mon compte","Use my account role"))){
            ui.onNodeWithText(label).assertIsDisplayed().assertHasClickAction()
        }
        dialog(suffix)
        ui.onNodeWithText(t("Fermer","Close")).performClick()
        ui.onNode(isDialog()).assertDoesNotExist()
        assertEquals(0,net.attempts)
    }
    @Test fun frenchLight()=login(false,"light")
    @Test fun frenchDark()=login(false,"dark")
    @Test fun englishLight()=login(true,"light")
    @Test fun englishDark()=login(true,"dark")

    private fun login(en:Boolean,theme:String){
        val net=ReadOnly("talent")
        val session=JoblySession(net)
        val t=DeskLanguage(en)
        val suffix=(if(en)"en" else "fr")+"-"+theme+"-200"
        ui.setContent{
            CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density,2f)){
                AlphaDesignTheme(theme,motion=false){JoblyDesk(session){}}
            }
        }
        val language=t("Français","English")
        if(ui.onAllNodesWithText(language).fetchSemanticsNodes().isNotEmpty())click(language)
        fun back(){
            ui.runOnIdle{ui.activity.onBackPressedDispatcher.onBackPressed()}
            tag("desk-user")
        }
        for((id,path) in listOf("075" to "/legal/privacy","058" to "/decouvrir-jobly","059" to "/download")){
            tap("native"+path)
            see(nativePublicDocument(path,en).title)
            frame("J-$id-"+suffix)
            back()
        }
        tap("native/pass")
        see(t("Code du pass","Pass code"))
        ui.onNodeWithText(t("Consulter","View")).assertIsNotEnabled()
        frame("J-093-input-"+suffix)
        back()
        for((id,label) in listOf("065" to t("Établissement","Institution"),"086" to t("Partenaire","Partner"))){
            tap("terms-accept")
            tap("native/ecosystem")
            see(label)
            if(id=="065")dialog(suffix)
            ui.onNodeWithText(label).performClick()
            ui.onNodeWithTag("native/ecosystem").performScrollTo().assertTextContains(label)
            frame("J-$id-"+suffix)
            ui.onNodeWithTag("terms-accept").assertIsNotSelected()
        }
        assertNull(session.termsReceipt)
        assertEquals(0,net.attempts)
    }
}
