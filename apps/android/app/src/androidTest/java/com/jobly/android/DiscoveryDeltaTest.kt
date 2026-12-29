package com.jobly.android

import android.graphics.Bitmap
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class DiscoveryDeltaTest {
    @get:Rule val ui=createComposeRule()
    @Test fun mask(){
        val image=Bitmap.createBitmap(96,128,Bitmap.Config.ARGB_8888)
        assertTrue(image.hasAlpha())
        assertFalse(usablePortraitMask(image))
        image.eraseColor(0xff185bab.toInt())
        assertTrue(image.hasAlpha())
        assertFalse(usablePortraitMask(image))
        image.setPixel(0,0,0)
        assertFalse(usablePortraitMask(image))
        for(y in 0 until 128)for(x in 0..11)image.setPixel(x,y,0)
        val copy=image.copy(Bitmap.Config.ARGB_8888,false)
        assertTrue(usablePortraitMask(image))
        assertTrue(image.sameAs(copy))
    }

    @Test fun catalogue(){
        val item=JSONObject("""{"title":"Recrutement : <strong>Acheteur</strong>","remoteMode":"PARTIAL","location":"Douala","description":"Négocier","normalizedContent":{"sections":{"missions":["Négocier","Négocier"],"education":["Licence"]}}}""")
        assertEquals("Acheteur",offerHeadline(item,item))
        val parts=offerParts(item,"Acheteur")
        assertEquals(listOf("Négocier"),parts["missions"])
        assertNull(parts["description"])
        assertEquals("Remote",offerMode("YES",DeskLanguage(true)))
        assertEquals("",offerMode("UNKNOWN",DeskLanguage(false)))
        assertEquals("في مقر العمل",offerMode("NO",DeskLanguage(false,true)))
        var chose by mutableStateOf(false)
        ui.setContent{ AlphaDesignTheme("dark",false){
            Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())){
                val t=DeskLanguage(false)
                if(!chose)TalentResultRow(Desk.JOBS,item,offerHeadline(item,item),"Douala",t){chose=true}
                else TalentOfferContent(item,item,t,"discovery",false){false}
            }
        }}
        ui.onNodeWithText("Acheteur").performClick()
        ui.onNodeWithText("Douala · Hybride").performScrollTo().assertIsDisplayed()
        ui.onNodeWithText("Négocier").performScrollTo().assertIsDisplayed()
        ui.onNodeWithTag("offer-section-education").performScrollTo().performClick()
        ui.onNodeWithText("Licence").performScrollTo().assertIsDisplayed()
    }

    @Test fun employer(){
        val draft=JSONObject("""{"id":"synthetic","title":"Responsable achats","received":0,"views":96}""")
        var opens=0
        var rtl by mutableStateOf(false)
        ui.setContent{
            CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density,2f),
                LocalLayoutDirection provides if(rtl)LayoutDirection.Rtl else LayoutDirection.Ltr){
                AlphaDesignTheme(if(rtl)"dark" else "light",false){
                    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())){
                        RecruiterOpening(draft,DeskLanguage(false,rtl),"Douala"){opens++}
                    }
                }
            }
        }
        fun checkLine(field:String,value:String){
            val node=ui.onNodeWithTag("offer-count-"+field,useUnmergedTree=true)
            node.performScrollTo().assertIsDisplayed().assertTextEquals(value)
        }
        checkLine("views","Vues · 96")
        checkLine("received","Candidatures · 0")
        checkLine("openedCount","Ouvertures enregistrées · Indisponible")
        ui.onNodeWithTag("recruiter-opening").performClick()
        ui.runOnIdle{assertEquals(1,opens);rtl=true}
        checkLine("received","طلبات التوظيف · 0")
        checkLine("openedCount","الطلبات المفتوحة · غير متاح")
    }
}
