package com.jobly.android

import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test

/** J-001. Captured contract shapes with fictitious data only. */
class JoblyPaymentReadbackTest {
    private fun pending()=JSONObject("""{
        "subscription":{"id":"s1","productType":"TALENT","status":"PENDING","plan":"START","requestedPlan":"PRO"},
        "payment":{"id":"p1","subscriptionId":"s1","provider":"SMS_ORANGE","smsMerchantAccount":"QA","currency":"XAF","amount":7200,"status":"PENDING","payerPhone":"600000000"},
        "checkout":{"paymentReference":"p1","provider":"SMS_ORANGE","currency":"XAF","amount":7200,"paymentCode":"TEST","merchantAccount":"QA","payerPhone":"600000000"}
    }""")
    private fun payment()=JSONObject("""{"accepted":true,"matched":true,
        "payment":{"id":"p1","subscriptionId":"s1","status":"SUCCESSFUL","amount":7200,"currency":"XAF",
        "provider":"SMS_ORANGE","smsMerchantAccount":"QA","payerPhone":"600000000"}}""")
    private fun active()=JSONObject("""{"subscription":{"id":"s1","status":"ACTIVE","productType":"TALENT","plan":"PRO","planCode":"PRO"}}""")

    @Test fun successfulPaymentWithoutTheRequestedPlanCannotConfirm(){
        assertTrue(talentPaymentConfirmed(pending(),payment(),active()))
        val revoked=pending().put("checkout",JSONObject.NULL)
        assertEquals("p1",pendingTalentPayment(revoked)?.id)
        assertTrue(runCatching{checkedCheckout(revoked)}.isFailure)
        assertTrue(talentPaymentConfirmed(revoked,payment(),active()))
        assertFalse(talentPaymentConfirmed(revoked,payment(),null))
        for((key,value) in mapOf("subscriptionId" to "s2","status" to "SUCCESSFUL",
                "currency" to "EUR","amount" to 0,"provider" to "UNKNOWN","id" to "invalid/id",
                "smsMerchantAccount" to "","payerPhone" to "")){
            val invalid=pending().put("checkout",JSONObject.NULL)
            invalid.getJSONObject("payment").put(key,value)
            assertNull(key,pendingTalentPayment(invalid))
            assertFalse(key,talentPaymentConfirmed(invalid,payment(),active()))
        }
        for((key,value) in mapOf("id" to "s2","status" to "PENDING","productType" to "RECRUITER",
                "plan" to "START","planCode" to "START")){
            val wrong=active()
            wrong.getJSONObject("subscription").put(key,value)
            assertFalse(key,talentPaymentConfirmed(pending(),payment(),wrong))
        }
        assertFalse(talentPaymentConfirmed(pending(),payment(),null))
    }

    @Test fun differentReceiptOrMissingMatchCannotConfirm(){
        for((key,value) in mapOf("id" to "p2","subscriptionId" to "s2","status" to "PENDING",
                "amount" to 7100,"currency" to "EUR","provider" to "SMS_MTN","smsMerchantAccount" to "OTHER",
                "payerPhone" to "600000001")){
            val wrong=payment()
            wrong.getJSONObject("payment").put(key,value)
            assertFalse(key,talentPaymentConfirmed(pending(),wrong,active()))
            assertFalse(key,talentPaymentConfirmed(pending().put("checkout",JSONObject.NULL),wrong,active()))
        }
        for(key in listOf("accepted","matched")){
            assertFalse(talentPaymentConfirmed(pending(),payment().put(key,false),active()))
            assertFalse(talentPaymentConfirmed(pending(),payment().put(key,"true"),active()))
        }
    }

    @Test fun noRoundingOrSubstitutionWhenReadingAQuote(){
        assertEquals("TEST",checkedCheckout(pending(),7200).field("paymentCode"))
        for(value in listOf(7200.1,"7200",0,-1,4_294_974_496L)){
            val quote=pending()
            quote.getJSONObject("checkout").put("amount",value)
            assertTrue(runCatching{checkedCheckout(quote,7200)}.isFailure)
        }
        for(key in listOf("subscriptionId","smsMerchantAccount","payerPhone")){
            val quote=pending()
            quote.getJSONObject("payment").put(key,"other")
            assertTrue(runCatching{checkedCheckout(quote)}.isFailure)
            assertNull(pendingTalentPayment(quote))
        }
    }
}
