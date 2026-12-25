package com.jobly.android

import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import java.util.UUID

class DeskRenewalTest {
    private fun order()=JSONObject("""{"payment":{"id":"p1","amount":100,"currency":"XAF","status":"PENDING","provider":"SMS_MTN"},
        "subscription":{"productType":"TALENT","status":"PENDING"},
        "checkout":{"provider":"SMS_MTN","paymentCode":"0123","merchantAccount":"TEST","paymentReference":"p1","currency":"XAF","amount":100}}""")
    @Test fun quoteProviderAndPaymentMustMatch(){
        assertEquals("0123",checkedCheckout(order(),100).field("paymentCode"))
        for((k,v) in mapOf("provider" to "SMS_ORANGE","currency" to "EUR","paymentReference" to "p2","merchantAccount" to "")){
            val changed=order()
            changed.getJSONObject("checkout").put(k,v)
            assertTrue(runCatching{checkedCheckout(changed)}.isFailure)
        }
        assertTrue(runCatching{checkedCheckout(order(),101)}.isFailure)
    }
    @Test fun merchantAndWorkspaceAreSearchable(){
        val lang=DeskLanguage(false)
        val merchant=JSONObject().put("provider","SMS_MTN").put("merchantAccount","123456").put("status","ACTIVE")
        assertTrue(matchesDeskRow(Desk.SMS,merchant,"345","ACTIVE",lang))
        assertFalse(matchesDeskRow(Desk.SMS,merchant,"345","INACTIVE",lang))
        assertTrue(matchesDeskRow(Desk.SPACES,JSONObject().put("code","abc-92"),"abc-92","",lang))
    }
    @Test fun resumeDistanceByOwnerAndAssignment(){
        val app=InstrumentationRegistry.getInstrumentation().targetContext
        val id=UUID.randomUUID().toString()
        val trip=TripProgress(app,"first",id)
        try{
            trip.store(127f)
            assertEquals(127f,TripProgress(app,"first",id).read(),0f)
            assertEquals(0f,TripProgress(app,"second",id).read(),0f)
            assertEquals(0f,TripProgress(app,"first",id+"x").read(),0f)
        }finally{trip.clear()}
        assertEquals(0f,trip.read(),0f)
    }
}
