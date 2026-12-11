package com.jobly.android
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
@RunWith(AndroidJUnit4::class)
class NativeB6WorkspaceTest {
 private fun payload(route:String,category:String,href:String?=null,title:String="Information",detail:String="0")=
  JSONObject().put("route",route).put("rows",JSONArray().put(JSONObject().put("id",if(category=="REFERRAL")"referral" else "row").put("category",category).put("title",title).put("detail",detail).put("href",href?:JSONObject.NULL).put("memberCount",JSONObject.NULL).put("postCount",JSONObject.NULL))).put("heading","Workspace").put("summary","").put("allowed",true).put("truncated",false).put("institutionsUnavailable",false)
 @Test fun workspaceRejectsCrossRoleNavigation(){
  assertNull(NativeB6CatalogContract.parse(payload("/partner","NAV","/institution"),"/partner"))
  assertNull(NativeB6CatalogContract.parse(payload("/institution","NAV","/partner/payment"),"/institution"))
  val d=requireNotNull(NativeB6CatalogContract.parse(payload("/partner","NAV","/partner/profile"),"/partner"))
  assertTrue(NativeB6CatalogContract.permits(d,"navigate","/partner/profile"))
  assertFalse(NativeB6CatalogContract.permits(d,"navigate","/institution"))
 }
 @Test fun referralExactCopyOnly(){
  val link="https://jobly.cm/join?ref=JBLY-ABC234"
  val d=requireNotNull(NativeB6CatalogContract.parse(payload("/partner/referral","REFERRAL",title="JBLY-ABC234",detail=link),"/partner/referral"))
  assertTrue(NativeB6CatalogContract.permits(d,"copyReferral",link))
  assertFalse(NativeB6CatalogContract.permits(d,"copyReferral","https://other.invalid/join?ref=JBLY-ABC234"))
  assertNull(NativeB6CatalogContract.parse(payload("/partner/referral","REFERRAL",title="JBLY-ABC234",detail="http://jobly.cm/join?ref=JBLY-ABC234"),"/partner/referral"))
 }
}
