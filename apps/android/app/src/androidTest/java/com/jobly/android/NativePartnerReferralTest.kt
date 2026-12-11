package com.jobly.android

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativePartnerReferralTest {
    @get:Rule val compose=createComposeRule()
    private fun payload()=JSONObject().put("route","/partner/referral").put("code","JBLY-ABC234").put("link","https://jobly.cm/join?ref=JBLY-ABC234")
    @Test fun rejectsForeignRouteAndPrivateFields(){
        assertNull(NativePartnerReferralContract.parse(payload(),"/partner/payment"))
        assertNull(NativePartnerReferralContract.parse(payload().put("payoutPhone","fixture"),"/partner/referral"))
        assertNull(NativePartnerReferralContract.parse(payload().put("link","http://jobly.cm/join?ref=JBLY-ABC234"),"/partner/referral"))
        assertNull(NativePartnerReferralContract.parse(payload().put("link","https://jobly.cm/join?ref=other"),"/partner/referral"))
        assertNull(NativePartnerReferralContract.parse(payload().put("link","https://jobly.cm/join?ref=JBLY-ABC234&other=1"),"/partner/referral"))
    }
    @Test fun copyRequiresExplicitAction(){
        val data=requireNotNull(NativePartnerReferralContract.parse(payload(),"/partner/referral"))
        var copied=""
        compose.setContent{NativePartnerReferralScreen(data,"en",{copied=it},{})}
        compose.onNodeWithText(data.link).assertExists()
        assertEquals("",copied)
        compose.onNodeWithText("Copy my link").performClick()
        compose.runOnIdle{assertEquals(data.link,copied)}
    }
    @Test fun unavailableHasNoCopyAction(){
        compose.setContent{NativePartnerReferralScreen(null,"fr",{}, {})}
        compose.onNodeWithText("Lien de parrainage indisponible.").assertExists()
        compose.onNodeWithText("Copier mon lien").assertDoesNotExist()
    }
}
