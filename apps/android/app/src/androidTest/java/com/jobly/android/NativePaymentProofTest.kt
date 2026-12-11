package com.jobly.android

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.json.JSONObject

@RunWith(AndroidJUnit4::class)
class NativePaymentProofTest{
 @get:Rule val compose=createComposeRule()
 private val id="00000000-0000-4000-8000-000000000001"
 private val draft=JSONObject().put("method","MTN_MOMO").put("reference","TEST-0001").put("notes","").toString()
 @Test fun receiptBoundsAndRouteScope(){
    val value=JSONObject().put("id",id).put("mime","application/pdf").put("size",5).put("draft",draft)
    assertTrue(NativePaymentProofContract.valid("paymentProofBegin",value.toString()))
    assertFalse(NativePaymentProofContract.valid("paymentProofBegin",JSONObject(value.toString()).put("size",10*1024*1024+1).toString()))
    val row=NativeB6Row("payment-draft","PAYMENT_DRAFT","Receipt","",null,null,null)
    val data=NativeB6Catalog("/events/payment/demo",listOf(row),false,true,false)
    assertTrue(NativeB6CatalogContract.permits(data,"paymentProofBegin",value.toString()))
    assertFalse(NativeB6CatalogContract.permits(data.copy(providerWriteLocked=true),"paymentProofBegin",value.toString()))
    assertFalse(NativeB6CatalogContract.permits(data.copy(route="/partner/payment"),"paymentProofBegin",value.toString()))
    assertFalse(NativeB6CatalogContract.permits(data,"paymentOpenEvent","demo-event"))
 }
 @Test fun onlyApprovedEventLinkCanBeOpened(){
    val row=NativeB6Row("event-approved","PAYMENT_EVENT","Event","demo-event",null,null,null)
    val data=NativeB6Catalog("/events/payment/demo",listOf(row),false,true,false,"Payment","Finance status")
    assertTrue(NativeB6CatalogContract.permits(data,"paymentOpenEvent","demo-event"))
    assertFalse(NativeB6CatalogContract.permits(data,"paymentOpenEvent","another-event"))
    val events=mutableListOf<Pair<String,String>>()
    compose.setContent{AlphaDesignTheme("light"){NativeEventPaymentScreen(data,"en"){action,value->events.add(action to value)}}}
    compose.onNodeWithTag("payment-open-event").performClick()
    compose.runOnIdle{assertEquals(listOf("paymentOpenEvent" to "demo-event"),events)}
 }
}
