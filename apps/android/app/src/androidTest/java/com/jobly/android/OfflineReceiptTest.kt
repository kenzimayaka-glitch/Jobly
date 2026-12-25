package com.jobly.android

import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import java.util.UUID

class OfflineReceiptTest {
    @Test fun ackLostAfterCommitMustNotBeReplayed(){
        val app=InstrumentationRegistry.getInstrumentation().targetContext
        val owner=UUID.randomUUID().toString()
        val id=UUID.randomUUID().toString()
        var changes=0
        val api=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                if(path=="/auth/username/login")return JSONObject().put("access_token","test")
                if(path=="/me")return JSONObject().put("user",JSONObject().put("authUserId",owner).put("role","talent"))
                check(path=="/notifications")
                if(method=="PATCH"){
                    assertEquals(id,body!!.getString("id"))
                    changes++
                    throw java.io.IOException("Lost response")
                }
                val row=JSONObject().put("id",id).put("readAt",if(changes==0)JSONObject.NULL else "2026-12-25T00:00:00Z")
                return JSONObject().put("notifications",JSONArray().put(row))
            }
        }
        runBlocking{
            suspend fun open()=JoblySession(api).also{it.login("fixture","local");it.restoreLists(app)}
            val first=open()
            try{
                first.deferRead(id,true)
                first.deferRead(id,true)
                assertEquals(listOf(id),first.queuedReads())
                assertTrue(runCatching{first.reconcileReads()}.isFailure)
                first.close()
                val next=open()
                assertEquals(listOf(id),next.queuedReads())
                next.reconcileReads()
                next.reconcileReads()
                assertEquals(1,changes)
                assertTrue(next.queuedReads().isEmpty())
                next.forgetLists()
            }finally{DeskOffline(app,owner,"talent").erase()}
        }
    }
}
