package com.jobly.android

import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test

class JobFeedMarketTest {
    @Test fun scopedSearchAndNestedEmployer()=runBlocking {
        val paths=mutableListOf<String>()
        val gateway=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                if(path=="/auth/username/login")return JSONObject().put("access_token","test")
                check(method=="GET" && bearer=="test")
                if(path=="/me")return JSONObject("""{"user":{"authUserId":"fixture","role":"talent","firstName":"QA"}}""")
                paths.add(path)
                if(path.contains("scope=countries"))throw JoblyFailure(403)
                if(!path.contains("scope=africa"))return JSONObject("""{"market":{"scope":"local","countryCode":"CM"},"totalAvailable":0,"count":0,"jobs":[],"page":1,"limit":20,"hasMore":false}""")
                return JSONObject("""{"market":{"scope":"africa","countryCode":null,"userCountryCode":"CM","targetCountryCodes":[]},"totalAvailable":21,"count":1,"page":2,"limit":20,"hasMore":false,
                    "jobs":[{"id":"d-21","source":"discovery","countryCode":"SN","title":"Contrôle qualité","company":{"id":"c1","name":"Énergie QA","logoUrl":null},"location":"Dakar",
                    "matchPercent":19,"offerStatus":"ACTIVE","applicationReady":false,"publicationDateEstimated":true}]}""")
            }
        }
        val session=JoblySession(gateway)
        session.login("fixture","local")
        assertTrue(session.readDesk(Desk.JOBS).rows("jobs").isEmpty())
        assertEquals(listOf("/jobs?page=1&limit=20"),paths)
        val row=session.readDesk(Desk.JOBS,2,"  énergie QA ","africa").rows("jobs").single()
        assertEquals("/jobs?page=2&limit=20&q=%C3%A9nergie+QA&scope=africa",paths.last())
        assertEquals("Énergie QA",row.field("companyName"))
        assertEquals(19,row.getInt("matchPercent"))
        assertFalse(row.getBoolean("applicationReady"))
        assertTrue(row.getBoolean("publicationDateEstimated"))
        val failure=runCatching{session.readDesk(Desk.JOBS,1,"","countries",listOf("cm","SN","CM"))}.exceptionOrNull()
        assertEquals(403,(failure as JoblyFailure).status)
        assertEquals("/jobs?page=1&limit=20&scope=countries&targetCountryCodes=CM%2CSN",paths.last())
        assertEquals(3,paths.size)
        session.close()
    }

    @Test fun refuseUnknownMarketAndInconsistentEnvelope(){
        assertTrue(runCatching{jobFeedQuery(1,"","global",emptyList())}.isFailure)
        assertTrue(runCatching{jobFeedQuery(1,"","countries",listOf("CM","cm"))}.isFailure)
        val wrong=JSONObject("""{"market":{"scope":"local"},"jobs":[]}""")
        assertTrue(runCatching{projectJobFeed(wrong,1,"africa",emptyList())}.isFailure)
        assertTrue(runCatching{projectJobFeed(wrong.put("totalAvailable",12),1,"local",emptyList())}.isFailure)
        assertTrue(runCatching{projectJobFeed(wrong.put("page",1),2,"local",emptyList())}.isFailure)
    }
}
