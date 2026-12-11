package com.jobly.android
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.json.JSONObject
@RunWith(AndroidJUnit4::class)
class NativeProviderRegistrationTest{
 @Test fun registrationRoleNeverGrantsOperationalAccess(){
  val nav=AlphaNativeNavigation()
  val route=NativeProviderRegistrationContract.ROUTE
  assertTrue(nav.sync("owner-1","mobility-onboarding",route,"fr"))
  assertTrue(nav.matchesB6Owner("owner-1",route))
  assertNull(AlphaRoutes.tab("mobility-onboarding","/bons-plans/mobility/partner/dossiers"))
  val row=NativeB6Row("provider-register","PROVIDER_REGISTER","Inscription",NativeProviderRegistrationContract.TERMS,null,null,null)
  val data=NativeB6Catalog(route,listOf(row),false,true,false)
  assertTrue(nav.matchesB6ProviderSnapshot(data))
  assertFalse(nav.matchesB6ProviderSnapshot(data.copy(providerRole="FINANCE")))
  val draft=JSONObject().put("providerType","HOUSING").put("legalName","Example").put("displayName","").put("registrationNumber","").put("countryCode","CM").put("city","Douala").put("contactEmail","").put("contactPhone","").put("acceptTerms",true).put("termsVersion",NativeProviderRegistrationContract.TERMS)
  val raw=JSONObject().put("id","00000000-0000-4000-8000-000000000001").put("mime","application/pdf").put("size",5).put("draft",draft.toString()).toString()
  assertTrue(NativeB6CatalogContract.permits(data,"providerKycBegin",raw))
  assertFalse(NativeB6CatalogContract.permits(data.copy(providerRole="HOUSING"),"providerKycBegin",raw))
  assertFalse(NativeB6CatalogContract.permits(data.copy(providerWriteLocked=true),"providerKycBegin",raw))
  assertFalse(NativeProviderRegistrationContract.draft(draft.put("acceptTerms",false).toString()))
 }
}
