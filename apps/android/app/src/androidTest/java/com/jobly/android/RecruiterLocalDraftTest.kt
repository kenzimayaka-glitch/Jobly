package com.jobly.android

import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import java.util.UUID

class RecruiterLocalDraftTest {
    private val context=InstrumentationRegistry.getInstrumentation().targetContext

    @Test fun j101RestoreAfterRestartRejectOtherOwnerAndConflictingEditor()=runBlocking{
        val owner=UUID.randomUUID().toString()
        val other=UUID.randomUUID().toString()
        val text=Triple("Job-"+owner,"Résumé et horaires","Douala")
        suspend fun start(id:String):JoblySession{
            val session=JoblySession(object:JoblyTransport{
                override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String)=when(path){
                    "/auth/username/login"->JSONObject().put("access_token","qa")
                    "/me"->JSONObject().put("user",JSONObject().put("authUserId",id).put("role","recruiter"))
                    else->error("Unexpected server operation")
                }
            })
            session.login("fixture","local")
            session.restoreLists(context)
            check(session.hasDraftStore())
            return session
        }
        try{
            val first=start(owner)
            first.storeRecruiterDraft(text)
            first.close()
            assertNull(first.recruiterDraft)
            val fresh=start(owner)
            assertEquals(text,fresh.recruiterDraft)
            assertNull(start(other).recruiterDraft)
            val stale=start(owner)
            val changed=text.copy(first="Second title")
            fresh.storeRecruiterDraft(changed)
            assertTrue(runCatching{stale.storeRecruiterDraft(text)}.isFailure)
            assertTrue(runCatching{stale.storeRecruiterDraft(null)}.isFailure)
            assertEquals(changed,start(owner).recruiterDraft)
            fresh.storeRecruiterDraft(null)
            assertNull(start(owner).recruiterDraft)
            fresh.storeRecruiterDraft(text)
            fresh.forgetLists()
            assertNull(start(owner).recruiterDraft)
        }finally{
            DeskOffline(context,owner,"recruiter").erase()
            DeskOffline(context,other,"recruiter").erase()
        }
    }

    @Test fun j101DistinctCiphertextsAndStaleWriteCannotRestoreClearedText(){
        val owner=UUID.randomUUID().toString()
        val store=DeskOffline(context,owner,"recruiter")
        try{
            val value=Triple("private-title","private-text","place")
            assertNull(store.loadJob())
            assertNull(store.loadEvent())
            store.writeJob(value,1)
            store.writeEvent("event",1)
            assertEquals(value,store.loadJob())
            assertEquals("event",store.loadEvent())
            store.writeJob(null,3)
            store.writeJob(value,2)
            assertNull(store.loadJob())
            assertEquals("event",store.loadEvent())
            assertTrue(runCatching{DeskOffline(context,owner,"talent").loadJob()}.isFailure)
        }finally{store.erase()}
    }
}
