package com.jobly.android
import org.json.JSONObject
import org.json.JSONArray
import org.junit.Assert.*
import org.junit.Test

class RecruiterOfferTest {
    private fun row()=JSONObject().put("id","post_1").put("company","QA").put("title","Manager")
        .put("location","Douala").put("status","published").put("applications",0)
    private fun parse(vararg rows:JSONObject)=RecruiterOffer.parse(JSONObject().put("offers", JSONArray(rows.toList())))
    @Test fun unknownIsDistinctFromZero(){
        val result=requireNotNull(parse(row())).single()
        assertNull(result.views)
        assertEquals(0L,result.applications?:-1L)
    }
    @Test fun rejectAmbiguousOrUnsafeData(){
        assertNull(parse(row(),row()))
        assertNull(parse(row().put("views",-1)))
        assertNull(parse(row().put("views","8")))
        assertNull(parse(row().put("id","../admin")))
    }
}
