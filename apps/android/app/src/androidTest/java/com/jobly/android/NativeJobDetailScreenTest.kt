package com.jobly.android
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.assertIsDisplayed
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.json.JSONObject
import org.json.JSONArray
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
    @Test fun snapshotAndSessionBoundaries(){
        val row=JSONObject().put("id","offer-1").put("source","recruiter").put("title","Ingénieur")
        val snapshot=JSONObject().put("offer",row).put("sections",JSONArray()).put("criteria",JSONArray()).put("facts",JSONArray()).put("truncated",false)
        assertEquals(offer,NativeJobDetailSnapshot.parse(snapshot)?.offer)
        assertNull(NativeJobDetailSnapshot.parse(JSONObject(snapshot.toString()).put("token","forbidden")))
        assertNull(NativeJobDetailSnapshot.parse(JSONObject(snapshot.toString()).put("offer",JSONObject(row.toString()).put("id","../admin"))))
        val nav=AlphaNativeNavigation()
        val route="/jobs/offer-1?source=recruiter"
        assertTrue(nav.sync("owner-1","talent",route,"fr"))
        assertTrue(nav.matchesDetailOwner("owner-1",route))
        assertFalse(nav.matchesDetailOwner("owner-2",route))
        assertFalse(nav.matchesDetailOwner("owner-1","/jobs/offer-1?source=discovery"))
        nav.reset()
        assertFalse(nav.matchesDetailOwner("owner-1",route))
    }
    @Test fun detailFullFallbackIsExplicit(){
        var opened=false
        compose.setContent{AlphaDesignTheme("light"){NativeJobDetailScreen(NativeJobDetailData(offer),"fr",{opened=true},{})}}
        compose.onNodeWithText("Ingénieur").assertIsDisplayed()
        compose.onNodeWithTag("native-job-detail-full").performClick()
        compose.runOnIdle{assertTrue(opened)}
    }
}
