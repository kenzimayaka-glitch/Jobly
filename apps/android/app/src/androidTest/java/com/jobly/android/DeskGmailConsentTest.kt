package com.jobly.android

import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Test
import org.junit.Assert.*

private fun googleConsentFixture():String {
    val uri=java.net.URLEncoder.encode(BuildConfig.JOBLY_BASE_URL+"/api/talent/gmail/callback","UTF-8")
    return "https://accounts.google.com/o/oauth2/v2/auth?client_id=1-ci.apps.googleusercontent.com&redirect_uri="+uri+
        "&response_type=code&prompt=consent&access_type=offline&scope=openid+email+profile+https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fgmail.send&state="+"x".repeat(60)
}
private class ConsentTransport(val userRole:String="talent"):JoblyTransport {
    var detach=false
    var reads=0
    override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject=when(path){
        "/auth/username/login"->JSONObject().put("access_token","fixture")
        "/me"->JSONObject().put("user",JSONObject().put("role",userRole).put("authUserId","person01"))
        "/talent/gmail/connect"->{
            check(method=="GET" && bearer=="fixture")
            JSONObject().put("consent",googleConsentFixture())
        }
        "/talent/gmail/status"->{
            check(bearer=="fixture")
            if(method=="DELETE")detach=true else {check(method=="GET");reads++}
            JSONObject().put("connected",!detach)
        }
        else->error("Unexpected request")
    }
}
class DeskGmailConsentTest{
    @Test fun exactDestinationOnly(){
        val url=googleConsentFixture()
        assertEquals(url,checkedGmailConsent(url))
        for(bad in listOf(url.replace("google.com","google.com.invalid"),url.replace("https:","http:"),
            url.replace("gmail.send","gmail.modify"),url.replace("callback","other"),url+"&state=abc",
            url+"&access_token=extra",url+"#fragment",url.replace("prompt=consent","prompt=none"),
            url.replace("accounts.google.com","accounts.google.com@other.invalid"))){
            assertTrue(runCatching{checkedGmailConsent(bad)}.isFailure)
        }
    }
    @Test fun talentCanUnlinkAndStatusIsConfirmed()=runBlocking{
        val api=ConsentTransport()
        val session=JoblySession(api)
        session.login("fixture","local")
        assertEquals(googleConsentFixture(),session.gmailConsent())
        session.disconnectGmail()
        assertTrue(api.detach)
        assertEquals(1,api.reads)
    }
    @Test fun recruiterCannotLinkPersonalTalentMailbox()=runBlocking{
        val api=ConsentTransport("recruiter")
        val session=JoblySession(api)
        session.login("fixture","local")
        assertTrue(runCatching{session.gmailConsent()}.isFailure)
        assertTrue(runCatching{session.disconnectGmail()}.isFailure)
        assertFalse(api.detach)
    }
    @Test fun offlineDateFollowsLanguage(){
        val stamp=1798200000000L
        assertTrue(deskDateTime(stamp,false).lowercase().contains("déc"))
        assertTrue(deskDateTime(stamp,true).lowercase().contains("dec"))
    }
}
