package com.jobly.android
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.assertIsDisplayed
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeJobDetailScreenTest {
    @get:Rule val compose=createComposeRule()
    private val offer=NativeJobsOffer("offer-1","recruiter","Ingénieur",match=null)
    @Test fun routeAndPresentationBounds(){
        val data=NativeJobDetailData(offer,sections=listOf(NativeJobDetailSection("missions","Missions","bullets",listOf("Construire"))))
        assertTrue(NativeJobDetailContract.valid(data))
        assertFalse(NativeJobDetailContract.valid(data.copy(offer=offer.copy(id="../admin"))))
        assertFalse(NativeJobDetailContract.valid(data.copy(sections=listOf(NativeJobDetailSection("x","X","html",listOf("bad"))))))
    }
    @Test fun detailFullFallbackIsExplicit(){
        var opened=false
        compose.setContent{AlphaDesignTheme("light"){NativeJobDetailScreen(NativeJobDetailData(offer),"fr",{opened=true},{})}}
        compose.onNodeWithText("Ingénieur").assertIsDisplayed()
        compose.onNodeWithTag("native-job-detail-full").performClick()
        compose.runOnIdle{assertTrue(opened)}
    }
}
