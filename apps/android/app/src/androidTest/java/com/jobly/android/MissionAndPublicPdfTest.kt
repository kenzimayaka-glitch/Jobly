package com.jobly.android

import org.junit.Assert.*
import org.junit.Test

class MissionAndPublicPdfTest {
    @Test fun transitionsRequirePriorAcceptance(){
        assertFalse("COMPLETE" in availableMissionActions("PROPOSED"))
        assertEquals("COMPLETED",availableMissionActions("ACCEPTED")["COMPLETE"])
        assertEquals("ACCEPTED",availableMissionActions("DEFERRED")["ACCEPT"])
        assertFalse("DEFER" in availableMissionActions("DEFERRED"))
        for(state in listOf("COMPLETED","ABANDONED","UNKNOWN"))assertTrue(availableMissionActions(state).isEmpty())
    }
    @Test fun pdfDownloadRestrictedToVerifiedDocumentRoutes(){
        val token="t".repeat(50)
        for(path in listOf("/cv-share/"+token,"/public/recruitment-listing/"+token)){
            val url=sharedPdfUrl(path)
            assertEquals("/api"+path+"/pdf",url.path)
            assertEquals("https",url.protocol)
            for(suffix in listOf("?query=x","/../cv","#token","/more"))
                assertTrue(runCatching{sharedPdfUrl(path+suffix)}.isFailure)
        }
        assertTrue(runCatching{sharedPdfUrl("/shared/analytics/"+token)}.isFailure)
    }
}
