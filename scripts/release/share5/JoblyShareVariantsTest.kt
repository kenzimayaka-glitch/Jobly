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

class JoblyShareVariantsTest {
    @get:Rule val ui=createAndroidComposeRule<ComponentActivity>()
    private val origin=BuildConfig.JOBLY_BASE_URL.trimEnd('/')
    private val pass="EXAMPLE".repeat(6)
    private fun document(id:String,en:Boolean,theme:String,path:String,api:String,json:String){
        val suffix=(if(en)"en" else "fr")+"-"+theme+"-200"
        val t=DeskLanguage(en)
        val refused=t("Lien invalide, expiré ou révoqué.","Invalid, expired or revoked link.")
        val input=origin+path+pass
        assertEquals(api+pass,shareApi(input))
        assertTrue(runCatching{shareApi("https://example.invalid"+path+pass)}.isFailure)
        var calls=0
        val io=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                check(method=="GET" && path==api+pass && bearer.isEmpty() && body==null)
                calls++
                if(calls==2)throw JoblyFailure(404)
                return JSONObject(json)
            }
        }
        ui.setContent{CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density,2f)){AlphaDesignTheme(theme,motion=false){
           androidx.compose.material3.Surface{SharedDocument(t,io,input){}}
        }}}
        ui.waitForIdle()
        assertEquals(0,calls)
        ui.onNodeWithText(t("Consulter","View")).performScrollTo().performClick()
        ui.waitUntil(10000){ui.onAllNodesWithText("Visible sample").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithText("Visible sample").performScrollTo().assertIsDisplayed()
        saveFrame016("J-$id-allowed-$suffix")
        ui.onNode(hasSetTextAction()).performScrollTo().performTextReplacement(input)
        ui.onNodeWithText("Visible sample").assertDoesNotExist()
        ui.onNodeWithText(t("Consulter","View")).performScrollTo().performClick()
        ui.waitUntil(10000){ui.onAllNodesWithText(refused).fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithText("Visible sample").assertDoesNotExist()
        ui.onNodeWithText(refused).performScrollTo().assertIsDisplayed()
        saveFrame016("J-$id-revoked-$suffix")
        assertEquals(2,calls)
    }
    @Test fun j056PrivateResumeFrLight()=document("056",false,"light","/cv/share/","/cv-share/","""{"user":{"displayName":"Visible sample"}}""")
    @Test fun j056PrivateResumeFrDark()=document("056",false,"dark","/cv/share/","/cv-share/","""{"user":{"displayName":"Visible sample"}}""")
    @Test fun j056PrivateResumeEnLight()=document("056",true,"light","/cv/share/","/cv-share/","""{"user":{"displayName":"Visible sample"}}""")
    @Test fun j056PrivateResumeEnDark()=document("056",true,"dark","/cv/share/","/cv-share/","""{"user":{"displayName":"Visible sample"}}""")
    @Test fun j094OfficialListFrLight()=document("094",false,"light","/public/recruitment-listing/","/public/recruitment-listing/","""{"companyName":"Visible sample","posts":[],"errata":[]}""")
    @Test fun j094OfficialListFrDark()=document("094",false,"dark","/public/recruitment-listing/","/public/recruitment-listing/","""{"companyName":"Visible sample","posts":[],"errata":[]}""")
    @Test fun j094OfficialListEnLight()=document("094",true,"light","/public/recruitment-listing/","/public/recruitment-listing/","""{"companyName":"Visible sample","posts":[],"errata":[]}""")
    @Test fun j094OfficialListEnDark()=document("094",true,"dark","/public/recruitment-listing/","/public/recruitment-listing/","""{"companyName":"Visible sample","posts":[],"errata":[]}""")
    @Test fun j099ShortlistFrLight()=document("099",false,"light","/recruiter/discover/","/recruiter/discover/","""{"share":{"jobTitle":"Visible sample"},"talents":[]}""")
    @Test fun j099ShortlistFrDark()=document("099",false,"dark","/recruiter/discover/","/recruiter/discover/","""{"share":{"jobTitle":"Visible sample"},"talents":[]}""")
    @Test fun j099ShortlistEnLight()=document("099",true,"light","/recruiter/discover/","/recruiter/discover/","""{"share":{"jobTitle":"Visible sample"},"talents":[]}""")
    @Test fun j099ShortlistEnDark()=document("099",true,"dark","/recruiter/discover/","/recruiter/discover/","""{"share":{"jobTitle":"Visible sample"},"talents":[]}""")
    @Test fun j112ReportFrLight()=document("112",false,"light","/shared/analytics/","/shared/analytics/","""{"title":"Visible sample","payload":{}}""")
    @Test fun j112ReportFrDark()=document("112",false,"dark","/shared/analytics/","/shared/analytics/","""{"title":"Visible sample","payload":{}}""")
    @Test fun j112ReportEnLight()=document("112",true,"light","/shared/analytics/","/shared/analytics/","""{"title":"Visible sample","payload":{}}""")
    @Test fun j112ReportEnDark()=document("112",true,"dark","/shared/analytics/","/shared/analytics/","""{"title":"Visible sample","payload":{}}""")
}
