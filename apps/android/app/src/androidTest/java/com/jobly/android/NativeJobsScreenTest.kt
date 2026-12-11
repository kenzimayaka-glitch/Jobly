package com.jobly.android
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performScrollToIndex
import androidx.compose.ui.test.onNodeWithTag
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
        compose.onNodeWithTag("native-jobs-list").performScrollToIndex(2)
        compose.onNodeWithText("Voir l’offre").performClick()
        compose.runOnIdle{assertEquals(listOf("/jobs/abc-1?source=discovery"),actions)}
    }
    @Test fun snapshotRejectsInjectedFieldsAndDuplicateRoutes(){
        val good=org.json.JSONObject("""{"offers":[{"id":"abc-1","source":"discovery","title":"A","match":null,"expired":false,"saved":null}],"total":0,"loading":false,"error":false,"hasMore":false,"truncated":false,"favoritesReady":false}""")
        assertEquals(0,NativeJobsSnapshot.parse(good)?.total)
        assertNull(NativeJobsSnapshot.parse(org.json.JSONObject(good.toString()).put("token","fixture")))
        val invalid=org.json.JSONObject(good.toString());invalid.getJSONArray("offers").getJSONObject(0).put("id","../admin")
        assertNull(NativeJobsSnapshot.parse(invalid))
        val duplicate=org.json.JSONObject(good.toString());duplicate.getJSONArray("offers").put(duplicate.getJSONArray("offers").getJSONObject(0))
        assertNull(NativeJobsSnapshot.parse(duplicate))
    }
    @Test fun basketFilterAndStateAreExplicit(){
        val selected=a.copy(inBasket=true,canBasket=true)
        assertEquals(listOf(selected),NativeJobsContract.filter(listOf(selected,b),"",NativeJobsFilter.BASKET))
        assertEquals(emptyList<NativeJobsOffer>(),NativeJobsContract.filter(listOf(a,b),"",NativeJobsFilter.BASKET))
    }
    @Test fun basketButtonOpensNativeFilteredListWithoutInvokingFallback(){
        var fallback=0
        compose.setContent{AlphaDesignTheme("light"){NativeJobsScreen(NativeJobsData(listOf(a.copy(inBasket=true),b),total=2,basketCount=1),"fr",{},{},{fallback++})}}
        compose.onNodeWithTag("native-jobs-basket").performClick()
        compose.onNodeWithTag("native-jobs-list").performScrollToIndex(2)
        compose.onNodeWithText("Ingénieur").assertExists()
        compose.onNodeWithText("Stage").assertDoesNotExist()
        compose.runOnIdle{assertEquals(0,fallback)}
    }
    @Test fun copyComplete(){for(lang in listOf("fr","en","ar","pt","es","sw"))for(key in NativeJobsCopy.keys)assertTrue(NativeJobsCopy.text(key,lang)!=key)}
}
