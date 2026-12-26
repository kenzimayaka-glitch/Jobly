package com.jobly.android

import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.async
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Test

/** Deterministic network scheduling. No Google service or notification is used. */
class JoblyPushRevocationTest {
    @Test fun latePostCannotRestoreRevokedAlerts()=runBlocking {
        val queue=PushBindingQueue()
        val key=queue.begin()
        val reply=CompletableDeferred<Boolean>()
        val events=mutableListOf<String>()
        val post=async(start=CoroutineStart.UNDISPATCHED){
            queue.bind(key,{true},{events.add("POST");reply.await()},{events.add("bound")})
        }
        queue.revoke{events.add("revoked")}
        val delete=async(start=CoroutineStart.UNDISPATCHED){queue.remove{events.add("DELETE")}}
        assertEquals(listOf("POST","revoked"),events)
        reply.complete(true)
        assertFalse(post.await())
        delete.await()
        assertEquals(listOf("POST","revoked","DELETE"),events)
        assertFalse(queue.awaitingRegistration())
    }

    @Test fun rotationAndOlderSessionsCannotOverwriteTheCurrentBinding()=runBlocking {
        val queue=PushBindingQueue()
        val previous=queue.begin()
        assertNull(queue.rotate())
        val current=queue.begin()
        queue.finish(previous)
        assertTrue(queue.awaitingRegistration())
        var saved=0
        assertFalse(queue.bind(previous,{true},{error("Stale registration")},{saved++}))
        assertTrue(queue.bind(current,{true},{true},{saved++}))
        queue.finish(current)
        val rotated=checkNotNull(queue.rotate())
        assertTrue(queue.bind(rotated,{true},{true},{saved++}))
        assertEquals(2,saved)
    }

    @Test fun permissionWithdrawalAndRefusalCannotEnableDelivery()=runBlocking {
        val queue=PushBindingQueue()
        val key=queue.begin()
        var allowed=true
        assertFalse(queue.bind(key,{allowed},{allowed=false;true},{error("Permission withdrawn")}))
        assertFalse(queue.bind(key,{allowed},{error("Permission denied")},{error("Denied")}))
        allowed=true
        assertFalse(queue.bind(key,{allowed},{false},{error("Server refused")}))
        queue.finish(key)
        assertFalse(queue.awaitingRegistration())
    }
}
