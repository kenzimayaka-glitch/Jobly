package com.jobly.android

import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test

class MobilityDeskContractTest {
    @Test fun providerScope(){
        fun profile(type:String,kyc:String="VERIFIED")=JSONObject().put("provider",JSONObject()
            .put("status","ACTIVE").put("providerType",type).put("kycStatus",kyc))
        assertTrue(providerTargets(profile("FINANCE","PENDING")).isEmpty())
        assertEquals(listOf(Desk.FOLDERS,Desk.FUND,Desk.STATS),providerTargets(profile("FINANCE")))
        assertEquals(listOf(Desk.DEMAND,Desk.HOUSING,Desk.STATS),providerTargets(profile("HOUSING")))
        assertEquals(listOf(Desk.TRIPS,Desk.CHECKS,Desk.STATS),providerTargets(profile("TRANSPORT")))
    }
    @Test fun evidenceIsScoped(){
        assertEquals("/mobility/partner/evidence?assignment=ref-12&slot=2",evidencePath("ref-12",2))
        assertTrue(runCatching{evidencePath("other/invalid",1)}.isFailure)
        assertTrue(runCatching{evidencePath("ref",4)}.isFailure)
    }
    @Test fun housingDoesNotRoundOrInventPrices(){
        assertEquals(75000,housingNumber("75000.00",999999999))
        assertSame(JSONObject.NULL,housingNumber("",999999999))
        for(value in listOf("0.7","-1","1000000"))assertTrue(runCatching{housingNumber(value,999999)}.isFailure)
    }
    @Test fun rejectGpsNoiseImpossibleJumpsAndBackgroundGaps(){
        assertEquals(30f,trackedMeters(30f,4f,8f),0f)
        assertEquals(0f,trackedMeters(9f,15f,8f),0f)
        assertEquals(0f,trackedMeters(900f,4f,1f),0f)
        assertEquals(0f,trackedMeters(200f,4f,120f),0f)
        assertEquals(0f,trackedMeters(Float.NaN,4f,3f),0f)
    }
    @Test fun onlyUsablePassIsShown(){
        val code="JOBLY-MOB-"+"a".repeat(32)
        fun pass(n:Double)=JSONObject().put("pass",JSONObject().put("passCode",code).put("passUsages",n))
        assertNull(mobilityPass(pass(0.0)))
        assertNull(mobilityPass(pass(1.5)))
        assertEquals(code to 2,mobilityPass(pass(2.0)))
    }
}
