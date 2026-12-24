package com.jobly.android
import org.junit.Assert.*
import org.junit.Test

class NativeEntryTest {
    private val host="https://jobly.test"
    @Test fun routesKeepSourceAndIdentitySeparate(){
        assertTrue(nativeEntry(host+"/jobs",host)!!.jobs)
        for(alias in listOf("jobs","offre"))for(source in listOf("discovery","recruiter")){
            val entry=nativeEntry(host+"/"+alias+"/id_2?source="+source,host)!!
            assertEquals("id_2" to source,entry.offer)
            assertTrue(entry.jobs)
        }
        assertEquals("ABC-23",nativeEntry(host+"/join?ref=ABC-23",host)!!.referral)
        val pass="/pass/JOBLY-MOB-"+"a".repeat(32)
        assertEquals(pass,nativeEntry(host+pass,host)!!.page)
        for(path in listOf("/cv/share/","/public/recruitment-listing/","/shared/analytics/","/recruiter/discover/")){
            val link=host+path+"a".repeat(44)
            assertEquals(link,nativeEntry(link,host)!!.share)
        }
    }
    @Test fun rejectsAmbiguousOrForeignRoutes(){
        for(link in listOf("http://jobly.test/jobs","https://jobly.test.invalid/jobs","https://user@jobly.test/jobs",
            host+":443/jobs",host+"/offre/1",host+"/jobs/1?source=admin",host+"/jobs/1?source=recruiter&source=discovery",
            host+"/jobs/%2F?source=recruiter",host+"/join?ref=ABC&redirect=x",host+"/pass/foo",host+"/jobs#x",
            host+"/cv/share/a?x=1",host+"/auth/callback?code=123",host+"/admin",host+"/join?ref="+"a".repeat(129)))
            assertNull(nativeEntry(link,host))
    }
}
