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
}
