package com.jobly.android

import androidx.compose.runtime.*
import androidx.compose.ui.platform.*
import androidx.compose.ui.semantics.*
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CompletableDeferred
import android.graphics.Bitmap
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.foundation.layout.*
import androidx.compose.ui.Modifier
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

import androidx.test.platform.app.InstrumentationRegistry
import android.content.Intent
import android.net.Uri
import androidx.lifecycle.Lifecycle
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import java.io.File
import android.view.FrameMetrics

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance


class Repeat15Test {
    @get:Rule val ui=createComposeRule()
    private val ctx=InstrumentationRegistry.getInstrumentation().targetContext
    private fun node(t:String)=ui.onNodeWithTag(t,true)
    private val fake=IdentityTransport()
    private val session=JoblySession(fake)
    private val email="fixture@example.invalid"
    private val secret="sample-fixture"
    @org.junit.Before fun reset(){
        check(!BuildConfig.JOBLY_PRODUCTION_ORIGIN)
        JoblyCredentials.clear(ctx,JoblyCredentials.REFRESH)
        JoblyGoogle.cancel(ctx)
    }
    @org.junit.After fun clean(){reset()}
    private fun cycles(role:String)=kotlinx.coroutines.runBlocking {
        fake.role=role.uppercase()
        repeat(2){index->
            fake.skew=if(index==0)84000L else -84000L
            session.passwordLogin(ctx,email,secret,role,true)
            assertEquals(role,session.role)
            assertNotNull(session.serverTime.bounds())
            val original=JoblyCredentials.read(ctx,JoblyCredentials.REFRESH)!!.getString("refresh")
            session.close()
            assertTrue(session.restoreRemembered(ctx))
            assertEquals(role,session.role)
            assertNotEquals(original,JoblyCredentials.read(ctx,JoblyCredentials.REFRESH)!!.getString("refresh"))
            session.logout(ctx)
            assertEquals(index+1,fake.logouts)
            assertNull(JoblyCredentials.read(ctx,JoblyCredentials.REFRESH))
            assertFalse(session.restoreRemembered(ctx))
            session.passwordLogin(ctx,email,secret,role,true)
            fake.reject=true
            try{session.call("/me");fail()}catch(e:JoblyFailure){assertEquals(401,e.status)}
            session.close()
            assertFalse(session.restoreRemembered(ctx))
            assertNull(JoblyCredentials.read(ctx,JoblyCredentials.REFRESH))
            assertTrue(session.role.isEmpty())
            fake.reject=false
            session.passwordLogin(ctx,email,secret,role,false)
            assertEquals(role,session.role)
            assertNull(JoblyCredentials.read(ctx,JoblyCredentials.REFRESH))
            session.close()
        }
        assertEquals(2,fake.refreshes)
    }
    @Test fun talent()=cycles("talent")
    @Test fun recruiter()=cycles("recruiter")

    @Test fun typedAndAutofilled(){
        lateinit var view:android.view.View
        var epoch by mutableIntStateOf(0)
        ui.setContent{
            view=LocalView.current
            key(epoch){AlphaDesignTheme("light"){EntryLogin(session,DeskLanguage(false),"fr",{},"","",{}){}}}
        }
        repeat(2){i->
            ui.waitForIdle()
            val id=node("desk-user")
            val pass=node("desk-password")
            if(i==0){
                id.performTextInput(email)
                pass.performTextInput(secret)
            }else{
                val values=android.util.SparseArray<android.view.autofill.AutofillValue>()
                values.put(id.fetchSemanticsNode().id,android.view.autofill.AutofillValue.forText(email))
                values.put(pass.fetchSemanticsNode().id,android.view.autofill.AutofillValue.forText(secret))
                ui.runOnUiThread{view.autofill(values)}
            }
            ui.waitForIdle()
            assertTrue(id.fetchSemanticsNode().config[SemanticsProperties.EditableText].text==email)
            assertTrue(pass.fetchSemanticsNode().config[SemanticsProperties.EditableText].length==secret.length)
            pass.assert(SemanticsMatcher.keyIsDefined(SemanticsProperties.Password))
            node("login-submit").assertIsEnabled().performSemanticsAction(SemanticsActions.OnClick)
            ui.waitUntil(6000){session.role=="talent"}
            ui.waitForIdle()
            kotlinx.coroutines.runBlocking{session.logout(ctx)}
            ui.runOnIdle{epoch++}
        }
        assertEquals(2,fake.logouts)
    }

    private class IdentityTransport:JoblyTransport {
        var skew=84000L
        override suspend fun authenticated(path:String,method:String,body:JSONObject?,bearer:String,time:JoblyServerTime):JSONObject {
            check(path=="/me")
            val tick=time.tick()
            check(time.observe(tick,tick,System.currentTimeMillis()/1000L*1000L+skew,"0","private, no-store","MISS"))
            return request(path,method,body,bearer)
        }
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

}

