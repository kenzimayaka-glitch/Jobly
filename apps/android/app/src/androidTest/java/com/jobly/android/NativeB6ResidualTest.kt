package com.jobly.android
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.json.JSONObject
import org.json.JSONArray
@RunWith(AndroidJUnit4::class)
class NativeB6ResidualTest{
 @Test fun draftConsentAndPaymentAreStrict(){
  assertTrue(NativeB6ResidualContract.ba("""{"programme":true,"privacy":true,"security":true,"antiFraud":true}"""))
  assertFalse(NativeB6ResidualContract.ba("""{"programme":true,"privacy":false,"security":true,"antiFraud":true}"""))
  assertTrue(NativeB6ResidualContract.payment("""{"method":"MTN_MOMO","reference":"TEST123","notes":""}"""))
  assertFalse(NativeB6ResidualContract.payment("""{"method":"MTN_MOMO","reference":"TEST123","notes":"","approved":true}"""))
  assertFalse(NativeB6ResidualContract.payment("""{"method":"OTHER","reference":"x","notes":""}"""))
 }
 @Test fun paymentAndKycRoutesAreBound(){
  assertTrue(NativeB6CatalogContract.acceptsRoute("/events/payment/fixture"))
  assertFalse(NativeB6CatalogContract.acceptsRoute("/events/payment/fixture?x=1"))
  assertTrue(NativeB6CatalogContract.acceptsRoute("/partner/kyc"))
  assertTrue(NativeB6CatalogContract.acceptsRoute("/partner/onboarding"))
 }
}
