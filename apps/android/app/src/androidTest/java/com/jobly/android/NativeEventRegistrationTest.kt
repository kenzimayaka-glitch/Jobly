package com.jobly.android
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
@RunWith(AndroidJUnit4::class)
class NativeEventRegistrationTest{
 @Test fun registrationLinkRequiresExactEventAndSafeHttps(){
  val url="https://example.org/register"
  val data=NativeB6Catalog("/events/event-1",emptyList(),false,true,false,hasRegistration=true,eventRegistrationUrl=url)
  assertTrue(NativeB6CatalogContract.permits(data,"eventRegistrationOpen",url))
  assertFalse(NativeB6CatalogContract.permits(data,"eventRegistrationOpen","https://example.org/other"))
  assertFalse(NativeB6CatalogContract.permits(data.copy(route="/events/create"),"eventRegistrationOpen",url))
  assertFalse(NativeB6CatalogContract.permits(data.copy(allowed=false),"eventRegistrationOpen",url))
  for(v in listOf("http://example.org","javascript:alert(1)","https://user@example.org","https://example.org:8080","https://example.org/#hash","https://example.org/a b"))assertNull(NativeEventRegistrationContract.host(v))
 }
}
