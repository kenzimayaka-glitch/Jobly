package com.jobly.android
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeTalentSnapshotTest {
    @Test fun nullableMetricsAndAllowedOffers(){
        val good=JSONObject("""{"firstName":"Test","offers":0,"applications":null,"completion":40,"recommendations":[{"id":"abc","source":"discovery","title":"Test","match":70}]}""")
        val data=requireNotNull(NativeTalentSnapshot.parse(good))
        assertEquals(0,data.offers)
        assertNull(data.applications)
        assertEquals("/jobs/abc?source=discovery",NativeTalentHomeContract.offerRoute(data.recommendations!!.first()))
        for(raw in listOf("""{"offers":-1}""","""{"completion":101}""","""{"offers":0.5}""","""{"access_token":"secret"}""","""{"recommendations":[{"id":"../admin","source":"discovery","title":"Test"}]}"""))assertNull(NativeTalentSnapshot.parse(JSONObject(raw)))
    }
}
