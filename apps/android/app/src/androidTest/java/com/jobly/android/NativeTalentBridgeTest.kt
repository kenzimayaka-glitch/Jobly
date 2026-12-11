package com.jobly.android

import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.graphics.Bitmap
import android.os.Build
import java.io.ByteArrayInputStream
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performScrollToIndex
import androidx.compose.ui.test.onNodeWithTag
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
    private fun awaitFixtureScript(js:String){
        val result=AtomicReference(false)
        compose.waitUntil(20_000){compose.runOnUiThread{webView().evaluateJavascript(js){result.set(it=="true")}};result.get()}
        script(js)
    }
    private fun waitForDocument(route:String="/dashboard"){
        // A real HTTPS navigation served entirely by instrumentation, not a synthetic
        // history URL assigned by loadDataWithBaseURL. The production message listeners
        // and navigation lifecycle callbacks remain installed.
        val state=AtomicReference("")
        try{
            compose.waitUntil(20_000){
                val done=AtomicReference(false)
                compose.runOnUiThread{
                    val web=webView()
                    state.set("expectedUrl="+(web.url==base+route)+", progress="+web.progress)
                    done.set(web.url==base+route && web.progress==100)
                }
                done.get()
            }
        }catch(error:androidx.compose.ui.test.ComposeTimeoutException){
            throw AssertionError("Fixture document navigation: "+state.get(),error)
        }
    }
    private fun loadFixture(html:String,route:String="/dashboard"){
        compose.runOnUiThread{
            val web=webView()
            val original=web.webViewClient
            web.stopLoading()
            web.webViewClient=object:WebViewClient(){
                override fun shouldInterceptRequest(view:WebView,request:WebResourceRequest):WebResourceResponse{
                    val accepted=request.isForMainFrame&&request.url.toString()==base+route
                    val bytes=if(accepted)html.toByteArray(Charsets.UTF_8) else ByteArray(0)
                    return WebResourceResponse("text/html","UTF-8",if(accepted)200 else 403,
                        if(accepted)"OK" else "Forbidden",mapOf("Cache-Control" to "no-store"),ByteArrayInputStream(bytes))
                }
                override fun shouldOverrideUrlLoading(view:WebView,request:WebResourceRequest)=original.shouldOverrideUrlLoading(view,request)
                override fun onPageStarted(view:WebView,url:String,favicon:Bitmap?)=original.onPageStarted(view,url,favicon)
                override fun onPageFinished(view:WebView,url:String)=original.onPageFinished(view,url)
                override fun onPageCommitVisible(view:WebView,url:String)=original.onPageCommitVisible(view,url)
                override fun doUpdateVisitedHistory(view:WebView,url:String,isReload:Boolean)=original.doUpdateVisitedHistory(view,url,isReload)
            }
            web.loadUrl(base+route)
        }
    }
    private fun visible(text:String):Boolean=compose.onAllNodesWithText(text).fetchSemanticsNodes().isNotEmpty()
    @Test fun trustedDashboardOwnerNonceAndReset(){
        assumeTrue(BuildConfig.JOBLY_BASE_URL.trimEnd('/')==base && Build.VERSION.SDK_INT>=26)
        val fixture="""<!doctype html><meta charset="utf-8"><title>isolated fixture</title><body>Local bridge fixture</body>
        <script>
          window.received=[];
          if(window.joblyNativeTalent)joblyNativeTalent.onmessage=e=>received.push(JSON.parse(e.data));
          window.alphaReady=false;
          window.addEventListener('jobly:alpha-native-ready',()=>alphaReady=true);
        </script>"""
        loadFixture(fixture)
        waitForDocument()
        awaitFixtureScript("Boolean(document.title==='isolated fixture' && window.joblyAndroid && window.joblyNativeTalent && Array.isArray(window.received) && typeof window.alphaReady==='boolean')")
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
    @Test fun trustedJobsCatalogPaginationDetailAndReset(){
        assumeTrue(BuildConfig.JOBLY_BASE_URL.trimEnd('/')==base && Build.VERSION.SDK_INT>=26)
        val fixture="""<!doctype html><meta charset="utf-8"><title>jobs fixture</title><body>Local catalog fixture</body>
        <script>
          window.received=[];window.alphaReady=false;
          if(window.joblyNativeJobs)joblyNativeJobs.onmessage=e=>received.push(JSON.parse(e.data));
          window.addEventListener('jobly:alpha-native-ready',()=>alphaReady=true);
          window.snapshot={offers:[{id:'job-1',source:'discovery',title:'Fixture engineer',match:72,expired:false,saved:null}],total:2,loading:false,error:false,hasMore:true,truncated:false,favoritesReady:false};
        </script>"""
        loadFixture(fixture,"/jobs")
        waitForDocument("/jobs")
        awaitFixtureScript("Boolean(document.title==='jobs fixture' && window.joblyAndroid && window.joblyNativeJobs && Array.isArray(window.received) && typeof window.alphaReady==='boolean')")
        script("joblyAndroid.postMessage(JSON.stringify({type:'ALPHA_NAV_SYNC',payload:{owner:'$owner',role:'talent',route:'/jobs',lang:'en',nonce:'alpha-jobs-fixture-123456'}}));true")
        fun awaitJs(js:String){
            val result=AtomicReference(false)
            compose.waitUntil(10_000){compose.runOnUiThread{webView().evaluateJavascript(js){result.set(it=="true")}};result.get()}
        }
        awaitJs("alphaReady===true")
        fun open(id:String)="joblyNativeJobs.postMessage(JSON.stringify({type:'open',owner:'$id',nonce:'$nonce',lang:'en',snapshot:window.snapshot}));true"
        script(open("other-owner"));script(open(owner))
        awaitJs("received.filter(x=>x.action==='ready'&&x.nonce==='$nonce').length===1")
        compose.waitUntil(10_000){visible("Jobs")}
        compose.onNodeWithTag("native-jobs-list").performScrollToIndex(3)
        compose.onNodeWithText("Load more").performClick()
        awaitJs("received.some(x=>x.action==='more'&&x.nonce==='$nonce')")
        script("snapshot.offers.push({id:'job-2',source:'recruiter',title:'Fixture second',match:null,expired:null,saved:null});snapshot.hasMore=false;joblyNativeJobs.postMessage(JSON.stringify({type:'update',owner:'$owner',nonce:'$nonce',lang:'en',snapshot}));true")
        compose.onNodeWithTag("native-jobs-list").performScrollToIndex(3)
        compose.waitUntil(10_000){visible("Fixture second")}
        script("joblyNativeJobs.postMessage(JSON.stringify({type:'close',owner:'$owner',nonce:'wrong-nonce-1234567890'}));true")
        compose.waitForIdle();assertTrue(visible("Fixture second"))
        // Use the card's own button, not an ambiguous label shared by both rows.
        compose.onAllNodesWithText("View listing").fetchSemanticsNodes()
        compose.onNodeWithTag("native-jobs-list").performScrollToIndex(2)
        // Reset is an actual lifecycle event from the existing Web bridge.
        script("joblyAndroid.postMessage(JSON.stringify({type:'ALPHA_NAV_RESET',payload:{}}));true")
        compose.waitUntil(10_000){!visible("Fixture engineer")&&!visible("Fixture second")}
    }

    @Test fun trustedDetailRejectsWrongOwnerAndOfferAndClearsOnReset(){
        assumeTrue(BuildConfig.JOBLY_BASE_URL.trimEnd('/')==base && Build.VERSION.SDK_INT>=26)
        val route="/jobs/job-1?source=discovery"
        val fixture="""<!doctype html><meta charset="utf-8"><title>detail fixture</title><body>Local detail fixture</body>
        <script>
          window.received=[];window.alphaReady=false;
          joblyNativeJobs.onmessage=e=>received.push(JSON.parse(e.data));
          window.addEventListener('jobly:alpha-native-ready',()=>alphaReady=true);
          window.snapshot={offer:{id:'job-1',source:'discovery',title:'Fixture detail',match:72},facts:[],sections:[],criteria:[],truncated:false};
        </script>"""
        loadFixture(fixture,route);waitForDocument(route)
        awaitFixtureScript("Boolean(document.title==='detail fixture' && window.joblyAndroid && window.joblyNativeJobs && Array.isArray(window.received) && typeof window.alphaReady==='boolean')")
        script("joblyAndroid.postMessage(JSON.stringify({type:'ALPHA_NAV_SYNC',payload:{owner:'$owner',role:'talent',route:'$route',lang:'en',nonce:'alpha-detail-fixture-123456'}}));true")
        fun awaitJs(js:String){
            val result=AtomicReference(false)
            compose.waitUntil(10_000){compose.runOnUiThread{webView().evaluateJavascript(js){result.set(it=="true")}};result.get()}
        }
        awaitJs("alphaReady===true")
        fun open(id:String)="joblyNativeJobs.postMessage(JSON.stringify({type:'open',owner:'$id',nonce:'$nonce',lang:'en',snapshot:window.snapshot,expiresAt:Date.now()+60000}));true"
        script(open("other-owner"))
        script("snapshot.offer.id='wrong-job';"+open(owner))
        script("snapshot.offer.id='job-1';"+open(owner))
        awaitJs("received.filter(x=>x.action==='ready'&&x.nonce==='$nonce').length===1")
        compose.waitUntil(10_000){visible("Fixture detail")}
        script("joblyNativeJobs.postMessage(JSON.stringify({type:'close',owner:'$owner',nonce:'wrong-nonce-1234567890'}));true")
        compose.waitForIdle();assertTrue(visible("Fixture detail"))
        compose.onNodeWithTag("native-job-detail-full").performClick()
        awaitJs("received.some(x=>x.action==='web'&&x.nonce==='$nonce')")
        compose.waitUntil(10_000){!visible("Fixture detail")}
        script(open(owner));compose.waitUntil(10_000){visible("Fixture detail")}
        script("joblyAndroid.postMessage(JSON.stringify({type:'ALPHA_NAV_RESET',payload:{}}));true")
        compose.waitUntil(10_000){!visible("Fixture detail")}
    }
}
