package com.jobly.android
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.performScrollToIndex
import androidx.compose.ui.test.assertIsDisplayed
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.json.JSONObject
import org.json.JSONArray
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeJobDetailScreenTest {
    @Test fun nativeCvDraftRejectsUnexpectedFieldsAndUnauthorizedEdits(){
        val draft=JSONObject(NativeCvHubContract.limits.mapValues{""}).put("fullName","Fixture").put("summary","First line\nSecond line")
        assertTrue(NativeCvHubContract.valid(JSONObject().put("draft",draft)))
        val current=requireNotNull(NativeCvHubContract.draft(draft))
        assertTrue(NativeCvHubContract.permits("cvEditSave",draft.toString(),current))
        assertTrue(NativeCvHubContract.permits("cvEditPreview",draft.toString(),current))
        assertFalse(NativeCvHubContract.permits("cvEditSave",draft.toString(),null))
        assertFalse(NativeCvHubContract.permits("cvEditSave",JSONObject(draft.toString()).put("access_token","fixture").toString(),current))
        assertFalse(NativeCvHubContract.permits("cvEditPreview",JSONObject(draft.toString()).put("phone","1".repeat(41)).toString(),current))
        assertFalse(NativeCvHubContract.permits("cvStudio",draft.toString(),current))
    }
    @Test fun detailActionsRejectExpiredOrUnavailableOffers(){
        val offer=NativeJobsOffer("fixture","discovery","Fixture",expired=false)
        val detail=NativeJobDetailData(offer,canApply=true,saved=false,canShare=true)
        org.junit.Assert.assertTrue(NativeJobDetailContract.permits(detail,"detailApply"))
        org.junit.Assert.assertTrue(NativeJobDetailContract.permits(detail,"detailFavorite"))
        org.junit.Assert.assertFalse(NativeJobDetailContract.permits(detail.copy(offer=offer.copy(expired=true)),"detailApply"))
        org.junit.Assert.assertFalse(NativeJobDetailContract.permits(detail.copy(saved=null),"detailFavorite"))
        org.junit.Assert.assertFalse(NativeJobDetailContract.permits(detail,"submit"))
    }
    @get:Rule val compose=createComposeRule()
    private val offer=NativeJobsOffer("offer-1","recruiter","Ingénieur",match=null)
    @Test fun routeAndPresentationBounds(){
        val data=NativeJobDetailData(offer,sections=listOf(NativeJobDetailSection("missions","Missions","bullets",listOf("Construire"))))
        assertTrue(NativeJobDetailContract.valid(data))
        assertFalse(NativeJobDetailContract.valid(data.copy(offer=offer.copy(id="../admin"))))
        assertFalse(NativeJobDetailContract.valid(data.copy(sections=listOf(NativeJobDetailSection("x","X","html",listOf("bad"))))))
    }
    @Test fun snapshotAndSessionBoundaries(){
        val row=JSONObject().put("id","offer-1").put("source","recruiter").put("title","Ingénieur")
        val snapshot=JSONObject().put("offer",row).put("sections",JSONArray()).put("criteria",JSONArray()).put("facts",JSONArray()).put("truncated",false)
        assertEquals(offer,NativeJobDetailSnapshot.parse(snapshot)?.offer)
        assertNull(NativeJobDetailSnapshot.parse(JSONObject(snapshot.toString()).put("token","forbidden")))
        assertNull(NativeJobDetailSnapshot.parse(JSONObject(snapshot.toString()).put("offer",JSONObject(row.toString()).put("id","../admin"))))
        val nav=AlphaNativeNavigation()
        val route="/jobs/offer-1?source=recruiter"
        assertTrue(nav.sync("owner-1","talent",route,"fr"))
        assertTrue(nav.matchesDetailOwner("owner-1",route))
        assertFalse(nav.matchesDetailOwner("owner-2",route))
        assertFalse(nav.matchesDetailOwner("owner-1","/jobs/offer-1?source=discovery"))
        nav.reset()
        assertFalse(nav.matchesDetailOwner("owner-1",route))
    }
    @Test fun detailFullFallbackIsExplicit(){
        var opened=false
        compose.setContent{AlphaDesignTheme("light"){NativeJobDetailScreen(NativeJobDetailData(offer),"fr",{opened=true},{})}}
        compose.onNodeWithText("Ingénieur").assertIsDisplayed()
        compose.onNodeWithTag("native-job-detail-full").performClick()
        compose.runOnIdle{assertTrue(opened)}
    }

    @Test fun reviewOverviewNeverSubmitsAndRejectsPrivatePayload(){
        val row=JSONObject().put("id","app-1").put("title","Ingénieur").put("company","Fixture").put("status","USER_REVIEW").put("channel","EMAIL").put("hasLetter",true).put("hasCv",false).put("hasRecipient",true)
        val data=requireNotNull(NativeApplicationReviewContract.parse(row))
        assertNull(NativeApplicationReviewContract.parse(JSONObject(row.toString()).put("letterText","private")))
        assertNull(NativeApplicationReviewContract.parse(JSONObject(row.toString()).put("id","../admin")))
        val nav=AlphaNativeNavigation()
        val route="/applications/review/app-1"
        assertTrue(nav.sync("owner-1","talent",route,"fr"))
        assertTrue(nav.matchesReviewOwner("owner-1",route))
        assertFalse(nav.matchesReviewOwner("owner-2",route))
        assertFalse(nav.matchesReviewOwner("owner-1","/applications/review/app-2"))
        var opened=false
        compose.setContent{AlphaDesignTheme("light"){NativeApplicationReviewScreen(data,"fr",{opened=true})}}
        compose.onNodeWithText("À relire avant envoi").assertIsDisplayed()
        compose.onNodeWithTag("native-review-full").performClick()
        compose.runOnIdle{assertTrue(opened)}
    }

    @Test fun timelineShowsOnlyRecordedMilestonesAndSeparatesScheduledInterview(){
        val row=JSONObject().put("id","app-1").put("title","Fixture tracking").put("status","INTERVIEW").put("createdAt","2026-12-01T10:00:00.000Z").put("submittedAt","2026-12-02T10:00:00.000Z").put("interviewAt","2026-12-20T10:00:00.000Z")
        val data=requireNotNull(NativeApplicationTimelineContract.parse(row))
        assertEquals(listOf("created","submitted"),NativeApplicationTimelineContract.milestones(data).map{it.first})
        assertNull(NativeApplicationTimelineContract.parse(JSONObject(row.toString()).put("viewedAt","2026-02-30T10:00:00.000Z")))
        assertNull(NativeApplicationTimelineContract.parse(JSONObject(row.toString()).put("proofUrl","https://private.invalid")))
        val nav=AlphaNativeNavigation()
        assertTrue(nav.sync("owner-1","talent","/candidatures","fr"))
        assertTrue(nav.matchesTimelineOwner("owner-1"))
        assertFalse(nav.matchesTimelineOwner("owner-2"))
        nav.reset();assertFalse(nav.matchesTimelineOwner("owner-1"))
        var opened=false
        compose.setContent{AlphaDesignTheme("light"){NativeApplicationTimelineScreen(data,"fr",{opened=true})}}
        compose.onNodeWithText("Jalons enregistrés").assertExists()
        compose.onNodeWithText("Consultée").assertDoesNotExist()
        compose.onNodeWithTag("native-application-timeline").performScrollToIndex(6)
        compose.onNodeWithTag("native-timeline-full").performClick()
        compose.runOnIdle{assertTrue(opened)}
    }

    @Test fun privateEditorRequiresExplicitConsentAndRejectsInvalidContent(){
        val row=JSONObject().put("id","app-1").put("title","Fixture").put("company","Fixture").put("status","USER_REVIEW").put("channel","EMAIL").put("hasLetter",true).put("hasCv",true).put("hasRecipient",true)
        val payload=JSONObject().put("review",row).put("letter","Fixture letter").put("cv","Fixture CV").put("recipient","fixture@example.invalid").put("subject","Fixture subject").put("eligible",true)
        val data=requireNotNull(NativeApplicationEditorContract.parse(payload))
        assertTrue(NativeApplicationEditorContract.canConfirm(data,data.letter))
        assertFalse(NativeApplicationEditorContract.canConfirm(data," "))
        assertFalse(NativeApplicationEditorContract.canConfirm(data.copy(eligible=false),data.letter))
        assertNull(NativeApplicationEditorContract.parse(JSONObject(payload.toString()).put("token","not allowed")))
        assertNull(NativeApplicationEditorContract.parse(JSONObject(payload.toString()).put("letter","x".repeat(30001))))
        var action:String?=null
        var value:String?=null
        compose.setContent{AlphaDesignTheme("light"){NativeApplicationEditorScreen(data,"fr",{a,v->action=a;value=v})}}
        compose.onNodeWithTag("native-review-editor").performScrollToIndex(5)
        compose.onNodeWithTag("native-review-confirm").assertIsNotEnabled()
        compose.onNodeWithTag("native-review-editor").performScrollToIndex(4)
        compose.onNodeWithTag("native-review-consent").performClick()
        compose.onNodeWithTag("native-review-editor").performScrollToIndex(5)
        compose.onNodeWithTag("native-review-confirm").assertIsEnabled().performClick()
        compose.runOnIdle{assertEquals("reviewConfirm",action);assertEquals("Fixture letter",value)}
    }

    @Test fun trackingActionsRespectCandidateStatusAndRejectInvalidPayloads(){
        val draft=NativeApplicationTimelineData("app-1","Fixture",null,"DISCOVERED",null,null,null,null,"CANDIDATE")
        val sent=draft.copy(status="SUBMITTED")
        assertTrue(NativeApplicationTimelineContract.permits(draft,"timelineProof","https://example.invalid/proof"))
        assertFalse(NativeApplicationTimelineContract.permits(draft,"timelineProof","javascript:alert(1)"))
        assertFalse(NativeApplicationTimelineContract.permits(draft,"timelineProof","https://user:secret@example.invalid/proof"))
        assertFalse(NativeApplicationTimelineContract.permits(draft,"timelineDecision","OFFER"))
        assertTrue(NativeApplicationTimelineContract.permits(sent,"timelineInterview","2026-12-20T00:00:00.000Z"))
        assertFalse(NativeApplicationTimelineContract.permits(sent,"timelineInterview","2026-02-30T00:00:00.000Z"))
        assertTrue(NativeApplicationTimelineContract.permits(sent,"timelineDecision","REJECTED"))
        assertFalse(NativeApplicationTimelineContract.permits(sent.copy(statusSource="RECRUITER"),"timelineDecision","OFFER"))
        assertFalse(NativeApplicationTimelineContract.permits(sent.copy(statusSource=null),"timelineDecision","OFFER"))
        assertFalse(NativeApplicationTimelineContract.permits(sent.copy(status="OFFER"),"timelineDecision","REJECTED"))
    }

    @Test fun journeyRecordedEvidenceAndScenariosAndRecoveryAreBounded(){
        val evidence=JSONObject().put("id","e-1").put("title","Recorded evidence").put("verified",false).put("metric","Revenue").put("value",12.5)
        val scenario=JSONObject().put("id","s-1").put("title","Alternative").put("targetRole","Engineer")
        val payload=JSONObject().put("evidenceRows",JSONArray().put(evidence)).put("scenarioRows",JSONArray().put(scenario)).put("missingData",JSONArray().put("Education"))
        val result=requireNotNull(NativeCareerJourneyContract.parse(payload))
        assertEquals(false,result.evidenceRows.single().verified);assertEquals("Engineer",result.scenarioRows.single().targetRole);assertEquals(listOf("Education"),result.missingData)
        assertNull(NativeCareerJourneyContract.parse(JSONObject(payload.toString()).put("evidenceRows",JSONArray().put(JSONObject(evidence.toString()).put("storageUrl","private")))))
        val recovery=requireNotNull(NativeCareerJourneyContract.parse(JSONObject().put("state","recovery").put("recoveryState","uncertain").put("canRetryEvidence",true)))
        assertTrue(NativeCareerJourneyContract.permitsAction(recovery,"journeyRecoveryRetry"))
        assertFalse(NativeCareerJourneyContract.permitsAction(recovery,"careerGps"))
        assertFalse(NativeCareerJourneyContract.permits(recovery,JSONObject().put("action","REASSESS").toString()))
        assertNull(NativeCareerJourneyContract.parse(JSONObject().put("state","error").put("readiness",50)))
        compose.setContent{AlphaDesignTheme("light"){NativeJourneyEvidenceCard(result.evidenceRows.single(),"fr")}}
        compose.onNodeWithText("Non vérifiée").assertIsDisplayed()
    }
    @Test fun careerJourneyUsesRecordedValuesAndRejectsPrivatePayload(){
        val row=JSONObject().put("readiness",65).put("gaps",3).put("missions",2).put("goals",1).put("followUp",false).put("nextAction","Fixture priority")
        val data=requireNotNull(NativeCareerJourneyContract.parse(row))
        assertEquals(65,data.readiness)
        assertEquals(false,data.followUp)
        assertNull(NativeCareerJourneyContract.parse(JSONObject(row.toString()).put("readiness",101)))
        assertNull(NativeCareerJourneyContract.parse(JSONObject(row.toString()).put("readiness",12.5)))
        assertNull(NativeCareerJourneyContract.parse(JSONObject(row.toString()).put("evidence",JSONArray())))
        assertNull(NativeCareerJourneyContract.parse(JSONObject(row.toString()).put("token","not allowed")))
        assertNull(NativeCareerJourneyContract.parse(JSONObject())?.readiness)
        val nav=AlphaNativeNavigation()
        assertTrue(nav.sync("owner-1","talent","/career-journey","fr"))
        assertTrue(nav.matchesCareerJourneyOwner("owner-1"))
        assertFalse(nav.matchesCareerJourneyOwner("owner-2"))
        nav.reset();assertFalse(nav.matchesCareerJourneyOwner("owner-1"))
        var action:String?=null
        compose.setContent{AlphaDesignTheme("light"){NativeCareerJourneyScreen(data,"fr",{action=it})}}
        compose.onNodeWithText("65 %").assertIsDisplayed()
        compose.onNodeWithTag("native-career-journey").performScrollToIndex(3)
        compose.onNodeWithTag("native-career-full").performClick()
        compose.runOnIdle{assertEquals("web",action)}
    }

    @Test fun careerProjectionsRejectWrongRouteAndInvalidScores(){
        val rows=JSONArray().put(JSONObject().put("title","Fixture step").put("detail","Fixture action").put("done",false))
        val gps=JSONObject().put("kind","gps").put("readiness",65.5).put("currentLevel",2).put("targetLevel",3).put("gapCount",2).put("rows",rows).put("truncated",false)
        val projection=requireNotNull(NativeCareerProjectionContract.parse(gps,"/career-gps"))
        assertEquals(65.5,projection.readiness!!,0.0)
        assertEquals(false,projection.rows.single().done)
        assertNull(NativeCareerProjectionContract.parse(gps,"/career-gap"))
        assertNull(NativeCareerProjectionContract.parse(JSONObject(gps.toString()).put("readiness",101),"/career-gps"))
        assertNull(NativeCareerProjectionContract.parse(JSONObject(gps.toString()).put("token","forbidden"),"/career-gps"))
        val gap=JSONObject().put("kind","gap").put("rows",JSONArray().put(JSONObject().put("title","Fixture gap"))).put("truncated",false)
        assertNull(requireNotNull(NativeCareerProjectionContract.parse(gap,"/career-gap")).readiness)
        val readiness=JSONObject().put("kind","readiness").put("rows",JSONArray().put(JSONObject().put("title","Fixture dimension").put("score",70.25))).put("truncated",false)
        assertEquals(70.25,requireNotNull(NativeCareerProjectionContract.parse(readiness,"/readiness")).rows.single().score!!,0.0)
        val nav=AlphaNativeNavigation()
        assertTrue(nav.sync("owner-1","talent","/career-gps","fr"))
        assertTrue(nav.matchesCareerProjectionOwner("owner-1","/career-gps"))
        assertFalse(nav.matchesCareerProjectionOwner("owner-2","/career-gps"))
        assertFalse(nav.matchesCareerProjectionOwner("owner-1","/career-gap"))
        nav.reset();assertFalse(nav.matchesCareerProjectionOwner("owner-1","/career-gps"))
    }
    @Test fun careerStatusNeverCarriesPrivateRowsOrEnablesBusinessActions(){
        for((route,kind) in NativeCareerProjectionContract.routes){
            for(state in listOf("loading","error")){
                val raw=JSONObject().put("kind",kind).put("state",state)
                val data=requireNotNull(NativeCareerProjectionContract.parse(raw,route))
                assertEquals(state,data.screenState);assertTrue(data.rows.isEmpty());assertTrue(data.radarOffers.isEmpty());assertNull(data.readiness)
                assertNull(NativeCareerProjectionContract.parse(JSONObject(raw.toString()).put("rows",JSONArray()),route))
                assertNull(NativeCareerProjectionContract.parse(JSONObject(raw.toString()).put("state","expired"),route))
            }
        }
        var action=""
        compose.setContent{AlphaDesignTheme("light"){NativeCareerProjectionScreen(NativeCareerProjectionContract.empty("gps","expired"),"fr",{action=it})}}
        compose.onNodeWithText("Votre analyse doit être actualisée.").assertIsDisplayed()
        compose.onNodeWithTag("native-career-retry").performClick()
        compose.runOnIdle{assertEquals("refresh",action)}
        compose.onNodeWithTag("native-career-primary").assertDoesNotExist()
    }
    @Test fun careerEvidenceAndRoadmapStepsAreRouteBound(){
        val gps=JSONObject().put("kind","gps").put("rows",JSONArray().put(JSONObject().put("title","Fixture").put("step",3))).put("truncated",false)
        assertEquals(3,requireNotNull(NativeCareerProjectionContract.parse(gps,"/career-gps")).rows.single().step)
        val duplicate=JSONObject(gps.toString()).put("rows",JSONArray().put(JSONObject().put("title","First").put("step",3)).put(JSONObject().put("title","Second").put("step",3)))
        assertNull(NativeCareerProjectionContract.parse(duplicate,"/career-gps"))
        val row=JSONObject().put("title","Fixture dimension").put("score",70).put("evidence",JSONArray().put("Fixture evidence"))
        val readiness=JSONObject().put("kind","readiness").put("rows",JSONArray().put(row)).put("truncated",false)
        assertEquals(listOf("Fixture evidence"),requireNotNull(NativeCareerProjectionContract.parse(readiness,"/readiness")).rows.single().evidence)
        assertNull(NativeCareerProjectionContract.parse(JSONObject(readiness.toString()).put("kind","gap"),"/career-gap"))
        row.put("evidence",JSONArray().put("x".repeat(401)))
        assertNull(NativeCareerProjectionContract.parse(readiness,"/readiness"))
        assertTrue("refresh" in NativeCareerProjectionContract.ctaActions)
    }
    @Test fun nativeGapProjectionShowsRecordedRowAndExplicitFallback(){
        val row=NativeCareerProjection("gap",null,null,null,1,null,listOf(NativeCareerRow("Fixture gap",null,null,null)),false)
        var action:String?=null
        compose.setContent{AlphaDesignTheme("light"){NativeCareerProjectionScreen(row,"fr",{action=it})}}
        compose.onNodeWithTag("native-career-projection").performScrollToIndex(3)
        compose.onNodeWithText("Fixture gap").assertIsDisplayed()
        compose.onNodeWithTag("native-career-projection").performScrollToIndex(4)
        compose.onNodeWithTag("native-projection-full").performClick()
        compose.runOnIdle{assertEquals("web",action)}
    }

    @Test fun radarRejectsUnknownSourceDuplicateAndInvalidScore(){
        val offer=JSONObject().put("id","offer-1").put("source","discovery").put("title","Fixture offer").put("score",null as Any?).put("expiresAt",System.currentTimeMillis()+60000)
        val row=JSONObject().put("kind","radar").put("rows",JSONArray()).put("offers",JSONArray().put(offer)).put("goals",JSONArray().put("Fixture goal")).put("sampleSize",1).put("truncated",false)
        val data=requireNotNull(NativeCareerProjectionContract.parse(row,"/opportunity-radar"))
        assertEquals("/jobs/offer-1?source=discovery",data.radarOffers.single().route)
        assertNull(data.radarOffers.single().score)
        assertNull(NativeCareerProjectionContract.parse(row,"/career-gap"))
        assertNull(NativeCareerProjectionContract.parse(JSONObject(row.toString()).put("offers",JSONArray().put(offer).put(offer)).put("sampleSize",2),"/opportunity-radar"))
        assertNull(NativeCareerProjectionContract.parse(JSONObject(row.toString()).put("offers",JSONArray().put(JSONObject(offer.toString()).put("source","external"))),"/opportunity-radar"))
        assertNull(NativeCareerProjectionContract.parse(JSONObject(row.toString()).put("offers",JSONArray().put(JSONObject(offer.toString()).put("score",101))),"/opportunity-radar"))
        assertNull(NativeCareerProjectionContract.parse(JSONObject(row.toString()).put("offers",JSONArray().put(JSONObject(offer.toString()).put("token","forbidden"))),"/opportunity-radar"))
        var selected:String?=null
        compose.setContent{AlphaDesignTheme("light"){NativeCareerProjectionScreen(data,"fr",{}, {selected=it})}}
        compose.onNodeWithTag("native-career-projection").performScrollToIndex(2)
        compose.onNodeWithTag("native-radar-offer-discovery-offer-1").performClick()
        compose.runOnIdle{assertEquals("/jobs/offer-1?source=discovery",selected)}
    }

    @Test fun expiredRadarOfferCannotBeOpened(){
        val offer=NativeRadarOffer("expired-1","discovery","Fixture expired offer",null,null,null,null,null,1L)
        assertFalse(NativeCareerProjectionContract.isAvailable(offer,1L))
        assertTrue(NativeCareerProjectionContract.isAvailable(offer,0L))
        assertTrue(NativeCareerProjectionContract.isAvailable(offer.copy(expiresAt=null),Long.MAX_VALUE))
        val data=NativeCareerProjection("radar",null,null,null,null,null,emptyList(),false,listOf(offer),emptyList(),null,1)
        var selected:String?=null
        compose.setContent{AlphaDesignTheme("light"){NativeCareerProjectionScreen(data,"fr",{}, {selected=it})}}
        compose.onNodeWithTag("native-career-projection").performScrollToIndex(2)
        compose.onNodeWithText("Offre expirée").assertIsDisplayed()
        compose.onNodeWithTag("native-radar-offer-discovery-expired-1").assertIsNotEnabled()
        compose.runOnIdle{assertNull(selected)}
    }

    @Test fun journeyManagementRejectsForeignMissionAndInvalidTransition(){
        val mission=JSONObject().put("id","m-1").put("title","Fixture mission").put("status","PROPOSED").put("progress",0)
        val row=JSONObject().put("missionRows",JSONArray().put(mission)).put("goalRows",JSONArray()).put("followUp",false)
        val data=requireNotNull(NativeCareerJourneyContract.parse(row))
        fun update(id:String,status:String,action:String)=JSONObject().put("action","UPDATE_MISSION").put("missionId",id).put("expectedStatus",status).put("missionAction",action).toString()
        assertTrue(NativeCareerJourneyContract.permits(data,update("m-1","PROPOSED","ACCEPT")))
        assertFalse(NativeCareerJourneyContract.permits(data,update("m-2","PROPOSED","ACCEPT")))
        assertFalse(NativeCareerJourneyContract.permits(data,update("m-1","ACCEPTED","COMPLETE")))
        assertFalse(NativeCareerJourneyContract.permits(data,update("m-1","PROPOSED","COMPLETE")))
        assertFalse(NativeCareerJourneyContract.permits(data,JSONObject().put("action","CREATE_MISSION").put("title","Fixture").put("objective"," ").toString()))
        assertTrue(NativeCareerJourneyContract.permits(data,JSONObject().put("action","CREATE_GOAL").put("title","Fixture goal").put("description","").toString()))
        assertTrue(NativeCareerJourneyContract.permits(data,JSONObject().put("action","FOLLOW_UP").put("consentFollowUp",true).toString()))
        assertFalse(NativeCareerJourneyContract.permits(data,JSONObject().put("action","FOLLOW_UP").put("consentFollowUp",false).toString()))
        assertNull(NativeCareerJourneyContract.parse(JSONObject(row.toString()).put("missionRows",JSONArray().put(mission).put(mission))))
    }

    @Test fun nativeFieldDeclarationRejectsForeignMissionAndUnverifiedClaims(){
        val mission=NativeJourneyMission("m-1","Fixture",null,"ACCEPTED",0)
        val data=NativeCareerJourneyData(null,null,1,0,false,null,listOf(mission))
        val row=JSONObject().put("action","ADD_EVIDENCE").put("missionId","m-1").put("title","Fixture result").put("description","Recorded observation").put("metric","Volume").put("value",12.5).put("unit","units")
        assertTrue(NativeCareerJourneyContract.permits(data,row.toString()))
        assertFalse(NativeCareerJourneyContract.permits(data,JSONObject(row.toString()).put("missionId","m-2").toString()))
        assertFalse(NativeCareerJourneyContract.permits(data,JSONObject(row.toString()).put("verified",true).toString()))
        assertFalse(NativeCareerJourneyContract.permits(data,JSONObject(row.toString()).put("storageUrl","https://example.invalid/file").toString()))
        assertFalse(NativeCareerJourneyContract.permits(data,JSONObject(row.toString()).put("value",1e13).toString()))
        assertFalse(NativeCareerJourneyContract.permits(data,JSONObject(row.toString()).put("metric","").toString()))
        assertTrue(NativeCareerJourneyContract.permits(data,JSONObject(row.toString()).put("metric","").put("unit","").put("value",JSONObject.NULL).toString()))
    }

    @Test fun periodicReviewRequiresActualEntitlementConsentAndFrequency(){
        val recommendation=JSONObject().put("id","r-1").put("title","Fixture learning").put("alternatives",JSONArray().put("Fixture alternative"))
        val review=JSONObject().put("id","review-1").put("summary","Fixture review").put("frequency","WEEKLY").put("periodStart","2026-12-01").put("periodEnd","2026-12-08").put("completed",2).put("pending",1)
        val row=JSONObject().put("followUp",true).put("reviewFrequency","WEEKLY").put("canPeriodicReview",true).put("recommendationRows",JSONArray().put(recommendation)).put("reviewRows",JSONArray().put(review))
        val data=requireNotNull(NativeCareerJourneyContract.parse(row))
        assertEquals("Fixture learning",data.recommendationRows.single().title)
        assertEquals(2,data.reviewRows.single().completed)
        val create=JSONObject().put("action","CREATE_REVIEW").toString()
        val change=JSONObject().put("action","REVIEW_FREQUENCY").put("reviewFrequency","MONTHLY").toString()
        assertTrue(NativeCareerJourneyContract.permits(data,create))
        assertTrue(NativeCareerJourneyContract.permits(data,change))
        assertFalse(NativeCareerJourneyContract.permits(data.copy(followUp=false),create))
        assertFalse(NativeCareerJourneyContract.permits(data.copy(canPeriodicReview=false),change))
        assertFalse(NativeCareerJourneyContract.permits(data.copy(reviewFrequency="OFF"),create))
        assertFalse(NativeCareerJourneyContract.permits(data.copy(reviewFrequency=null),create))
        assertNull(NativeCareerJourneyContract.parse(JSONObject(row.toString()).put("reviewRows",JSONArray().put(JSONObject(review.toString()).put("periodEnd","2026-02-30")))))
        assertNull(NativeCareerJourneyContract.parse(JSONObject(row.toString()).put("recommendationRows",JSONArray().put(JSONObject(recommendation.toString()).put("storageUrl","https://example.invalid/private")))))
    }
}
