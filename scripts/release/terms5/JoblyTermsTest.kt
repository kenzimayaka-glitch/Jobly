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

class JoblyTermsTest {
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
        val submit=t("Se connecter","Sign in")
        val action=ui.onNodeWithText(submit)
        frame("J-084-header-"+suffix)
        fill("desk-user","fixture")
        fill("desk-password","local")
        action.assertIsNotEnabled()
        ui.onNodeWithTag("terms-document").assertTextContains(t("En continuant vous acceptez les conditions générales d'utilisation","By continuing you accept the terms of use"))
            .performScrollTo().assertHasClickAction().assertHeightIsAtLeast(48.dp).performClick()
        see(nativePublicDocument("/legal/terms",en).title)
        frame("J-076-document-"+suffix)
        ui.runOnIdle{ui.activity.onBackPressedDispatcher.onBackPressed()}
        tag("desk-user")
        ui.onNodeWithTag("desk-user").assertTextContains("fixture")
        ui.onNodeWithTag("terms-accept").assertIsNotSelected()
        tap("terms-accept")
        action.assertIsNotEnabled()
        tap("terms-decline")
        ui.onNodeWithTag("terms-accept").assertIsNotSelected()
        fill("desk-password","local")
        action.performScrollTo().assertIsNotEnabled()
        frame("J-084-refused-"+suffix)
        assertNull(session.termsReceipt)
        assertEquals(0,net.attempts)
        tap("terms-accept")
        click(submit)
        see(t.error(JoblyFailure(401)))
        assertNull(session.termsReceipt)
        ui.onNodeWithTag("terms-accept").assertIsNotSelected()
        fill("desk-password","local")
        val before=System.currentTimeMillis()
        tap("terms-accept")
        action.performScrollTo().assertIsEnabled()
        frame("J-084-accepted-"+suffix)
        click(submit)
        tag("native-talent-direct")
        ui.runOnIdle{
            val receipt=requireNotNull(session.termsReceipt)
            assertEquals(if(en)"en" else "fr",receipt.language)
            assertEquals(TermsReceipt.revision(en),receipt.revision)
            assertTrue(receipt.acceptedAtMillis in before..System.currentTimeMillis())
            assertEquals(2,net.attempts)
            session.close()
            assertNull(session.termsReceipt)
        }
    }

    @Test fun signup(){
        var calls=0
        val io=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                check(path=="/auth/android-signup")
                return when(++calls){
                    1->JSONObject().put("requested",true)
                    2->throw JoblyFailure(403)
                    else->JSONObject().put("access_token","fixture")
                }
            }
        }
        ui.setContent{AlphaDesignTheme("light",motion=true){JoinJobly(fr,io){}}}
        fill("native-signup-email","qa@example.test")
        tap("native-signup-consent")
        tap("terms-document")
        see(nativePublicDocument("/legal/terms",false).title)
        ui.runOnIdle{ui.activity.onBackPressedDispatcher.onBackPressed()}
        tag("native-signup-email")
        tap("terms-decline")
        ui.onNodeWithText("Recevoir mon code").assertIsNotEnabled()
        assertEquals(0,calls)
        tap("terms-accept")
        fill("native-signup-email","other@example.test")
        ui.onNodeWithTag("terms-accept").assertIsNotSelected()
        ui.onNodeWithTag("native-signup-consent").assertIsOff()
        tap("terms-accept")
        tap("native-signup-consent")
        click("Recevoir mon code")
        tag("native-signup-proof")
        fun verify(){
            val edits=ui.onAllNodes(hasSetTextAction())
            listOf("123456","Example-307","Example-307").forEachIndexed{i,v->edits[i].performScrollTo().performTextReplacement(v)}
            click("Vérifier mon adresse")
        }
        verify()
        see(fr.error(JoblyFailure(403)))
        ui.onNodeWithTag("signup-success").assertDoesNotExist()
        frame("J-026-refused")
        verify()
        tag("signup-success")
        ui.onNodeWithTag("signup-success").assertIsDisplayed()
        frame("J-081-verified-after-refusal")
        assertEquals(3,calls)
    }

    @Test fun frenchLightJoin()=join(false,"light")
    @Test fun frenchDarkJoin()=join(false,"dark")
    @Test fun englishLightJoin()=join(true,"light")
    @Test fun englishDarkJoin()=join(true,"dark")
    private fun join(en:Boolean,theme:String){
        val t=DeskLanguage(en)
        val suffix=(if(en)"en" else "fr")+"-"+theme+"-200"
        var calls=0
        val io=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                check(path=="/auth/android-signup")
                return when(++calls){
                    1->JSONObject().put("requested",true)
                    2->throw JoblyFailure(403)
                    else->JSONObject().put("access_token","fixture")
                }
            }
        }
        ui.setContent{
            CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density,2f)){
                AlphaDesignTheme(theme,motion=true){JoinJobly(t,io){}}
            }
        }
        frame("J-074-start-"+suffix)
        fill("native-signup-email","qa@example.test")
        tap("native-signup-consent")
        tap("terms-document")
        see(nativePublicDocument("/legal/terms",en).title)
        ui.runOnIdle{ui.activity.onBackPressedDispatcher.onBackPressed()}
        tag("native-signup-email")
        tap("terms-decline")
        ui.onNodeWithText(t("Recevoir mon code","Send my code")).assertIsNotEnabled()
        frame("J-074-decline-"+suffix)
        assertEquals(0,calls)
        tap("terms-accept")
        fill("native-signup-email","other@example.test")
        ui.onNodeWithTag("terms-accept").assertIsNotSelected()
        ui.onNodeWithTag("native-signup-consent").assertIsOff()
        tap("terms-accept")
        tap("native-signup-consent")
        click(t("Recevoir mon code","Send my code"))
        tag("native-signup-proof")
        fun verify(){
            val edits=ui.onAllNodes(hasSetTextAction())
            listOf("123456","Example-307","Example-307").forEachIndexed{i,v->edits[i].performScrollTo().performTextReplacement(v)}
            click(t("Vérifier mon adresse","Verify email"))
        }
        verify()
        see(t.error(JoblyFailure(403)))
        ui.onNodeWithTag("signup-success").assertDoesNotExist()
        frame("J-026-refused-"+suffix)
        verify()
        tag("signup-success")
        ui.onNodeWithTag("signup-success").performScrollTo().assertIsDisplayed()
        frame("J-081-verified-after-refusal-"+suffix)
        assertEquals(3,calls)
    }

    @Test fun orbit()=progress(true)
    @Test fun staticProof()=progress(false)
    private fun progress(animated:Boolean){
        val name=if(animated)"orbit" else "snap"
        ui.mainClock.autoAdvance=false
        try{
            ui.setContent{AlphaDesignTheme("dark",motion=animated){androidx.compose.material3.Surface{
                NativeOtpSuccess(animated,androidx.compose.ui.Modifier.testTag("ring"))
            }}}
            fun pixels(ms:Long):android.graphics.Bitmap{
                ui.mainClock.advanceTimeBy(ms)
                ui.waitForIdle()
                saveFrame016("J-026-"+name+"-"+ms)
                return ui.onNodeWithTag("ring").captureToImage().asAndroidBitmap()
            }
            val early=pixels(64)
            val mid=pixels(240)
            val end=pixels(480)
            assertEquals(!animated,early.sameAs(mid))
            assertEquals(!animated,mid.sameAs(end))
        }finally{ui.mainClock.autoAdvance=true}
    }

    @Test fun portraits(){
        val bitmap=InstrumentationRegistry.getInstrumentation().context.assets.open("qa-portrait.png").use{
            android.graphics.BitmapFactory.decodeStream(it).asImageBitmap()
        }
        val data=NativeTalentHomeData(firstName="Sam",portrait=bitmap,cutout=true,completion=76,offers=8,applications=3)
        val version=mutableStateOf(-1)
        ui.setContent{
            val i=version.value
            if(i>=0)androidx.compose.runtime.key(i){
                val large=i>=4
                val locale=if(i%4>=2)"en" else "fr"
                CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density,if(large)2f else 1f)){
                    AlphaDesignTheme(if(i%2==0)"light" else "dark",motion=false){
                        NativeTalentHomeScreen(data,locale,{},{},{},motion=false)
                    }
                }
            }
        }
        for(i in 0..7){
            ui.runOnIdle{version.value=i}
            val en=i%4>=2
            val image=ui.onNodeWithContentDescription(if(en)"Your profile portrait" else "Votre portrait de profil")
            ui.waitForIdle()
            if(!image.isDisplayed())image.performScrollTo()
            image.assertIsDisplayed()
            val bounds=image.fetchSemanticsNode().boundsInRoot
            assertTrue(bounds.right>ui.onRoot().fetchSemanticsNode().boundsInRoot.width*.75f)
            frame("J-057-portrait-"+(if(en)"en" else "fr")+"-"+(if(i%2==0)"light" else "dark")+"-"+(if(i>=4)"200" else "100"))
        }
    }
}
