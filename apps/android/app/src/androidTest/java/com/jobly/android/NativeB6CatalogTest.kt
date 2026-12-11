package com.jobly.android

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.hasText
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
        compose.onNodeWithTag("native-b6-catalog").performScrollToNode(hasText("View"))
        compose.onNodeWithText("Test entry").assertExists()
        compose.onNodeWithText("View").performClick()
        compose.runOnIdle{assertEquals("/jobs/one?source=recruiter",target)}
    }
    @Test fun quickAccessIsRoleAndRouteBound(){
        val data=NativeB6Catalog("/bons-plans",emptyList(),false,true,false)
        assertEquals(listOf("campus","community","mobility","events"),NativeB6ShortcutContract.actions(data).map{it.action})
        assertTrue(NativeB6ShortcutContract.actions(data.copy(allowed=false)).isEmpty())
        assertTrue(NativeB6ShortcutContract.actions(data.copy(route="/partner")).isEmpty())
        val mobility=data.copy(route="/bons-plans/mobility/talent/request")
        assertFalse(NativeB6ShortcutContract.actions(mobility).any{it.action=="mobilityRequest"})
        var action=""
        compose.setContent{AlphaDesignTheme("light"){NativeB6ShortcutGrid(data,"fr"){a,_->action=a}}}
        compose.onNodeWithTag("native-shortcut-mobility").performClick()
        compose.runOnIdle{assertEquals("mobility",action)}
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
    @Test fun nativeCatalogRefreshIsReadOnlyAndRouteBound(){
        val route="/partner/profile"
        val data=NativeB6Catalog(route,emptyList(),false,true,false)
        assertTrue(NativeB6CatalogContract.permits(data,"catalogRefresh",""))
        assertFalse(NativeB6CatalogContract.permits(data,"catalogRefresh","mutation"))
        assertFalse(NativeB6CatalogContract.permits(data.copy(route="/admin"),"catalogRefresh",""))
        assertTrue(NativeB6CatalogContract.permits(data.copy(route="/partner/referral"),"catalogRefresh",""))
    }
    @Test fun twentyFourB6TargetRoutesRejectActionsInUnavailableState(){
        val routes=listOf("/partner/profile","/partner/referral","/bons-plans/mobility/talent/programs")+listOf("demandes","dossiers","trajets","validations","logements","financements","rapports").map{"/bons-plans/mobility/partner/"+it}+listOf("/bons-plans/mobility","/bons-plans/mobility/partner/dashboard","/bons-plans/mobility/talent/request","/bons-plans/mobility/talent/status","/partner/settings","/partner","/partner/payment","/partner/kyc","/partner/onboarding","/institution/mobility","/campus","/communities","/events","/institution")
        for(route in routes){
            val body=JSONObject().put("route",route).put("rows",JSONArray()).put("truncated",false).put("allowed",false).put("institutionsUnavailable",false).put("heading","Unavailable").put("summary","Refresh").put("loadFailure",true)
            val loading=JSONObject(body.toString()).apply{remove("loadFailure");put("loading",true)}
            val progress=requireNotNull(NativeB6CatalogContract.parse(loading,route));assertTrue(progress.loading)
            assertFalse(NativeB6CatalogContract.permits(progress,"catalogRefresh",""));assertTrue(NativeB6CatalogContract.permits(progress,"web",""))
            val state=requireNotNull(NativeB6CatalogContract.parse(body,route))
            assertTrue(NativeB6CatalogContract.permits(state,"catalogRefresh",""))
            for(action in listOf("providerAction","providerPublish","payoutSave","social","copyReferral","shareReferral","navigate","mobilityDraft","mobilitySubmit","baDraft","institutionLogout","commissionPage"))assertFalse(NativeB6CatalogContract.permits(state,action,""))
            assertNull(NativeB6CatalogContract.parse(JSONObject(body.toString()).put("allowed",true),route))
        }
    }
    @Test fun nativeProviderPaginationAndUncertaintyCannotAuthorizeWrites(){
        val route="/bons-plans/mobility/partner/validations"
        val row=NativeB6Row("00000000-0000-0000-0000-000000000001","TRANSPORT:IN_PROGRESS","Fixture","",null,null,null)
        val state=NativeB6Catalog(route,listOf(row),false,true,false,providerPage=NativeProviderPage(2,true,true))
        assertTrue(NativeB6CatalogContract.permits(state,"providerPage","1"))
        assertTrue(NativeB6CatalogContract.permits(state,"providerPage","3"))
        assertFalse(NativeB6CatalogContract.permits(state,"providerPage","4"))
        assertTrue(NativeB6CatalogContract.permits(state,"providerNavigate","/bons-plans/mobility/partner/trajets"))
        assertFalse(NativeB6CatalogContract.permits(state,"providerNavigate","/bons-plans/mobility/partner/financements"))
        assertFalse(NativeB6CatalogContract.permits(state,"providerNavigate","/admin"))
        val action=JSONObject().put("kind","consume").put("id",row.id).put("passCode","JOBLY-MOB-"+"a".repeat(32)).toString()
        assertTrue(NativeB6CatalogContract.permits(state,"providerAction",action))
        assertFalse(NativeB6CatalogContract.permits(state.copy(providerWriteLocked=true),"providerAction",action))
    }
    @Test fun commissionPagesBeyondLegacyLimitRemainAdjacentAndOwnerScoped(){
        val route="/partner/payment"
        val body=JSONObject().put("route",route).put("rows",JSONArray()).put("truncated",false).put("allowed",true).put("institutionsUnavailable",false).put("heading","Payments").put("summary","").put("commissionPage",JSONObject().put("page",25).put("hasPrevious",true).put("hasNext",true))
        val page=requireNotNull(NativeB6CatalogContract.parse(body,route))
        assertTrue(NativeB6CatalogContract.permits(page,"commissionPage","24"))
        assertTrue(NativeB6CatalogContract.permits(page,"commissionPage","26"))
        assertFalse(NativeB6CatalogContract.permits(page,"commissionPage","27"))
        assertFalse(NativeB6CatalogContract.permits(page.copy(route="/partner/profile"),"commissionPage","26"))
        body.getJSONObject("commissionPage").put("page",401)
        assertNull(NativeB6CatalogContract.parse(body,route))
    }
    @Test fun nativeMobilityPassStatesNeverExposeAnUnverifiedCode(){
        val route="/bons-plans/mobility/talent/pass"
        val body=JSONObject().put("route",route).put("rows",JSONArray()).put("truncated",false).put("allowed",false).put("institutionsUnavailable",false).put("heading","Pass").put("summary","").put("passState","LOCKED")
        val locked=requireNotNull(NativeB6CatalogContract.parse(body,route))
        assertTrue(NativeB6CatalogContract.permits(locked,"passRefresh",""))
        assertFalse(NativeB6CatalogContract.permits(locked,"passRefresh","foreign"))
        body.put("passCode","JOBLY-MOB-"+"a".repeat(32))
        assertNull(NativeB6CatalogContract.parse(body,route))
        body.remove("passCode");body.put("passState","EXHAUSTED").put("passUsages",0)
        assertNotNull(NativeB6CatalogContract.parse(body,route))
        body.put("passUsages",1);assertNull(NativeB6CatalogContract.parse(body,route))
        body.remove("passUsages");body.put("passState","UNAVAILABLE")
        assertNotNull(NativeB6CatalogContract.parse(body,route))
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
    @Test fun nativeCommunityDetailRequiresMembershipAndExactRoute(){
        val route="/communities/one"
        val body=JSONObject().put("route",route).put("rows",JSONArray()).put("truncated",false)
            .put("allowed",true).put("institutionsUnavailable",false).put("heading","Community").put("summary","Description").put("membership","NONE")
        val nonMember=requireNotNull(NativeB6CatalogContract.parse(body,route))
        assertTrue(NativeB6CatalogContract.permits(nonMember,"join",""))
        assertFalse(NativeB6CatalogContract.permits(nonMember,"publish","message"))
        assertNull(NativeB6CatalogContract.parse(body,"/communities/other"))
        body.put("membership","MEMBER")
        val member=requireNotNull(NativeB6CatalogContract.parse(body,route))
        assertTrue(NativeB6CatalogContract.permits(member,"publish","message"))
        assertFalse(NativeB6CatalogContract.permits(member,"publish","x".repeat(4001)))
        assertFalse(NativeB6CatalogContract.permits(member,"join",""))
        body.put("membership","BANNED")
        val banned=requireNotNull(NativeB6CatalogContract.parse(body,route))
        assertFalse(NativeB6CatalogContract.permits(banned,"publish","message"))
        assertFalse(NativeB6CatalogContract.permits(banned,"join",""))
    }
    @Test fun eventDetailRejectsCreationAndForeignRoutes(){
        val route="/events/one"
        val body=JSONObject().put("route",route).put("rows",JSONArray()).put("truncated",false)
            .put("allowed",true).put("institutionsUnavailable",false).put("heading","Event").put("summary","Description").put("hasMedia",true).put("hasRegistration",true)
        val event=requireNotNull(NativeB6CatalogContract.parse(body,route))
        assertTrue(NativeB6CatalogContract.permits(event,"backCatalog",""))
        assertFalse(NativeB6CatalogContract.permits(event,"publish","message"))
        assertFalse(NativeB6CatalogContract.eventDetail("/events/create"))
        assertTrue(NativeB6CatalogContract.acceptsRoute("/events/create"))
        assertFalse(NativeB6CatalogContract.acceptsRoute("/events/one?foreign=1"))
        assertNull(NativeB6CatalogContract.parse(body,"/events/other"))
    }
    @Test fun socialActionsAreBoundToKnownRowsAndMembership(){
        val row=NativeB6Row("post-one","POST","Author","Text",null,0,0,true,null)
        val data=NativeB6Catalog("/communities/one",listOf(row),false,true,false,"Community","Description","MEMBER")
        val action=JSONObject().put("id","post-one").put("kind","react")
        assertTrue(NativeB6CatalogContract.permits(data,"social",action.toString()))
        assertFalse(NativeB6CatalogContract.permits(data.copy(membership="BANNED"),"social",action.toString()))
        action.put("id","other");assertFalse(NativeB6CatalogContract.permits(data,"social",action.toString()))
        val program=NativeB6Row("program","AVAILABLE","Program","Description",null,null,null)
        val mobility=NativeB6Catalog("/bons-plans/mobility/talent/programs",listOf(program),false,true,false)
        val apply=JSONObject().put("id","program").put("kind","apply").toString()
        assertTrue(NativeB6CatalogContract.permits(mobility,"social",apply))
        assertFalse(NativeB6CatalogContract.permits(mobility.copy(rows=listOf(program.copy(category="LOCKED"))),"social",apply))
    }
    @Test fun mobilityDraftRequiresVerifiedOfferAndKnownCities(){
        val city=NativeB6Row("DOUALA","CITY","Douala","",null,null,null)
        val offer=NativeB6Row("offer","OFFER","Employer","Douala",null,null,null)
        val data=NativeB6Catalog("/bons-plans/mobility/talent/request",listOf(city,offer),false,true,false)
        val v=JSONObject().put("depart","DOUALA").put("arrivee","DOUALA").put("housing","STUDIO")
        assertTrue(NativeB6CatalogContract.permits(data,"mobilityDraft",v.toString()))
        assertTrue(NativeB6CatalogContract.permits(data,"mobilitySubmit",v.toString()))
        assertFalse(NativeB6CatalogContract.permits(data.copy(providerWriteLocked=true),"mobilitySubmit",v.toString()))
        assertNotNull(NativeB6MobilityFormContract.point(city.copy(detail="{\"lat\":4.05,\"lng\":9.7}")))
        assertNull(NativeB6MobilityFormContract.point(city.copy(detail="{\"lat\":91,\"lng\":9.7}")))
        assertFalse(NativeB6CatalogContract.permits(data.copy(rows=listOf(city),allowed=false),"mobilityDraft",v.toString()))
        assertFalse(NativeB6CatalogContract.permits(data,"mobilityDraft",v.put("salary",500000).toString()))
        assertFalse(NativeB6CatalogContract.permits(data,"mobilityDraft",v.remove("salary").let{v.put("depart","UNKNOWN").toString()}))
        val metrics=JSONObject();NativeB6MobilityFormContract.metricKeys.forEach{metrics.put(it,1)}
        assertEquals(7,NativeB6MobilityFormContract.parseEstimate(metrics.toString())?.size)
        assertNull(NativeB6MobilityFormContract.parseEstimate(metrics.put("total",-1).toString()))
    }
    @Test fun providerActionsAreBoundToRoleRouteAndAssignment(){
        val id="00000000-0000-0000-0000-000000000001"
        val row=NativeB6Row(id,"TRANSPORT:IN_PROGRESS","Trip","Route",null,null,null)
        val data=NativeB6Catalog("/bons-plans/mobility/partner/validations",listOf(row),false,true,false)
        val consume=JSONObject().put("id",id).put("kind","consume").put("passCode","JOBLY-MOB-"+"a".repeat(32))
        val transition=JSONObject().put("id",id).put("kind","transition").put("status","COMPLETED")
        assertTrue(NativeB6CatalogContract.permits(data,"providerAction",consume.toString()))
        assertFalse(NativeB6CatalogContract.permits(data,"providerAction",transition.toString()))
        assertTrue(NativeB6CatalogContract.permits(data.copy(route="/bons-plans/mobility/partner/trajets"),"providerAction",transition.toString()))
        assertFalse(NativeB6CatalogContract.permits(data.copy(route="/bons-plans/mobility/partner/dossiers"),"providerAction",consume.toString()))
        assertFalse(NativeB6CatalogContract.permits(data.copy(allowed=false),"providerAction",consume.toString()))
        assertFalse(NativeB6CatalogContract.permits(data,"providerAction",consume.put("id","foreign").toString()))
    }
    @Test fun payoutProjectionAndCommissionPagingRejectOtherRoutes(){
        val row=JSONObject().put("id","payout-edit").put("category","PAYOUT_EDIT").put("title","Edit").put("detail","").put("href",JSONObject.NULL).put("memberCount",JSONObject.NULL).put("postCount",JSONObject.NULL)
        val d=JSONObject().put("provider","ORANGE_MONEY").put("phone","+237600000000")
        val p=JSONObject().put("route","/partner/payment").put("rows",JSONArray().put(row)).put("truncated",false).put("allowed",true).put("institutionsUnavailable",false).put("heading","Payments").put("summary","").put("payoutDetails",d).put("commissionPage",JSONObject().put("page",1).put("hasPrevious",false).put("hasNext",true))
        val data=requireNotNull(NativeB6CatalogContract.parse(p,"/partner/payment"))
        assertEquals("ORANGE_MONEY",data.payoutDetails?.provider)
        assertTrue(NativeB6CatalogContract.permits(data,"commissionPage","2"))
        assertFalse(NativeB6CatalogContract.permits(data,"commissionPage","3"))
        assertFalse(NativeB6CatalogContract.permits(data.copy(route="/partner/profile"),"commissionPage","2"))
        d.put("provider","OTHER");assertNull(NativeB6CatalogContract.parse(p,"/partner/payment"))
        d.put("provider","ORANGE_MONEY");p.put("route","/partner/settings");assertNull(NativeB6CatalogContract.parse(p,"/partner/settings"))
    }
    @Test fun providerSnapshotParsesRealAssignmentAndRejectsForeignRoleNavigation(){
        val prefix="/bons-plans/mobility/partner/"
        val id="00000000-0000-0000-0000-000000000001"
        val row=JSONObject().put("id",id).put("category","TRANSPORT:IN_PROGRESS").put("title","Trip").put("detail","Route").put("href",JSONObject.NULL).put("memberCount",JSONObject.NULL).put("postCount",JSONObject.NULL)
        val body=JSONObject().put("route",prefix+"trajets").put("rows",JSONArray().put(row)).put("truncated",false).put("allowed",true).put("institutionsUnavailable",false).put("heading","Trips").put("summary","Provider")
        assertNotNull(NativeB6CatalogContract.parse(body,prefix+"trajets"))
        body.put("route",prefix+"dashboard").put("providerRole","TRANSPORT")
        row.put("id","trajets").put("category","NAV").put("href",prefix+"trajets")
        assertNotNull(NativeB6CatalogContract.parse(body,prefix+"dashboard"))
        row.put("id","financements").put("href",prefix+"financements")
        assertNull(NativeB6CatalogContract.parse(body,prefix+"dashboard"))
        assertFalse(NativeB6ProviderContract.navigationRole(prefix+"logements","FINANCE"))
        val data=NativeB6Catalog(prefix+"logements",emptyList(),false,true,false,providerRole="HOUSING")
        val draft=JSONObject().put("title","Room").put("city","Douala").put("description","").put("priceAmount",JSONObject.NULL)
        assertTrue(NativeB6CatalogContract.permits(data,"providerPublish",draft.toString()))
        assertFalse(NativeB6CatalogContract.permits(data.copy(providerRole="FINANCE"),"providerPublish",draft.toString()))
        assertFalse(NativeB6CatalogContract.permits(data,"providerPublish",draft.put("priceAmount",-1).toString()))
    }
}
