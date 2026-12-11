package com.jobly.android

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeB6CatalogTest {
    @get:Rule val compose=createComposeRule()
    private fun payload(route:String="/campus",allowed:Boolean=true):JSONObject {
        val row=JSONObject().put("id",if(route=="/campus")"recruiter-one" else "one")
            .put("category",if(route=="/campus")"INTERNSHIP" else "CAREER")
            .put("title","Test entry").put("detail","Fixture only")
            .put("href",if(route=="/campus")"/jobs/one?source=recruiter" else "/communities/one")
            .put("memberCount",JSONObject.NULL).put("postCount",JSONObject.NULL)
        return JSONObject().put("route",route).put("rows",JSONArray().put(row)).put("truncated",false)
            .put("allowed",allowed).put("institutionsUnavailable",false)
    }
    @Test fun rejectsForeignRoutesAndUnexpectedFields(){
        assertNull(NativeB6CatalogContract.parse(payload(),"/communities"))
        assertNull(NativeB6CatalogContract.parse(payload().put("access_token","fixture"),"/campus"))
        val external=payload()
        external.getJSONArray("rows").getJSONObject(0).put("href","https://example.org")
        assertNull(NativeB6CatalogContract.parse(external,"/campus"))
        val data=requireNotNull(NativeB6CatalogContract.parse(payload(),"/campus"))
        assertTrue(NativeB6CatalogContract.permits(data,"navigate","/jobs/one?source=recruiter"))
        assertFalse(NativeB6CatalogContract.permits(data,"navigate","/jobs/other?source=recruiter"))
    }
    @Test fun subscriptionGateRemainsClosed(){
        val data=requireNotNull(NativeB6CatalogContract.parse(payload("/communities",false),"/communities"))
        assertFalse(NativeB6CatalogContract.permits(data,"navigate","/communities/one"))
        assertTrue(NativeB6CatalogContract.permits(data,"subscribe",""))
    }
    @Test fun nativeCatalogRendersAndNavigates(){
        val data=requireNotNull(NativeB6CatalogContract.parse(payload(),"/campus"))
        var target=""
        compose.setContent{NativeB6CatalogScreen(data,"en"){action,value->if(action=="navigate")target=value}}
        compose.onNodeWithText("Test entry").assertExists()
        compose.onNodeWithText("View").performClick()
        compose.runOnIdle{assertEquals("/jobs/one?source=recruiter",target)}
    }
    @Test fun eventAndBonsPlansActionsRemainRouteBound(){
        val e=payload().put("route","/events")
        val row=e.getJSONArray("rows").getJSONObject(0)
        row.put("id","one").put("category","FEATURED").put("href","/events/one")
        val event=requireNotNull(NativeB6CatalogContract.parse(e,"/events"))
        assertTrue(NativeB6CatalogContract.permits(event,"navigate","/events/one"))
        assertTrue(NativeB6CatalogContract.permits(event,"createEvent",""))
        assertFalse(NativeB6CatalogContract.permits(event,"navigate","/events/other"))
        assertFalse(NativeB6CatalogContract.permits(event,"mobility",""))
        e.put("route","/bons-plans");row.put("href",JSONObject.NULL)
        val plans=requireNotNull(NativeB6CatalogContract.parse(e,"/bons-plans"))
        assertTrue(NativeB6CatalogContract.permits(plans,"mobility",""))
        assertFalse(NativeB6CatalogContract.permits(plans,"createEvent",""))
    }
    @Test fun publicPassRequiresExactCodeAndPositiveIntegerUsage(){
        val code="JOBLY-MOB-"+"a".repeat(32)
        val wrong="JOBLY-MOB-"+"b".repeat(32)
        val response=JSONObject().put("pass",JSONObject().put("passCode",code).put("status","VALID").put("passUsages",2))
        assertEquals(code,NativePublicPassContract.code("/pass/"+code))
        assertNull(NativePublicPassContract.code("/pass/"+code+"?other=1"))
        assertEquals(PublicPassResult.Valid(2),NativePublicPassContract.parse(response.toString(),code))
        assertEquals(PublicPassResult.Invalid,NativePublicPassContract.parse(response.toString(),wrong))
        response.getJSONObject("pass").put("passUsages",0)
        assertEquals(PublicPassResult.Invalid,NativePublicPassContract.parse(response.toString(),code))
        response.getJSONObject("pass").put("passUsages",1.5)
        assertEquals(PublicPassResult.Invalid,NativePublicPassContract.parse(response.toString(),code))
    }
}
