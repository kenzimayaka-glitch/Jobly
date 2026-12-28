package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.key
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

/** Isolated rendering only. No assertion of parity, backend availability or production data. */
class JiaUltraTest {
    @get:Rule val ui=createComposeRule()

    private class ReadOnly(val role:String):JoblyTransport {
        val hold=kotlinx.coroutines.CompletableDeferred<Unit>()
        var offline=false
        var denied=false
        val requests=java.util.concurrent.CopyOnWriteArrayList<String>()
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
            if(path=="/auth/username/login")return JSONObject().put("access_token","test")
            check(bearer=="test")
            if(path=="/jia/brain"){
                check(role=="recruiter" && !denied && method=="POST" && body?.optString("ecosystem")=="RECRUITER" &&
                    body.optString("message")=="test" && !body.has("action"))
                requests.add(path)
                return JSONObject().put("ok",true).put("message","Préparez votre entretien.")
            }
            if(path=="/ai/CAREER_COMPANION"){
                check(method=="POST" && body?.getString("goal")=="test")
                requests.add(path)
                return JSONObject().put("ok",true).put("operation","CAREER_COMPANION").put("output","Bonjour, préparons votre prochaine candidature. Nous pouvons commencer par votre profil, puis vérifier vos compétences.").put("remaining","5")
            }
            if(path=="/jia/timed-voice"){
                check(method=="POST" && body?.getString("lang")=="fr")
                requests.add(path)
                return JSONObject(java.io.File(androidx.test.platform.app.InstrumentationRegistry.getInstrumentation().targetContext.filesDir,"voice.json").readText())
            }
            check(method=="GET")
            requests.add(path)
            if(path.startsWith("/jia/conversations")){
                check(path=="/jia/conversations?ecosystem="+role.uppercase())
                if(denied)throw JoblyFailure(403)
                hold.await()
                if(offline)throw java.net.UnknownHostException()
            }
            if(path=="/partner/native-referral?view=/partner/payment&page=1")return JSONObject("""{"route":"/partner/payment","history":[],"totals":{"payable":0,"pending":0,"paid":0},"page":1,"hasNext":false,"hasPrevious":false}""")
            val response=JSONObject().put("user",JSONObject().put("authUserId","u1").put("role",role).put("firstName","QA"))
            for(name in listOf("jobs","events","communities","items","programs","topMatches","goals","recruitments","applications","reports","promoCodes","submissions","configs","opportunities","talents","tickets","devices","notifications","accounts","workspaces","layers","expenses","messages","roadmap","experiences","commissions","skills","education","gap"))
                response.put(name,org.json.JSONArray())
            return response.put("publicDiscoverable",false).put("profile",JSONObject()).put("readiness",70)
        }
    }

    @Test fun gallery(){
        for(n in 1..40){
            var last=-1
            repeat(30){group->
                val used=mutableSetOf<Int>()
                repeat(n){pos->
                    val i=lookAtSlot(n,(group*n+pos)*18000000L)
                    assertTrue(i in 0 until n && (n==1 || i!=last) && used.add(i))
                    last=i
                }
            }
        }
    }
    @Test fun employer(){
        val fake=ReadOnly("recruiter")
        fake.hold.complete(Unit)
        fake.denied=true
        val session=JoblySession(fake)
        runBlocking{session.login("fixture","local")}
        check(session.role=="recruiter")
        val context=androidx.test.platform.app.InstrumentationRegistry.getInstrumentation().targetContext
        val raw=java.io.File(context.filesDir,"P1.glb")
        val digest=java.security.MessageDigest.getInstance("SHA-256").digest(raw.readBytes()).joinToString(""){"%02x".format(it)}
        val lab=listOf(JiaAsset("P1",digest){raw.readBytes()})
        ui.setContent{CompositionLocalProvider(LocalJiaBench provides lab){
            AlphaDesignTheme("light",motion=false){JoblyDesk(session){}}
        }}
        ui.onNodeWithTag("recruiter-jia").performScrollTo().performClick()
        ui.waitUntil(15000){ui.onAllNodesWithText("Réessayer").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithTag("recruiter-question").assertDoesNotExist()
        ui.onNodeWithTag("jia-live").assertDoesNotExist()
        fake.denied=false
        ui.onNodeWithText("Réessayer").performClick()
        ui.waitUntil(25000){ui.onAllNodesWithTag("jia-live").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithTag("jia-live").performScrollTo().assertIsDisplayed()
        ui.onNodeWithTag("recruiter-question").performScrollTo().performTextInput("test")
        ui.onNodeWithText("Demander à J’IA").performScrollTo().performClick()
        ui.onNodeWithText("Confirmer").performClick()
        ui.waitUntil(10000){ui.onAllNodesWithText("Préparez votre entretien.").fetchSemanticsNodes().isNotEmpty()}
        check(fake.requests.count{it=="/jia/brain"}==1 && fake.requests.none{it.contains("TALENT") || it.startsWith("/ai/")})
        check(fake.requests.none{it=="/jia/timed-voice"})
        ui.onNodeWithText("Écouter la réponse").performScrollTo().performClick()
        ui.onNodeWithText("Confirmer").performClick()
        ui.waitUntil(10000){"/jia/timed-voice" in fake.requests}
        ui.waitUntil(5000){ui.onAllNodesWithText("Arrêter").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithText("Arrêter").performScrollTo().performClick()
        ui.waitUntil(5000){ui.onAllNodesWithText("Écouter la réponse").fetchSemanticsNodes().isNotEmpty()}
        check(fake.requests.count{it=="/jia/timed-voice"}==1)
        ui.onNodeWithText("Retour au recrutement").performScrollTo().performClick()
        ui.onNodeWithTag("recruiter-jia").assertExists()
        check(session.role=="recruiter")
    }
    @Test fun revokeVoice(){
        val context=androidx.test.platform.app.InstrumentationRegistry.getInstrumentation().targetContext
        for(role in listOf("talent","recruiter")){
            val session=JoblySession(ReadOnly(role))
            runBlocking{session.login("fixture","local")}
            fun generation()=if(role=="talent")session.photoTicket() else session.recruiterTicket()
            val ticket=generation()
            val audio=JiaAudio.decode(JSONObject(java.io.File(context.filesDir,"voice.json").readText()),"fr")
            var revoked=false
            val failure=runCatching{
                runBlocking{audio.play{
                    if(audio.clockMs>200 && !revoked){session.close();revoked=true}
                    runCatching{generation()==ticket}.getOrDefault(false)
                }}
            }.exceptionOrNull()
            check(failure is IllegalStateException && revoked && !audio.completed && audio.clockMs==0f)
            check(runCatching{generation()}.isFailure)
            android.util.Log.i("JiaQa","JU_STOP role=$role revoked=true")
        }
    }
    @Test fun connected(){
        val synthetic=JiaAudio(ByteArray(16000),8000,listOf(
            0f to FloatArray(4),300f to floatArrayOf(.8f,0f,0f,0f),
            500f to floatArrayOf(1f,0f,0f,1f),700f to FloatArray(4),1000f to FloatArray(4)))
        val out=FloatArray(4)
        for(ms in listOf(-1f,0f,150f,299f,700f,950f,1000f,Float.NaN)){
            synthetic.sample(ms,out);check(out.all{it==0f})
        }
        synthetic.sample(300f,out);check(out[0]==.8f)
        synthetic.sample(455f,out);check(out[0]==.8f)
        synthetic.sample(500f,out);check(out[0]==1f && out[3]==out[0])
        for(ms in 0..1000){synthetic.sample(ms.toFloat(),out);check(out[3]<=out[0] && out.all{it in 0f..1f})}
        android.util.Log.i("JiaQa","JIA_TIMING synthetic=1001 silence=8 bilabial=1")
        val context=androidx.test.platform.app.InstrumentationRegistry.getInstrumentation().targetContext
        val file=java.io.File(context.filesDir,"bench.glb")
        val digest=java.security.MessageDigest.getInstance("SHA-256").digest(file.readBytes()).joinToString(""){"%02x".format(it)}
        val next=java.io.File(context.filesDir,"P1.glb")
        val other=java.security.MessageDigest.getInstance("SHA-256").digest(next.readBytes()).joinToString(""){"%02x".format(it)}
        check(other!=digest)
        val clock=mutableStateOf(17999999L)
        val assets=listOf(JiaAsset("P0",digest){file.readBytes()},JiaAsset("P1",other){next.readBytes()})
        val fake=ReadOnly("talent")
        fake.hold.complete(Unit)
        val session=JoblySession(fake)
        runBlocking{session.login("fixture","local")}
        lateinit var root:android.view.View
        ui.setContent{root=androidx.compose.ui.platform.LocalView.current.rootView;CompositionLocalProvider(LocalJiaBench provides assets, LocalJiaBenchTime provides clock.value){
            AlphaDesignTheme("dark",motion=true){JoblyDesk(session){}}
        }}
        ui.onNodeWithContentDescription("J’IA").assertIsDisplayed().performClick()
        ui.waitUntil(30000){ui.onAllNodesWithTag("jia-live").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithTag("jia-live").assertIsDisplayed()
        fun find(v:android.view.View):JiaStage?{
            if(v is JiaStage)return v
            if(v is android.view.ViewGroup)for(i in 0 until v.childCount)find(v.getChildAt(i))?.let{return it}
            return null
        }

        val stage=ui.runOnIdle{checkNotNull(find(root))}
        ui.waitUntil(30000){stage.frames>14 || stage.lastError}
        assertFalse(stage.lastError)
        // Resource upload, GPU compilation and first swap can finish after initial submissions.
        var ready=false
        for(attempt in 0 until 160){
            val frame=ui.runOnIdle{stage.getBitmap(64,64)}
            if(frame!=null){
                val pixels=IntArray(4096)
                frame.getPixels(pixels,0,64,0,0,64,64)
                frame.recycle()
                if(pixels.toSet().size>24){ready=true;break}
                if(attempt%25==0)android.util.Log.i("JiaQa","JIA_WARMUP $attempt colors=${pixels.toSet().size} corner=${pixels.first()}")
            }
            Thread.sleep(150)
        }
        // Let shader compilation finish, then sample motion without GPU readbacks.
        ui.waitUntil(30000){stage.frames>=34}
        val begin=android.os.SystemClock.elapsedRealtime()
        val initial=stage.presented
        val firstSubmission=stage.frames
        Thread.sleep(3600)
        ui.runOnIdle{
            val span=android.os.SystemClock.elapsedRealtime()-begin
            android.util.Log.i("JiaQa","JIA_PRESENT elapsed=$span consumed=${stage.presented-initial} submitted=${stage.frames-firstSubmission}")
        }
        val start=android.os.SystemClock.elapsedRealtime()
        val frames=stage.frames
        val first=ui.runOnIdle{checkNotNull(stage.getBitmap(128,128))}
        ui.runOnIdle{stage.greet()}
        Thread.sleep(840)
        val second=ui.runOnIdle{checkNotNull(stage.getBitmap(128,128))}
        val ms=android.os.SystemClock.elapsedRealtime()-start
        var delta=0
        val palette=mutableSetOf<Int>()
        for(x in 0..127)for(y in 0..127){
            val c=first.getPixel(x,y);palette.add(c)
            if(c!=second.getPixel(x,y))delta++
        }
        android.util.Log.i("JiaQa","JIA_FRAME ms=$ms submissions=${stage.frames-frames} changed=$delta palette=${palette.size}")
        val rendered=ready && palette.size>24 && delta>20
        ui.onNodeWithText("Objectif").performScrollTo().performTextInput("test")
        ui.onNodeWithText("Demander à J’IA").performScrollTo().performClick()
        ui.onNodeWithText("Confirmer").performClick()
        ui.waitUntil(10000){ui.onAllNodesWithText("Écouter la réponse").fetchSemanticsNodes().isNotEmpty()}
        assertFalse("/jia/timed-voice" in fake.requests)
        ui.onNodeWithText("Écouter la réponse").performScrollTo().performClick()
        ui.onNodeWithText("Confirmer").performClick()
        ui.waitUntil(15000){stage.jawFrames>0}
        val owner=session.owner
        val initialVoice=ui.runOnIdle{checkNotNull(stage.voice)}
        ui.runOnIdle{check(stage.lookId=="P0");clock.value=18000000L}
        Thread.sleep(200)
        ui.runOnIdle{if(stage.voice!=null)check(find(root)===stage)}
        ui.waitUntil(20000){stage.voice==null}
        fun report(audio:JiaAudio,s:JiaStage,lang:String){
            android.util.Log.i("JiaQa","JU_SYNC lang=$lang duration=${audio.durationMs} last=${s.lastSpeechMs} samples=${s.speechSamples} gap=${s.largestSpeechGap} buffers=${s.speechSurfaceSamples} completed=${audio.completed} timestamps=${s.timedBuffers} maxAudioDeltaMs=${s.maxAudioDifference}")
            check(audio.completed && s.lastSpeechMs>audio.durationMs/2 && s.speechSamples>2 && s.speechSurfaceSamples>0)
        }
        report(initialVoice,stage,"fr")
        ui.waitUntil(45000){ui.runOnUiThread{find(root)}?.let{it!==stage && it.lookId=="P1" && it.frames>=15}==true}
        val changed=ui.runOnIdle{checkNotNull(find(root))}
        check(!changed.lastError && owner==session.owner)
        ui.onNodeWithText("Écouter la réponse").assertExists()
        android.util.Log.i("JiaQa","JU_SLOT P0_P1 deferred session=true reply=true")
        for(language in listOf("en","ar")){
            val payload=JSONObject(java.io.File(context.filesDir,language+".json").readText())
            val a=JiaAudio.decode(payload,language)
            val prior=changed.jawFrames
            ui.runOnIdle{changed.voice=a;changed.wake()}
            runBlocking{a.play()}
            ui.runOnIdle{changed.voice=null}
            report(a,changed,language)
            check(changed.jawFrames>prior)
        }
        ui.runOnIdle{clock.value=36000000L}
        ui.waitUntil(45000){ui.runOnUiThread{find(root)}?.let{it!==stage && it.lookId=="P0" && it.frames>=15}==true}
        check(owner==session.owner)
        android.util.Log.i("JiaQa","JU_SLOT P1_P0 session=true")
        check(fake.requests.count{it=="/jia/timed-voice"}==1)
        check(fake.requests.count{it=="/ai/CAREER_COMPANION"}==1 && session.role=="talent")
        android.util.Log.i("JiaQa","JIA_SPEECH frames=${stage.jawFrames}")
        val back=ui.runOnIdle{checkNotNull(find(root))}
        val startReduced=back.frames
        ui.runOnIdle{back.motion=false;back.wake()}
        ui.waitUntil(25000){back.frames>=startReduced+12}
        Thread.sleep(2800)
        val stopped=back.frames
        Thread.sleep(500)
        assertEquals(stopped,back.frames)
        android.util.Log.i("JiaQa","JU_REDUCED stopped=true")
        assertTrue("No visible articulated model",rendered)
    }
}
