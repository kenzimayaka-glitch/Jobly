package com.jobly.android

import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import java.util.UUID

class DeskOfflineLedgerTest {
    @Test fun restoreAuthenticatedOwnerOnlyAndErase()=runBlocking {
        val context=InstrumentationRegistry.getInstrumentation().targetContext
        val owner=UUID.randomUUID().toString()
        val second=UUID.randomUUID().toString()
        val marker="private-"+UUID.randomUUID()
        val api=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject=when{
                path=="/auth/username/login"->JSONObject().put("access_token",owner)
                path=="/me"->JSONObject().put("user",JSONObject().put("authUserId",owner).put("role","talent"))
                path.startsWith("/jobs?")->JSONObject().put("jobs",org.json.JSONArray().put(JSONObject().put("title",marker)))
                else->error(path)
            }
        }
        suspend fun fresh()=JoblySession(api).also{it.login("fixture","local");it.restoreLists(context)}
        val first=fresh()
        try{
            first.readDesk(Desk.JOBS)
            first.close()
            assertTrue(first.recent.isEmpty())
            val restored=fresh()
            assertEquals(listOf(marker),restored.recent[Desk.JOBS]?.second)
            assertTrue(DeskOffline(context,second,"talent").load().isEmpty())
            assertTrue(DeskOffline(context,owner,"partner").load().isEmpty())
            val suffix=java.security.MessageDigest.getInstance("SHA-256").digest("jobly-offline-v1:talent:$owner".toByteArray()).joinToString(""){"%02x".format(it)}
            val file=java.io.File(context.noBackupFilesDir,"desk-$suffix.bin")
            val raw=file.readBytes()
            assertFalse(String(raw,Charsets.UTF_8).contains(marker))
            raw[raw.lastIndex]=(raw.last().toInt() xor 1).toByte()
            file.writeBytes(raw)
            assertTrue(DeskOffline(context,owner,"talent").load().isEmpty())
            restored.persistLists()
            restored.forgetLists()
            assertFalse(file.exists())
            assertTrue(fresh().recent.isEmpty())
        }finally{DeskOffline(context,owner,"talent").erase()}
    }

    @Test fun payoutLedgerChecksScopePageAndCurrency()=runBlocking{
        var currency="XAF"
        var sentPage=2
        val api=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject=when(path){
                "/auth/username/login"->JSONObject().put("access_token","token")
                "/me"->JSONObject().put("user",JSONObject().put("authUserId","fixture").put("role","partner"))
                "/partner/native-referral?view=/partner/payment&page=2"->JSONObject("""{"route":"/partner/payment","page":$sentPage,"hasPrevious":true,"hasNext":false,"history":[{"amount":300,"currency":"$currency"}]}""")
                else->error(path)
            }
        }
        val session=JoblySession(api)
        session.login("fixture","local")
        assertTrue(session.readDesk(Desk.PAY,2).getJSONObject("pagination").getBoolean("hasPrevious"))
        currency="USD"
        assertTrue(runCatching{session.readDesk(Desk.PAY,2)}.isFailure)
        currency="XAF"
        sentPage=1
        assertTrue(runCatching{session.readDesk(Desk.PAY,2)}.isFailure)
    }

    @Test fun selectionContractsAndDeferredDate(){
        assertTrue(runCatching{selectionRequest("app","REJECTED"," ") }.isFailure)
        assertTrue(runCatching{selectionRequest("app","ACCEPTED","") }.isFailure)
        assertEquals("1970-01-08T00:00:00.000Z",selectionRequest("app","DEFERRED","",0L).getString("deferUntil"))
        assertEquals("shortlist",selectionRequest("app","RESERVE","").getString("action"))
        assertEquals("score",selectionRequest("app","score","").getString("action"))
    }

    @Test fun exportMustMatchVersionAndBucket(){
        val host=if(BuildConfig.JOBLY_PRODUCTION_ORIGIN)"mpoyaegtwtmhookdzqdy.supabase.co" else "ofqqrryamslxoqkklraw.supabase.co"
        val path="job/ver/name-v2-cv.pdf"
        val uri="https://$host/storage/v1/object/sign/recruitment-listings/$path?token=fake"
        val record=JSONObject().put("status","READY").put("storagePath",path).put("checksum","a".repeat(64))
        val result=JSONObject().put("ok",true).put("export",record).put("downloadUrl",uri)
        assertEquals(uri,listingTicket(result,"job","ver").first.toString())
        assertTrue(runCatching{listingTicket(result,"job","old")}.isFailure)
        result.put("downloadUrl",uri.replace(host,"invalid.example"))
        assertTrue(runCatching{listingTicket(result,"job","ver")}.isFailure)
    }
}
