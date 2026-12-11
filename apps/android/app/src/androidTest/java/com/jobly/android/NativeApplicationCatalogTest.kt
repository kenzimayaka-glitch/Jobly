package com.jobly.android
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.hasTestTag
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.json.JSONObject
import org.json.JSONArray
@RunWith(AndroidJUnit4::class)
class NativeApplicationCatalogTest{
 @get:Rule val compose=createComposeRule()
 private fun payload()=JSONObject().put("kind","catalog").put("rows",JSONArray().put(JSONObject().put("id","fixture-1").put("title","Fixture Engineer").put("status","INTERVIEW"))).put("sent",1).put("seen",1).put("interviews",1).put("truncated",false).put("notice",JSONObject.NULL)
 @Test fun listSelectionAndFiltersAreExact(){
  val data=requireNotNull(NativeApplicationCatalogContract.parse(payload()))
  assertTrue(NativeApplicationCatalogContract.permits(data,"timelineSelect","fixture-1"))
  assertFalse(NativeApplicationCatalogContract.permits(data,"timelineSelect","other"))
  assertFalse(NativeApplicationCatalogContract.permits(data,"timelineDecision","OFFER"))
  assertTrue(NativeApplicationCatalogContract.matches(data.rows.single(),"interview","engineer"))
  assertFalse(NativeApplicationCatalogContract.matches(data.rows.single(),"result",""))
  val duplicate=payload();duplicate.getJSONArray("rows").put(duplicate.getJSONArray("rows").getJSONObject(0))
  assertNull(NativeApplicationCatalogContract.parse(duplicate))
  assertNull(NativeApplicationCatalogContract.parse(payload().put("rows",JSONArray().put(payload()))))
  assertNull(NativeApplicationCatalogContract.parse(payload().put("token","fixture")))
  assertNotNull(NativeApplicationTimelineContract.parse(payload())?.catalog)
 }
 @Test fun catalogUsesNativeFilter(){
  val data=requireNotNull(NativeApplicationCatalogContract.parse(payload()))
  compose.setContent{AlphaDesignTheme("light"){NativeApplicationCatalogScreen(data,"en"){_,_->}}}
  compose.onNodeWithTag("native-application-catalog").performScrollToNode(hasTestTag("native-application-filters"))
  compose.onNodeWithTag("native-application-filters").performScrollToNode(hasTestTag("native-application-filter-result"))
  compose.onNodeWithTag("native-application-filter-result").performClick()
  compose.onNodeWithTag("native-application-row-fixture-1").assertDoesNotExist()
 }
}
