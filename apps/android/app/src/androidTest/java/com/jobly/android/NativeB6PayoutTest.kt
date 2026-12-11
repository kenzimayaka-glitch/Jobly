package com.jobly.android
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
@RunWith(AndroidJUnit4::class)
class NativeB6PayoutTest{
 @Test fun payoutMarkerIsNotNavigation(){
  val o=org.json.JSONObject().put("route","/partner/profile").put("rows",org.json.JSONArray().put(org.json.JSONObject().put("id","payout-edit").put("category","PAYOUT_EDIT").put("title","Edit").put("detail","").put("href",org.json.JSONObject.NULL).put("memberCount",org.json.JSONObject.NULL).put("postCount",org.json.JSONObject.NULL))).put("heading","Profile").put("summary","").put("allowed",true).put("truncated",false).put("institutionsUnavailable",false)
  val parsed=requireNotNull(NativeB6CatalogContract.parse(o,"/partner/profile"))
  assertFalse(NativeB6CatalogContract.permits(parsed,"navigate","PAYOUT_EDIT"))
  assertTrue(NativeB6CatalogContract.permits(parsed,"payoutSave","""{"provider":"MTN_MOMO","phone":"612345678"}"""))
  o.getJSONArray("rows").getJSONObject(0).put("href","PAYOUT_EDIT")
  assertNull(NativeB6CatalogContract.parse(o,"/partner/profile"))
 }
 @Test fun payoutRejectsUntrustedDraft(){
  assertTrue(NativeB6ResidualContract.payout("""{"provider":"MTN_MOMO","phone":"+237 612345678"}"""))
  assertFalse(NativeB6ResidualContract.payout("""{"provider":"OTHER","phone":"612345678"}"""))
  assertFalse(NativeB6ResidualContract.payout("""{"provider":"MTN_MOMO","phone":"612345678","owner":"other"}"""))
 }
}
