package com.jobly.android

import android.content.Context
import android.net.Uri
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith

/** Synthetic responses only. The real system keystore is exercised on the isolated test APK. */
@RunWith(AndroidJUnit4::class)
class GoogleSession12Test {
    private val context:Context get()=ApplicationProvider.getApplicationContext()
    private val fake=IdentityTransport()
    private val session=JoblySession(fake)
    @Before fun reset(){
        check(!BuildConfig.JOBLY_PRODUCTION_ORIGIN)
        JoblyCredentials.clear(context,JoblyCredentials.REFRESH)
        JoblyGoogle.cancel(context)
    }
    @After fun clean(){reset()}

    private class IdentityTransport:JoblyTransport {
        var owner="synthetic_user"
        var role="TALENT"
        var reject=false
        var setup=false
        var challenge=""
        var refreshes=0
        var exchanges=0
        var logouts=0
        var legacy=false
        var completed=false
        fun tokens()=JSONObject().put("access_token","synthetic-access").put("refresh_token","synthetic-refresh-"+refreshes)
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
            if(reject)throw JoblyFailure(401)
            val b=body?:JSONObject()
            return when(path) {
                "/auth/android-login","/auth/username/login"->{
                    check(bearer.isEmpty() && method=="POST" && b.getString("password")=="sample-fixture")
                    legacy=path=="/auth/username/login"
                    check(b.getString("username")==if(legacy)"legacy-12" else "fixture@example.invalid")
                    tokens()
                }
                "/auth/android-session"->when(b.getString("action")){
                    "start"->{
                        challenge=b.getString("challenge")
                        val state=b.getString("state")
                        check(challenge.length==43 && state.length==43 && state!=challenge && !b.has("verifier"))
                        val url=Uri.parse("https://test.supabase.co/auth/v1/authorize").buildUpon()
                            .appendQueryParameter("provider","google")
                            .appendQueryParameter("redirect_to","com.jobly.android://oauth/callback?state="+state)
                            .appendQueryParameter("code_challenge",challenge)
                            .appendQueryParameter("code_challenge_method","s256").build()
                        JSONObject().put("url",url.toString())
                    }
                    "exchange"->{
                        check(b.getString("code")=="synthetic-code-a" && JoblyGoogle.challenge(b.getString("verifier"))==challenge)
                        exchanges++
                        tokens()
                    }
                    "refresh"->{
                        check(b.getString("refresh_token")=="synthetic-refresh-"+refreshes)
                        refreshes++
                        tokens()
                    }
                    "logout"->{check(bearer=="synthetic-access");logouts++;JSONObject().put("ok",true)}
                    else->error("unknown action")
                }
                "/auth/android-google"->{
                    check(bearer=="synthetic-access")
                    JSONObject().put("needsSetup",setup).put("email","fixture@example.invalid")
                }
                "/auth/complete-signup"->{
                    check(bearer=="synthetic-access" && b.getBoolean("privacyAccepted") && !b.has("role"))
                    completed=true
                    JSONObject().put("ok",true)
                }
                "/me"->{
                    check(bearer=="synthetic-access" && method=="GET")
                    JSONObject().put("user",JSONObject().put("role",role).put("authUserId",owner))
                        .put("capabilities",JSONObject().put("canSwitchAdmin",false).put("canBootstrap",false))
                }
                else->error("Unexpected endpoint")
            }
        }
    }
    private suspend fun start(scope:String="talent"):Uri {
        val url=session.prepareGoogle(context,scope,false)
        val redirect=checkNotNull(url.getQueryParameter("redirect_to"))
        return Uri.parse(redirect+"&code=synthetic-code-a")
    }
    @Test fun passwordOptInRotatesAndRevokes()=runBlocking {
        session.passwordLogin(context,"fixture@example.invalid","sample-fixture","talent",true)
        assertEquals("talent",session.role)
        val raw=context.getSharedPreferences("jobly.v12.identity",Context.MODE_PRIVATE).all.values.single().toString()
        assertTrue(raw.isNotEmpty() && listOf("synthetic","sample-fixture","fixture@").none{it in raw})
        session.close()
        assertTrue(session.restoreRemembered(context))
        session.close()
        assertTrue(session.restoreRemembered(context))
        assertEquals(2,fake.refreshes)
        session.logout(context)
        assertEquals(1,fake.logouts)
        assertFalse(session.restoreRemembered(context))
        assertNull(JoblyCredentials.read(context,JoblyCredentials.REFRESH))
    }
    @Test fun legacyWithoutPersistenceAndRefusal()=runBlocking {
        session.passwordLogin(context,"legacy-12","sample-fixture","",false)
        assertTrue(fake.legacy)
        session.close()
        assertFalse(session.restoreRemembered(context))
        fake.reject=true
        assertTrue(runCatching{session.passwordLogin(context,"fixture@example.invalid","sample-fixture","",true)}.isFailure)
        assertTrue(session.role.isEmpty())
        assertFalse(session.restoreRemembered(context))
    }
    @Test fun ownerChangeAndPrivilegedRoleNeverRestored()=runBlocking {
        session.passwordLogin(context,"fixture@example.invalid","sample-fixture","",true)
        session.close()
        fake.owner="another"
        assertFalse(session.restoreRemembered(context))
        assertTrue(session.owner.isEmpty())
        fake.role="ADMIN"
        session.passwordLogin(context,"fixture@example.invalid","sample-fixture","",true)
        assertEquals("admin",session.role)
        session.close()
        assertFalse(session.restoreRemembered(context))
    }
    @Test fun googlePkceOneUseStateAndRestart()=runBlocking {
        val u=start()
        assertFalse(JoblyGoogle.receive(context,u.buildUpon().authority("different").build()))
        assertFalse(JoblyGoogle.receive(context,Uri.parse("com.jobly.android://oauth/callback?state=invalid&code=synthetic-code-a")))
        assertTrue(JoblyGoogle.receive(context,u))
        assertFalse(JoblyGoogle.receive(context,u))
        session.close()
        val restored=JoblySession(fake)
        assertTrue(restored.finishGoogle(context))
        assertEquals("talent",restored.role)
        assertFalse(JoblyGoogle.receive(context,u))
        assertEquals(1,fake.exchanges)
    }
    @Test fun onlyExpectedGoogleRedirectAndScopesAreAllowed()=runBlocking {
        val url=session.prepareGoogle(context,"",false)
        val redirect=Uri.parse(checkNotNull(url.getQueryParameter("redirect_to")))
        val state=checkNotNull(redirect.getQueryParameter("state"))
        for(invalid in listOf(url.buildUpon().authority("invalid.example").build(),
            url.buildUpon().scheme("http").build(),
            url.buildUpon().appendQueryParameter("provider","other").build(),
            url.buildUpon().appendQueryParameter("scopes","email gmail.readonly").build(),
            url.buildUpon().appendQueryParameter("redirect_to","com.jobly.android://oauth/callback").build())){
            assertTrue(runCatching{JoblyGoogle.checkedUrl(invalid.toString(),state,fake.challenge)}.isFailure)
        }
        assertFalse(JoblyGoogle.receive(context,redirect.buildUpon().appendQueryParameter("state",state).build()))
        assertFalse(JoblyGoogle.receive(context,Uri.parse("com.jobly.android://oauth/callback")))
        assertEquals(0,fake.exchanges)
    }
    @Test fun cancellationAndRoleMismatchFailClosed()=runBlocking {
        val u=start()
        session.cancelGoogle(context)
        assertFalse(JoblyGoogle.receive(context,u))
        val denied=Uri.parse(start().toString().substringBefore("&code=")+"&error=access_denied")
        assertTrue(JoblyGoogle.receive(context,denied))
        assertTrue(runCatching{session.finishGoogle(context)}.isFailure)
        assertEquals(0,fake.exchanges)
        assertTrue(JoblyGoogle.receive(context,start("recruiter")))
        assertTrue(runCatching{session.finishGoogle(context)}.isFailure)
        assertTrue(session.role.isEmpty())
    }
    @Test fun googleSetupRequiresVerifiedAddressAndConsent()=runBlocking {
        fake.setup=true
        assertTrue(JoblyGoogle.receive(context,start()))
        assertFalse(session.finishGoogle(context))
        assertEquals("",session.owner)
        val profile=JSONObject().put("email",session.googleEmail).put("role","ADMIN").put("firstName","Test")
            .put("lastName","Fixture").put("country","CM").put("phone","000000000").put("username","test-fixture")
        assertTrue(runCatching{session.completeGoogle(context,profile)}.isFailure)
        profile.put("privacyAccepted",true).put("email","other@example.invalid")
        assertTrue(runCatching{session.completeGoogle(context,profile)}.isFailure)
        assertFalse(fake.completed)
        profile.put("email",session.googleEmail)
        session.completeGoogle(context,profile)
        assertTrue(fake.completed)
        assertEquals("talent",session.role)
    }
}
