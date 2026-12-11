package com.jobly.android
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.json.JSONObject
import org.json.JSONArray

@RunWith(AndroidJUnit4::class)
class NativeEventCreateTest {
 @Test fun exactScopeConsentDatesAndPricing(){
  val row=NativeB6Row("AI","DOMAIN","AI","[\"Data\"]",null,null,null)
  val data=NativeB6Catalog("/events/create",listOf(row),false,true,false)
  val start=NativeEventCreateContract.utc(1893456000000L)
  val end=NativeEventCreateContract.utc(1893542400000L)
  val o=JSONObject().put("domain","AI").put("subdomains",JSONArray().put("Data")).put("title","Event test").put("description","Description test assez longue").put("startAt",start).put("endAt",end).put("mode","ONLINE").put("city","").put("venue","").put("country","CM").put("organizerName","").put("registrationMode","NONE").put("registrationUrl","").put("mediaUrl","").put("rightsAccepted",true).put("safetyAccepted",true)
  assertTrue(NativeEventCreateContract.valid(data,o.toString(),0))
  assertFalse(NativeEventCreateContract.valid(data.copy(providerWriteLocked=true),o.toString(),0))
  assertFalse(NativeEventCreateContract.valid(data.copy(route="/events"),o.toString(),0))
  assertFalse(NativeEventCreateContract.valid(data,o.put("rightsAccepted",false).toString(),0))
  assertFalse(NativeEventCreateContract.valid(data,o.put("rightsAccepted",true).put("subdomains",JSONArray().put("not-domain")).toString(),0))
  assertNull(NativeEventCreateContract.parseLocal("2027-02-30 12:00"))
  assertEquals(15000L,NativeEventCreateContract.price(10))
  assertEquals(48000L,NativeEventCreateContract.price(60))
 }
}
