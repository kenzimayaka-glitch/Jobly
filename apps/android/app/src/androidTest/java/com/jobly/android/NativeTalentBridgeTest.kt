package com.jobly.android

import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import java.util.concurrent.atomic.AtomicReference

/** Synthetic isolated origin. Exercises the actual origin-scoped WebMessageListener and Compose
 * overlay, not a real server login. No account creation, networking or production data. */
@RunWith(AndroidJUnit4::class)
class NativeTalentBridgeTest {
    @get:Rule val compose=createAndroidComposeRule<MainActivity>()
    private val base="https://jobly.test"
    private val nonce="talent-bridge-fixture-123456"
    private val owner="fixture-owner"
    private fun webView():WebView {
        fun visit(v:View):Sequence<View> = sequence {
            yield(v)
            if(v is ViewGroup)for(i in 0 until v.childCount)yieldAll(visit(v.getChildAt(i)))
        }
        return visit(compose.activity.findViewById<ViewGroup>(android.R.id.content)).filterIsInstance<WebView>().single()
    }
    private fun script(js:String, predicate:(String)->Boolean={it=="true"}){
        val answer=AtomicReference<String?>(null)
        compose.runOnUiThread{webView().evaluateJavascript(js){answer.set(it)}}
        compose.waitUntil(10_000){answer.get()!=null}
        assertTrue("Unexpected synthetic bridge response",predicate(answer.get().orEmpty()))
    }
    private fun waitForDocument(){
        compose.waitUntil(15_000){
            val done=AtomicReference(false)
            compose.runOnUiThread{done.set(webView().url==base+"/dashboard" && webView().progress==100)}
            done.get()
        }
    }
    private fun visible(text:String):Boolean=compose.onAllNodesWithText(text).fetchSemanticsNodes().isNotEmpty()
    @Test fun trustedDashboardOwnerNonceAndReset(){
        assumeTrue(BuildConfig.JOBLY_BASE_URL.trimEnd('/')==base)
        val fixture="""<!doctype html><meta charset="utf-8"><title>isolated fixture</title><body>Local bridge fixture</body>
        <script>
          window.received=[];
          if(window.joblyNativeTalent)joblyNativeTalent.onmessage=e=>received.push(JSON.parse(e.data));
          window.alphaReady=false;
          window.addEventListener('jobly:alpha-native-ready',()=>alphaReady=true);
        </script>"""
        compose.runOnUiThread{webView().loadDataWithBaseURL(base+"/dashboard",fixture,"text/html","UTF-8",base+"/dashboard")}
        waitForDocument()
        script("Boolean(window.joblyAndroid && window.joblyNativeTalent)")
        script("joblyAndroid.postMessage(JSON.stringify({type:'ALPHA_NAV_SYNC',payload:{owner:'$owner',role:'talent',route:'/dashboard',lang:'en',nonce:'alpha-fixture-1234567890'}}));true")
        val ready=AtomicReference(false)
        compose.waitUntil(10_000){
            compose.runOnUiThread{webView().evaluateJavascript("window.alphaReady===true"){ready.set(it=="true")}}
            ready.get()
        }
        fun open(id:String)="joblyNativeTalent.postMessage(JSON.stringify({type:'open',owner:'$id',nonce:'$nonce',lang:'en',snapshot:{firstName:'Fixture',offers:0,applications:null,completion:20}}));true"
        script(open("other-owner"))
        // Ordered next message to the same listener must succeed only for the matching owner.
        script(open(owner))
        compose.waitUntil(10_000){visible("Welcome, Fixture !")}
        script("received.filter(x=>x.action==='ready' && x.nonce==='$nonce').length",{it=="1"})
        script("joblyNativeTalent.postMessage(JSON.stringify({type:'close',owner:'$owner',nonce:'wrong-nonce-1234567890'}));true")
        compose.waitForIdle()
        assertTrue(visible("Welcome, Fixture !"))
        compose.onNodeWithText("Talk to J’IA").performScrollTo().performClick()
        compose.waitUntil(10_000){!visible("Welcome, Fixture !")}
        val navigated=AtomicReference(false)
        compose.waitUntil(10_000){
            compose.runOnUiThread{webView().evaluateJavascript("received.some(x=>x.action==='navigate'&&x.value==='/ai/companion'&&x.nonce==='$nonce')"){navigated.set(it=="true")}}
            navigated.get()
        }
        script(open(owner))
        compose.waitUntil(10_000){visible("Welcome, Fixture !")}
        script("joblyAndroid.postMessage(JSON.stringify({type:'ALPHA_NAV_RESET',payload:{}}));true")
        compose.waitUntil(10_000){!visible("Welcome, Fixture !")}
    }
}
