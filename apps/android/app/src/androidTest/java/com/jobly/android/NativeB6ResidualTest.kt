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
 @Test fun baTransferIsBoundToBothIdentityRoutesAndRequiresConsent(){
  val row=NativeB6Row("ba-draft","BA_DRAFT","QA","",null,null,null)
  val data=NativeB6Catalog("/partner/kyc",listOf(row),false,true,false)
  val id="00000000-0000-4000-8000-000000000001"
  val raw=JSONObject().put("id",id).put("frontMime","image/jpeg").put("frontSize",100).put("backMime","application/pdf").put("backSize",100).put("lat",4.0).put("lng",9.0).put("consents","""{"programme":true,"privacy":true,"security":true,"antiFraud":true}""")
  assertTrue(NativeB6CatalogContract.permits(data,"baProofBegin",raw.toString()))
  assertTrue(NativeB6CatalogContract.permits(data.copy(route="/partner/onboarding"),"baProofBegin",raw.toString()))
  assertFalse(NativeB6CatalogContract.permits(data.copy(route="/partner/payment"),"baProofBegin",raw.toString()))
  assertFalse(NativeB6CatalogContract.permits(data.copy(providerWriteLocked=true),"baProofBegin",raw.toString()))
  raw.put("frontSize",10485761)
  assertFalse(NativeBaProofContract.valid("baProofBegin",raw.toString()))
  raw.put("frontSize",100).put("lat",91)
  assertFalse(NativeBaProofContract.valid("baProofBegin",raw.toString()))
 }
 @Test fun baAgreementIsPrivateAndRouteBound(){
  val agreement=JSONObject().put("id","agreement-1").put("version","BA-2026.09").put("document","Accord\nEngagements").put("kycStatus","SUBMITTED")
  fun snapshot(route:String)=JSONObject().put("route",route).put("rows",JSONArray()).put("allowed",true).put("truncated",false).put("institutionsUnavailable",false).put("heading","KYC").put("summary","").put("baAgreement",agreement)
  val data=NativeB6CatalogContract.parse(snapshot("/partner/kyc"),"/partner/kyc")
  assertNotNull(data)
  assertEquals("Accord\nEngagements",data?.baAgreement?.document)
  assertTrue(NativeB6CatalogContract.permits(requireNotNull(data),"baBack",""))
  assertFalse(NativeB6CatalogContract.permits(data,"baBack","/admin"))
  assertNull(NativeB6CatalogContract.parse(snapshot("/partner/settings"),"/partner/settings"))
  agreement.put("document","x".repeat(16001))
  assertNull(NativeB6CatalogContract.parse(snapshot("/partner/kyc"),"/partner/kyc"))
 }
 @Test fun paymentAndKycRoutesAreBound(){
  assertTrue(NativeB6CatalogContract.acceptsRoute("/events/payment/fixture"))
  assertFalse(NativeB6CatalogContract.acceptsRoute("/events/payment/fixture?x=1"))
  assertTrue(NativeB6CatalogContract.acceptsRoute("/partner/kyc"))
  assertTrue(NativeB6CatalogContract.acceptsRoute("/partner/onboarding"))
 }
}
