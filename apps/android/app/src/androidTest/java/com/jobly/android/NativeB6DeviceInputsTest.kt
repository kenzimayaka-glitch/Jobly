package com.jobly.android
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
@RunWith(AndroidJUnit4::class)
class NativeB6DeviceInputsTest{
 @Test fun permissionAndTypesAreScoped(){
  val origin="https://jobly.test"
  assertTrue(NativeB6DeviceInputs.gps("$origin/partner/onboarding",origin,origin))
  assertTrue(NativeB6DeviceInputs.gps("$origin/partner/kyc",origin,origin))
  assertFalse(NativeB6DeviceInputs.gps("$origin/partner/kyc?x=1",origin,origin))
  assertFalse(NativeB6DeviceInputs.gps("$origin/events/payment/fixture",origin,origin))
  assertFalse(NativeB6DeviceInputs.gps("$origin/partner/kyc","https://evil.test",origin))
  assertEquals(setOf("image/jpeg","image/png","application/pdf"),NativeB6DeviceInputs.documents("$origin/partner/kyc",origin))
  assertTrue(requireNotNull(NativeB6DeviceInputs.documents("$origin/events/payment/fixture",origin)).contains("image/webp"))
  assertNull(NativeB6DeviceInputs.documents("https://evil.test/partner/kyc",origin))
  assertEquals(listOf("image/jpeg","application/pdf"),NativeB6DeviceInputs.mimeTypes(arrayOf("image/jpeg,application/pdf")))
 }
}
