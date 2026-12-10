package com.jobly.android
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performClick
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeJobsScreenTest {
    @get:Rule val compose=createComposeRule()
    private val a=NativeJobsOffer("abc-1","discovery","Ingénieur","Société",contract="CDI",match=72,expired=false,saved=true)
    private val b=NativeJobsOffer("abc-1","recruiter","Stage",contract="Stage",match=null,expired=null)
    @Test fun filtersRetainSourceIdentityAndNeverInventAvailability(){
        val rows=listOf(a,b,a,a.copy(id="../admin"))
        assertEquals(listOf(a,b),NativeJobsContract.filter(rows,"",NativeJobsFilter.ALL))
        assertEquals(listOf(a),NativeJobsContract.filter(rows,"",NativeJobsFilter.ACTIVE))
        assertEquals(listOf(a),NativeJobsContract.filter(rows,"société",NativeJobsFilter.MATCH))
        assertEquals(listOf(b),NativeJobsContract.filter(rows,"",NativeJobsFilter.STAGE))
        assertEquals(listOf(a),NativeJobsContract.filter(rows,"",NativeJobsFilter.SAVED))
        assertNull(NativeJobsContract.route(a.copy(source="admin")))
    }
    @Test fun catalogOpensExactExistingDetailRoute(){
        val actions=mutableListOf<String>()
        compose.setContent{AlphaDesignTheme("light"){
            NativeJobsScreen(NativeJobsData(listOf(a),total=1),"fr",{actions.add(it)},{},{})
        }}
        compose.onNodeWithText("Voir l’offre").performScrollTo().performClick()
        compose.runOnIdle{assertEquals(listOf("/jobs/abc-1?source=discovery"),actions)}
    }
    @Test fun copyComplete(){for(lang in listOf("fr","en","ar","pt","es","sw"))for(key in NativeJobsCopy.keys)assertTrue(NativeJobsCopy.text(key,lang)!=key)}
}
