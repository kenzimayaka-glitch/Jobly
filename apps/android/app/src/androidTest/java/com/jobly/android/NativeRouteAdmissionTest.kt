package com.jobly.android

import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.junit.runners.Parameterized

/** Individual route admission checks, not a claim of business or visual parity. */
@RunWith(Parameterized::class)
class NativeRouteAdmissionTest(private val declared:String,private val route:String,private val role:String,private val gate:String){
 @Test fun admissionAndNegativeBoundary(){
  val origin="https://jobly.test"
  when(gate){
   "login"->{assertTrue(declared,NativeLoginContract.accepts(origin+route,origin));assertFalse(NativeLoginContract.accepts("https://other.test"+route,origin))}
   "activation"->{assertTrue(declared,NativeActivationContract.accepts(origin+route,origin));assertFalse(NativeActivationContract.accepts(origin+route+"?code=123456",origin))}
   "recovery"->{assertTrue(declared,NativeRecoveryContract.accepts(origin+route,origin));assertFalse(NativeRecoveryContract.accepts(origin+route+"?code=123456",origin))}
   "public"->{assertEquals(declared,route,NativePublicRoutes.resolve(origin+route,origin));assertNull(NativePublicRoutes.resolve("https://other.test"+route,origin))}
   "ecosystem"->{assertTrue(declared,NativeEcosystemContract.accepts(origin+route,origin));assertFalse(NativeEcosystemContract.accepts("https://other.test"+route,origin));assertFalse(NativeEcosystemContract.validAction("admin"))}
   "pass"->{assertNotNull(declared,NativePublicPassContract.code(route));assertNull(NativePublicPassContract.code(route+"x"))}
   else->{
    val nav=AlphaNativeNavigation()
    assertTrue(declared,nav.sync("fixture-owner",role,route,"fr"))
    assertEquals(route,nav.state?.route)
    assertNull(AlphaRoutes.tab(role,"/../admin"))
    if(gate=="b6"){
     assertTrue(NativeB6CatalogContract.acceptsRoute(route))
     assertTrue(nav.matchesB6Owner("fixture-owner",route))
     assertFalse(nav.matchesB6Owner("other-owner",route))
    }else when(declared){
     "/recruiter/jobs"->{assertTrue(nav.matchesRecruiter("fixture-owner"));assertFalse(nav.matchesRecruiter("other-owner"))}
     "/dashboard"->{assertTrue(nav.matchesOwner("fixture-owner"));assertFalse(nav.matchesOwner("other-owner"))}
     "/jobs"->{assertTrue(nav.matchesJobsOwner("fixture-owner"));assertFalse(nav.matchesJobsOwner("other-owner"))}
     "/jobs/[id]"->{assertTrue(nav.matchesDetailOwner("fixture-owner",route));assertFalse(nav.matchesDetailOwner("other-owner",route))}
     "/applications/review/[id]"->{assertTrue(nav.matchesReviewOwner("fixture-owner",route));assertFalse(nav.matchesReviewOwner("other-owner",route))}
     "/candidatures"->{assertTrue(nav.matchesTimelineOwner("fixture-owner"));assertFalse(nav.matchesTimelineOwner("other-owner"))}
     "/talent/cvs"->{assertTrue(nav.matchesCvOwner("fixture-owner"));assertFalse(nav.matchesCvOwner("other-owner"))}
     "/career-journey"->{assertTrue(nav.matchesCareerJourneyOwner("fixture-owner"));assertFalse(nav.matchesCareerJourneyOwner("other-owner"))}
     "/career-gap","/career-gps","/readiness","/opportunity-radar"->{assertTrue(nav.matchesCareerProjectionOwner("fixture-owner",route));assertFalse(nav.matchesCareerProjectionOwner("other-owner",route))}
    }
    nav.reset()
    assertNull(nav.state)
   }
  }
 }
 companion object{
  @JvmStatic @Parameterized.Parameters(name="{0}")
  fun cases():Collection<Array<String>> = listOf(
   arrayOf("/applications/review/[id]","/applications/review/fixture-1","talent","navigation"),
   arrayOf("/auth/activation","/auth/activation","talent","activation"),
   arrayOf("/auth/recovery","/auth/recovery","talent","recovery"),
   arrayOf("/bons-plans/mobility","/bons-plans/mobility","talent","b6"),
   arrayOf("/bons-plans/mobility/partner/dashboard","/bons-plans/mobility/partner/dashboard","mobility-FINANCE","b6"),
   arrayOf("/bons-plans/mobility/partner/demandes","/bons-plans/mobility/partner/demandes","mobility-HOUSING","b6"),
   arrayOf("/bons-plans/mobility/partner/dossiers","/bons-plans/mobility/partner/dossiers","mobility-FINANCE","b6"),
   arrayOf("/bons-plans/mobility/partner/financements","/bons-plans/mobility/partner/financements","mobility-FINANCE","b6"),
   arrayOf("/bons-plans/mobility/partner/logements","/bons-plans/mobility/partner/logements","mobility-HOUSING","b6"),
   arrayOf("/bons-plans/mobility/partner/rapports","/bons-plans/mobility/partner/rapports","mobility-FINANCE","b6"),
   arrayOf("/bons-plans/mobility/partner/trajets","/bons-plans/mobility/partner/trajets","mobility-TRANSPORT","b6"),
   arrayOf("/bons-plans/mobility/partner/validations","/bons-plans/mobility/partner/validations","mobility-TRANSPORT","b6"),
   arrayOf("/bons-plans/mobility/talent/pass","/bons-plans/mobility/talent/pass","talent","b6"),
   arrayOf("/bons-plans/mobility/talent/programs","/bons-plans/mobility/talent/programs","talent","b6"),
   arrayOf("/bons-plans/mobility/talent/request","/bons-plans/mobility/talent/request","talent","b6"),
   arrayOf("/bons-plans/mobility/talent/status","/bons-plans/mobility/talent/status","talent","b6"),
   arrayOf("/bons-plans","/bons-plans","talent","b6"),
   arrayOf("/campus","/campus","talent","b6"),
   arrayOf("/candidatures","/candidatures","talent","navigation"),
   arrayOf("/career-gap","/career-gap","talent","navigation"),
   arrayOf("/career-gps","/career-gps","talent","navigation"),
   arrayOf("/career-journey","/career-journey","talent","navigation"),
   arrayOf("/communities/[id]","/communities/fixture-1","talent","b6"),
   arrayOf("/communities","/communities","talent","b6"),
   arrayOf("/dashboard","/dashboard","talent","navigation"),
   arrayOf("/decouvrir-jobly","/decouvrir-jobly","talent","public"),
   arrayOf("/download","/download","talent","public"),
   arrayOf("/ecosystem","/ecosystem","talent","ecosystem"),
   arrayOf("/events/[id]","/events/fixture-1","talent","b6"),
   arrayOf("/events/create","/events/create","talent","b6"),
   arrayOf("/events","/events","talent","b6"),
   arrayOf("/events/payment/[paymentId]","/events/payment/fixture-1","talent","b6"),
   arrayOf("/institution/login","/institution/login","talent","login"),
   arrayOf("/institution/mobility","/institution/mobility","institution","b6"),
   arrayOf("/institution","/institution","institution","b6"),
   arrayOf("/jobs/[id]","/jobs/fixture-1?source=discovery","talent","navigation"),
   arrayOf("/jobs","/jobs","talent","navigation"),
   arrayOf("/legal/privacy","/legal/privacy","talent","public"),
   arrayOf("/legal/terms","/legal/terms","talent","public"),
   arrayOf("/opportunity-radar","/opportunity-radar","talent","navigation"),
   arrayOf("/recruiter/jobs","/recruiter/jobs","recruiter","recruiter"),
   arrayOf("/","/","talent","login"),
   arrayOf("/partner/kyc","/partner/kyc","partner","b6"),
   arrayOf("/partner/login","/partner/login","talent","login"),
   arrayOf("/partner/onboarding","/partner/onboarding","partner","b6"),
   arrayOf("/partner","/partner","partner","b6"),
   arrayOf("/partner/payment","/partner/payment","partner","b6"),
   arrayOf("/partner/profile","/partner/profile","partner","b6"),
   arrayOf("/partner/referral","/partner/referral","partner","b6"),
   arrayOf("/partner/settings","/partner/settings","partner","b6"),
   arrayOf("/pass/[code]","/pass/JOBLY-MOB-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","talent","pass"),
   arrayOf("/readiness","/readiness","talent","navigation"),
   arrayOf("/talent/cvs","/talent/cvs","talent","navigation")
  )
 }
}
