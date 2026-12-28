package com.jobly.android

import java.net.*
import java.security.cert.Certificate
import javax.net.ssl.HttpsURLConnection
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Test

/** In-memory connection in a dedicated test JVM. No DNS, phone, server or TLS exchange. */
class TransportClockTest {
    private class Reply(url:URL):HttpsURLConnection(url){
        override fun connect()=Unit
        override fun disconnect()=Unit
        override fun usingProxy()=false
        override fun getCipherSuite()="TEST"
        override fun getLocalCertificates():Array<Certificate>?=null
        override fun getServerCertificates():Array<Certificate> = emptyArray()
        override fun getResponseCode():Int {
            check(!instanceFollowRedirects && !useCaches)
            check(getRequestProperty("Authorization")=="Bearer synthetic")
            return when(url.path){
                "/api/refused" -> 401
                "/api/moved" -> 302
                else -> 200
            }
        }
        override fun getHeaderField(key:String?):String?=when(key?.lowercase()){
            "date" -> if(url.path=="/api/missing")null else "Thu, 01 Jan 2026 00:00:00 GMT"
            "cache-control" -> if(url.path=="/api/cache")"public" else "private, no-store"
            "age" -> if(url.path=="/api/replayed")"12" else null
            else -> null
        }
        override fun getInputStream()=if(url.path=="/api/invalid")"not-json".byteInputStream() else "{}".byteInputStream()
    }
    @Test fun authenticatedHttpDateOnly(){
        check(BuildConfig.JOBLY_BASE_URL=="https://jobly.test")
        URL.setURLStreamHandlerFactory { scheme ->
            if(scheme!="https")null else object:URLStreamHandler(){
                override fun openConnection(url:URL):URLConnection {
                    check(url.host=="jobly.test")
                    return Reply(url)
                }
            }
        }
        runBlocking {
            var tick=100L
            val clock=JoblyServerTime{tick}
            for(path in listOf("/refused","/moved","/invalid","/cache","/replayed","/missing")){
                val response=runCatching{JoblyApi.authenticated(path,"GET",null,"synthetic",clock)}
                assertEquals(path in setOf("/cache","/replayed","/missing"),response.isSuccess)
                assertNull(clock.bounds())
            }
            assertTrue(runCatching{JoblyApi.authenticated("/me","GET",null,"",clock)}.isFailure)
            assertNull(clock.bounds())
            JoblyApi.authenticated("/me","POST",null,"synthetic",clock)
            assertNull(clock.bounds())
            JoblyApi.authenticated("/me","GET",null,"synthetic",clock)
            val epoch=java.time.Instant.parse("2026-01-01T00:00:00Z").toEpochMilli()
            assertEquals(epoch,clock.bounds()!!.earliest)
            assertTrue(clock.before(epoch+30000))
            tick+=31000
            assertFalse(clock.before(epoch+30000))
            JoblyApi.authenticated("/me","GET",null,"synthetic",clock)
            assertFalse(clock.before(epoch+30000))
        }
    }
}
