package com.jobly.android

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.util.concurrent.CopyOnWriteArrayList

/** The fake transport never contacts Google, a mail server or a real Jobly account. */
class JoblyGmailReturnTest {
    @get:Rule val ui=createComposeRule()
    private val origin=BuildConfig.JOBLY_BASE_URL

    @Test fun callbackAcceptsOnlyTheFourServerOutcomes(){
        for(query in listOf("gmail=connected","gmail=error&reason=access_denied",
                "gmail=error&reason=oauth_failed","gmail=error&reason=send_permission_required")){
            val entry=checkNotNull(nativeEntry("$origin/jobs?$query"))
            assertTrue(entry.gmailStatus)
            assertFalse(entry.jobs)
            assertNull(entry.offer)
            assertTrue(entry.share.isEmpty())
        }
        assertTrue(nativeEntry("$origin/jobs")?.jobs==true)
        for(url in listOf("$origin/jobs?gmail=connected&code=foo","$origin/jobs?gmail=connected#anything",
            "$origin/jobs?gmail=connected&gmail=error","$origin/jobs?gmail=error&reason=other",
            "$origin/jobs?gmail=connected&next=/admin","$origin/jobs?access_token=fixture",
            "$origin.evil.invalid/jobs?gmail=connected","$origin@evil.invalid/jobs?gmail=connected",
            "$origin/jobs?gmail=%63onnected","$origin/jobs?gmail=error",
            origin.replace("https:","http:")+"/jobs?gmail=connected")){
            assertNull(url,nativeEntry(url))
        }
    }

    @Test fun refreshCannotReplaySurviveCancellationOrCrossSessions(){
        val first=GmailBrowserReturn(10)
        val second=GmailBrowserReturn(20)
        assertFalse(first.resume(1L))
        first.start(100L)
        assertTrue(first.resume(110L))
        assertFalse(first.resume(120L))
        first.start(200L)
        first.cancel()
        assertFalse(first.resume(210L))
        first.start(300L)
        second.start(310L)
        assertFalse(first.resume(320L))
        first.cancel()
        assertTrue(second.resume(330L))
        first.start(700L)
        assertFalse(first.resume(699L))
        first.start(1000L)
        assertFalse(first.resume(601001L))
    }

    private fun checkStatus(query:String,connected:Boolean){
        val reads=CopyOnWriteArrayList<String>()
        val api=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                if(path=="/auth/username/login")return JSONObject().put("access_token","fixture")
                assertEquals("fixture",bearer)
                assertEquals("GET",method)
                assertNull(body)
                if(path=="/me")return JSONObject("""{"user":{"role":"talent","authUserId":"person"}}""")
                reads.add(path)
                assertEquals("/talent/gmail/status",path)
                return JSONObject().put("connected",connected).put("email",if(connected)"qa@example.invalid" else "")
            }
        }
        val session=JoblySession(api)
        runBlocking{session.login("fixture","local")}
        val incoming=checkNotNull(nativeEntry("$origin/jobs?$query"))
        ui.setContent{AlphaDesignTheme("light",motion=false){JoblyDesk(session,incoming){}}}
        ui.waitUntil(10000){ui.onAllNodesWithTag("ready"+Desk.GMAIL.route).fetchSemanticsNodes().isNotEmpty()}
        val label=if(connected)hasText("Account connected") or hasText("Compte connecté")
            else hasText("No connected account") or hasText("Aucun compte connecté")
        ui.onNode(label).assertExists()
        assertEquals(listOf("/talent/gmail/status"),reads.toList())
    }

    @Test fun forgedSuccessDoesNotDisplayAnUnlinkedMailbox(){
        checkStatus("gmail=connected",false)
    }

    @Test fun cancelDoesNotDiscardAnExistingMailbox(){
        checkStatus("gmail=error&reason=access_denied",true)
    }

    @Test fun malformedAddressesNeverRequestAnOtp()=runBlocking{
        val sent=mutableListOf<String>()
        val transport=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
                assertEquals("/auth/android-signup",path)
                assertEquals("POST",method)
                sent.add(checkNotNull(body).getString("email"))
                return JSONObject().put("requested","true")
            }
        }
        val form=Enrolment(transport)
        for(value in listOf("@","a@","a@b","a b@c.d","a@b@c.d","a".repeat(254)+"@b.c")){
            assertTrue(runCatching{form.start(value)}.exceptionOrNull() is IllegalArgumentException)
        }
        assertTrue(sent.isEmpty())
        assertTrue(runCatching{form.start(" QA@Example.invalid ")}.exceptionOrNull() is IllegalStateException)
        assertEquals(listOf("qa@example.invalid"),sent)
    }

    @Test fun readingTheTermsDoesNotGiveConsent(){
        ui.setContent{AlphaDesignTheme("light",motion=false){JoinJobly(DeskLanguage(true)){}}}
        ui.onNodeWithTag("native-signup-email").performTextReplacement("qa@example.invalid")
        ui.onNodeWithText("Terms of use").performScrollTo().performClick()
        ui.onNodeWithText("← Back to JOBLY").performClick()
        ui.onNodeWithTag("native-signup-email").assertTextContains("qa@example.invalid")
        ui.onNodeWithText("Send my code").assertIsNotEnabled()
        val consent=ui.onNodeWithTag("native-signup-consent")
        consent.performScrollTo().assertIsOff().assertTextContains("I accept the privacy policy.").performClick()
        consent.assertIsOn()
        ui.onNodeWithText("Send my code").assertIsNotEnabled()
        ui.onNodeWithTag("terms-accept").performScrollTo().performClick()
        ui.onNodeWithText("Send my code").assertIsEnabled()
        consent.performClick().assertIsOff()
        ui.onNodeWithText("Send my code").assertIsNotEnabled()
    }
}
