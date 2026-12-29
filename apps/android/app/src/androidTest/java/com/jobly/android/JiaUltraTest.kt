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
import kotlinx.coroutines.async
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
        val lab=listOf(JiaAsset("P1",digest){raw.inputStream()})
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
    // Isolated off-network lab. No Activity screenshots or writes of any pixels.
    @Test fun budgetAndOnset()=measurePair(false)
    @Test fun p1SurfaceAfterChange()=measurePair(true)
    private fun measurePair(p1SurfaceOnly:Boolean){
        val context=androidx.test.platform.app.InstrumentationRegistry.getInstrumentation().targetContext
        val session=JoblySession(ReadOnly("talent"))
        runBlocking{session.login("fixture","local")}
        val owner=session.owner
        val present=mutableStateOf(false)
        val slot=mutableStateOf(17999999L)
        val assets=listOf("P0","P1").map{id->
            val f=java.io.File(context.filesDir,if(id=="P0")"bench.glb" else "P1.glb")
            val sha=java.security.MessageDigest.getInstance("SHA-256").digest(f.readBytes()).joinToString(""){"%02x".format(it)}
            JiaAsset(id,sha){f.inputStream()}
        }
        val control=assets.first()
        check(runCatching{control.copy(sha="0".repeat(64)).verified()}.isFailure)
        check(runCatching{control.copy(stream={java.io.ByteArrayInputStream(ByteArray(12))}).verified()}.isFailure)
        lateinit var root:android.view.View
        ui.setContent{
            root=androidx.compose.ui.platform.LocalView.current.rootView
            CompositionLocalProvider(LocalJiaBench provides assets,LocalJiaBenchTime provides slot.value){
                AlphaDesignTheme("dark",motion=true){
                    Box(Modifier.fillMaxSize()){if(present.value)JiaPresence(session,DeskLanguage(false),false,""){}}
                }
            }
        }
        fun find(v:android.view.View):JiaStage?{
            if(v is JiaStage)return v
            if(v is android.view.ViewGroup)for(i in 0 until v.childCount)find(v.getChildAt(i))?.let{return it}
            return null
        }
        fun pss(tag:String):Int{
            val info=android.os.Debug.MemoryInfo()
            android.os.Debug.getMemoryInfo(info)
            val java=(Runtime.getRuntime().totalMemory()-Runtime.getRuntime().freeMemory())/1024
            android.util.Log.i("JiaQa","JU_PSS tag=$tag totalKiB=${info.totalPss} nativeKiB=${android.os.Debug.getNativeHeapAllocatedSize()/1024} javaKiB=$java graphicsKiB=${info.getMemoryStat("summary.graphics")}")
            return info.totalPss
        }
        fun mount(which:String,tag:String,change:()->Unit):JiaStage{
            val before=pss("before_"+tag)
            ui.runOnIdle{change()}
            var peak=before
            val start=android.os.SystemClock.elapsedRealtime()
            var got:JiaStage?=null
            ui.waitUntil(50000){
                // The test clock must deliver the recomposition requested by change().
                // Wall time alone does not dispatch Compose frames.
                val info=android.os.Debug.MemoryInfo()
                android.os.Debug.getMemoryInfo(info);peak=maxOf(peak,info.totalPss)
                val stage=ui.runOnUiThread{find(root)}
                check(stage?.lastError!=true)
                if(stage!=null && stage.lookId==which && stage.presented>=6 && stage.frames>=20)got=stage
                if(got==null)Thread.sleep(75)
                got!=null
            }
            val s=checkNotNull(got)
            check(!s.lastError && session.owner==owner)
            val after=pss("ready_"+tag)
            android.util.Log.i("JiaQa","JU_MOUNT tag=$tag ms=${android.os.SystemClock.elapsedRealtime()-start} peakSampleKiB=${maxOf(peak,after)}")
            return s
        }
        fun onset(s:JiaStage,file:String){
            val voicePayload=JSONObject(java.io.File(context.filesDir,file+".json").readText())
            val a=JiaAudio.decode(voicePayload,if(file=="voice")"fr" else file)
            val wav=android.util.Base64.decode(voicePayload.getString("audioBase64"),android.util.Base64.DEFAULT)
            val b=java.nio.ByteBuffer.wrap(wav).order(java.nio.ByteOrder.LITTLE_ENDIAN)
            val hz=b.getInt(24)
            // First 10 ms window at or above -40 dBFS RMS, on the same PCM.
            val blockSamples=hz/100
            val first=(0 until ((wav.size-44)/2-blockSamples) step blockSamples).first{pos->
                var power=0.0
                for(i in pos until pos+blockSamples){val v=b.getShort(44+2*i).toDouble();power+=v*v}
                power/blockSamples>=327.68*327.68
            }
            val sound=first*1000/hz;wav.fill(0)
            val start=s.frames
            val consumed=s.presented
            val at=android.os.SystemClock.elapsedRealtime()
            Thread.sleep(3600)
            android.util.Log.i("JiaQa","JU_RATE look=${s.lookId} ms=${android.os.SystemClock.elapsedRealtime()-at} submissions=${s.frames-start} timestamps=${s.presented-consumed}")
            val initial=ui.runOnIdle{s.isolateSpeechForBench=true;s.presented}
            ui.waitUntil(30000){s.presented>=initial+5}
            val (w,h)=ui.runOnUiThread{
                if(p1SurfaceOnly){
                    val scale=minOf(1f,s.currentBudget.toFloat()/maxOf(s.width,s.height))
                    Math.round(s.width*scale) to Math.round(s.height*scale)
                }else 384 to 270
            }
            if(p1SurfaceOnly){
                val actual=ui.runOnUiThread{s.viewportForBench()}
                android.util.Log.i("JiaQa","JU_VIEWPORT look=${s.lookId} actual=${actual.first}x${actual.second} target=${w}x$h")
                check(actual.first==w && actual.second==h)
            }
            ui.runOnIdle{
                val flags=(root.layoutParams as android.view.WindowManager.LayoutParams).flags
                check(BuildConfig.DEBUG && (flags and android.view.WindowManager.LayoutParams.FLAG_SECURE)==0)
            }
            fun pixels():IntArray{
                val frame=ui.runOnUiThread{checkNotNull(s.getBitmap(w,h))}
                val values=IntArray(w*h)
                frame.getPixels(values,0,w,0,0,w,h);frame.recycle();return values
            }
            fun changes(a:IntArray,b:IntArray):Int{
                var n=0
                for(i in a.indices){
                    val x=a[i];val y=b[i]
                    if(kotlin.math.abs((x and 255)-(y and 255))>18 ||
                        kotlin.math.abs((x shr 8 and 255)-(y shr 8 and 255))>18 ||
                        kotlin.math.abs((x shr 16 and 255)-(y shr 16 and 255))>18)n++
                }
                return n
            }
            // Readbacks perturb frame timing. Keep cadence and onset windows separate.
            val base=pixels();Thread.sleep(550)
            val noise=changes(base,pixels())
            val ref=pixels()
            val jitter=maxOf(noise,changes(base,ref))
            check(ref.toSet().size>24)
            var low=-1;var high=-1;var maxDelta=0
            ui.runOnIdle{s.voice=a}
            runBlocking{
                val player=async(kotlinx.coroutines.Dispatchers.Default){a.play()}
                while(!player.isCompleted && high<0){
                    val lo=a.clockMs.toInt()
                    if(lo>0){
                        val d=changes(ref,pixels());maxDelta=maxOf(maxDelta,d)
                        val hi=a.clockMs.toInt()
                        if(d>jitter+3 && hi>=lo && s.firstLipSubmission in 0..hi){low=lo;high=hi}
                    }
                    kotlinx.coroutines.delay(25)
                }
                player.await()
            }
            ui.runOnIdle{s.voice=null;s.isolateSpeechForBench=false}
            android.util.Log.i("JiaQa","JU_ONSET look=${s.lookId} pcmMs=$sound driveMs=${s.firstLipSubmission} sampleMs=$low..$high noise=$jitter delta=$maxDelta dimensions=${w}x$h")
            check(a.completed && s.firstLipSubmission>=0)
            if(p1SurfaceOnly)check(low>=0 && high>=low){"No observed P1 surface change"}
        }
        ui.waitForIdle()
        fun closeStage(s:JiaStage){
            ui.runOnIdle{present.value=false}
            ui.waitUntil(10000){s.detachedForBench}
            val f=s.frames
            Thread.sleep(2000);check(f==s.frames && session.owner==owner)
            pss("after_exit_"+s.lookId)
            android.util.Log.i("JiaQa","JU_RELEASE look=${s.lookId} detached=true stopped=true")
        }
        fun swapAndExit():List<java.lang.ref.WeakReference<JiaStage>>{
            val one=mount("P0","load"){present.value=true}
            if(!p1SurfaceOnly)onset(one,"voice") else {
                // Exercise the precise inherited-size condition regardless of host load.
                val before=ui.runOnIdle{one.lowBudgetForBench();one.presented}
                ui.waitUntil(30000){one.currentBudget==432 && one.presented>=before+10}
            }
            val two=mount("P1","change"){slot.value=18000000L}
            check(one.detachedForBench && two.startingBudget==one.currentBudget)
            onset(two,"en")
            closeStage(two)
            return listOf(java.lang.ref.WeakReference(one),java.lang.ref.WeakReference(two))
        }
        val old=swapAndExit()
        if(p1SurfaceOnly){session.close();return}
        fun inspect(tag:String){
            // Best effort diagnostic in the test process only, not an application GC.
            System.gc();Thread.sleep(800)
            android.util.Log.i("JiaQa","JU_WEAK phase=$tag cleared=${old.count{it.get()==null}} of=2")
            pss(tag)
        }
        inspect("after_test_gc")
        val again=mount("P1","reopen"){present.value=true}
        check(old.none{it.get()===again} && again.startingBudget==Int.MAX_VALUE)
        closeStage(again)
        inspect("after_reopen_gc")
        session.close()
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
        val allowMotion=mutableStateOf(true)
        val clock=mutableStateOf(17999999L)
        val assets=listOf(JiaAsset("P0",digest){file.inputStream()},JiaAsset("P1",other){next.inputStream()})
        val fake=ReadOnly("talent")
        fake.hold.complete(Unit)
        val session=JoblySession(fake)
        runBlocking{session.login("fixture","local")}
        lateinit var root:android.view.View
        ui.setContent{root=androidx.compose.ui.platform.LocalView.current.rootView;CompositionLocalProvider(LocalJiaBench provides assets, LocalJiaBenchTime provides clock.value){
            AlphaDesignTheme("dark",motion=allowMotion.value){JoblyDesk(session){}}
        }}
        ui.onNodeWithContentDescription("J’IA").assertIsDisplayed().performClick()
        ui.waitUntil(30000){ui.onAllNodesWithTag("jia-live").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithTag("jia-live").assertIsDisplayed()
        fun find(v:android.view.View):JiaStage?{
            if(v is JiaStage)return v
            if(v is android.view.ViewGroup)for(i in 0 until v.childCount)find(v.getChildAt(i))?.let{return it}
            return null
        }

        fun assertIsolated(){
            ui.runOnIdle{
                val flags=(root.layoutParams as android.view.WindowManager.LayoutParams).flags
                check(BuildConfig.DEBUG && (flags and android.view.WindowManager.LayoutParams.FLAG_SECURE)==0)
                check(session.role=="talent" && !session.institutionOnly)
            }
        }
        fun observe(v:JiaStage){
            assertIsolated()
            check(ui.runOnIdle{v.isShown && !v.lastError && find(root)===v})
            val tag=v.lookId
            val api=android.os.Build.VERSION.SDK_INT
            ui.onNodeWithTag("jia-live").assertIsDisplayed()
            val stamp=java.time.Instant.now()
            // Only the unprotected, offline instrumentation window is eligible.
            val itn=androidx.test.platform.app.InstrumentationRegistry.getInstrumentation()
            val picture=itn.uiAutomation.takeScreenshot()
            if(picture==null){
                android.util.Log.i("JiaQa","JU_WINDOW api=$api look=$tag unavailable")
                check(api==26)
                return
            }
            try{
                val dest=java.io.File(context.filesDir,tag+".png")
                dest.outputStream().use{check(picture.compress(android.graphics.Bitmap.CompressFormat.PNG,100,it))}
                android.util.Log.i("JiaQa","JU_MAYAK look=$tag captured=$stamp api=$api px="+picture.width+"x"+picture.height)
            }finally{picture.recycle()}
        }
        val stage=ui.runOnIdle{checkNotNull(find(root))}
        assertIsolated()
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
        val dock=ui.onNodeWithTag("talent-dock").fetchSemanticsNode().boundsInRoot
        val button=ui.onNodeWithTag("jia-ask").assertIsDisplayed().assertIsNotEnabled().fetchSemanticsNode().boundsInRoot
        val label=ui.onNodeWithTag("dock-label-"+Desk.FILES.route,useUnmergedTree=true)
        val layouts=mutableListOf<androidx.compose.ui.text.TextLayoutResult>()
        label.assertIsDisplayed().performSemanticsAction(androidx.compose.ui.semantics.SemanticsActions.GetTextLayoutResult){it(layouts)}
        android.util.Log.i("JiaQa","JU_WINDOW dock=${dock.top} button=${button.top}..${button.bottom} lines=${layouts.single().lineCount} overflow=${layouts.single().hasVisualOverflow}")
        val layout=layouts.single()
        android.util.Log.i("JiaQa","JU_LABEL width=${layout.size.width} height=${layout.size.height} textWidth=${layout.multiParagraph.width} textHeight=${layout.multiParagraph.height} exceeds=${layout.multiParagraph.didExceedMaxLines}")
        observe(stage)
        val live=ui.onNodeWithTag("jia-live")
        val initialLeft=live.fetchSemanticsNode().boundsInRoot.left
        live.fetchSemanticsNode().config[androidx.compose.ui.semantics.SemanticsActions.CustomActions].first{it.label=="Placer à gauche"}.let{move->
            check(ui.runOnIdle{move.action()})
        }
        ui.waitForIdle()
        val moved=live.fetchSemanticsNode().boundsInRoot.left
        check(moved<initialLeft && ui.runOnIdle{find(root)===stage})
        live.fetchSemanticsNode().config[androidx.compose.ui.semantics.SemanticsActions.CustomActions].first{it.label=="Placer à droite"}.let{move->
            check(ui.runOnIdle{move.action()})
        }
        ui.waitForIdle()
        check(live.fetchSemanticsNode().boundsInRoot.left==initialLeft)
        android.util.Log.i("JiaQa","JU_POSITION right=$initialLeft left=$moved restored=true")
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
        ui.onNodeWithTag("jia-live").performScrollTo()
        ui.waitUntil(40000){changed.frames>=40 && changed.presented>=6}
        observe(changed)
        val followUp=ui.onNodeWithTag("jia-ask").assertIsDisplayed().assertIsEnabled().fetchSemanticsNode().boundsInRoot
        val lowerEdge=ui.onNodeWithTag("talent-dock").fetchSemanticsNode().boundsInRoot.top
        android.util.Log.i("JiaQa","JU_AFTER_REPLY bottom=${followUp.bottom} dock=$lowerEdge gap=${lowerEdge-followUp.bottom}")
        check(followUp.bottom<lowerEdge && followUp.height>=48*context.resources.displayMetrics.density)
        check(changed.startingBudget==stage.currentBudget)
        android.util.Log.i("JiaQa","JU_BUDGET inherited=${changed.startingBudget}")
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
        ui.runOnIdle{allowMotion.value=false}
        ui.waitUntil(10000){ui.runOnUiThread{!back.motion && find(root)===back}}
        val startReduced=back.frames
        ui.runOnIdle{back.motion=false;back.wake()}
        ui.waitUntil(25000){back.frames>=startReduced+12}
        Thread.sleep(2800)
        val stopped=back.frames
        Thread.sleep(500)
        assertEquals(stopped,back.frames)
        check(ui.runOnIdle{!back.motion && !back.lastError && find(root)===back})
        ui.onNodeWithTag("jia-goal").performScrollTo().assertTextContains("test")
        Thread.sleep(600)
        assertEquals(stopped,back.frames)
        check(ui.runOnIdle{back.stillReady})
        android.util.Log.i("JiaQa","JU_REDUCED stopped=true buffers=${back.presented} stableFrames=$stopped ready=true")
        assertTrue("No visible articulated model",rendered)
        check(layouts.single().lineCount==1 && !layouts.single().hasVisualOverflow)
        check(button.bottom<dock.top && button.height>=48*context.resources.displayMetrics.density)
    }

    @Test fun readingAndControl(){
        val fake=ReadOnly("talent")
        fake.hold.complete(Unit)
        val session=JoblySession(fake)
        runBlocking{session.login("fixture","local")}
        val original=session.owner
        val pass=mutableStateOf(0)
        val routes=Desk.allowed("talent").take(5)
        check(routes.size==5 && routes[2]==Desk.JIA && Desk.FILES in routes)
        val opened=mutableListOf<Desk>()
        ui.setContent{
            val t=DeskLanguage(pass.value==1,pass.value==2)
            val base=LocalDensity.current
            CompositionLocalProvider(LocalDensity provides Density(base.density,2f)){
                AlphaDesignTheme(if(pass.value==1)"light" else "dark",motion=false){
                    TalentReader(true,t.arabic){
                        Column(Modifier.fillMaxSize().safeDrawingPadding()){
                            Box(Modifier.weight(1f)){
                                DeskContent(session,t,Desk.JIA,{opened+=it},{error("lost session")})
                            }
                            TalentDock(routes,Desk.JIA,t,{opened+=it},false)
                        }
                    }
                }
            }
        }
        ui.waitUntil(20000){ui.onAllNodesWithTag("jia-goal").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithTag("jia-live").assertDoesNotExist()
        ui.onNodeWithTag("jia-ask").performScrollTo().assertIsNotEnabled()
        ui.onNodeWithTag("jia-goal").performScrollTo().performTextInput("test")
        fun awaitControl(tag:String){
            ui.waitUntil(15000){ui.onAllNodesWithTag(tag).fetchSemanticsNodes().isNotEmpty()}
        }
        val history=JSONObject().put("conversation",JSONObject().put("id","test").put("ecosystem","TALENT"))
            .put("messages",org.json.JSONArray().put(JSONObject().put("conversationId","test")))
        check(validJiaHistory(history,"TALENT") && !validJiaHistory(history,"RECRUITER"))
        history.getJSONArray("messages").getJSONObject(0).put("conversationId","different")
        check(!validJiaHistory(history,"TALENT"))
        fake.offline=true
        ui.onNodeWithTag("jia-refresh").performScrollTo().performClick()
        awaitControl("offline"+Desk.JIA.route)
        fake.offline=false
        ui.onNodeWithTag("retry"+Desk.JIA.route).performScrollTo().performClick()
        awaitControl("jia-goal")
        ui.onNodeWithTag("jia-goal").performScrollTo().assertTextContains("test")
        for(i in 0..2){
            ui.runOnIdle{pass.value=i}
            val cta=ui.onNodeWithTag("jia-ask")
            cta.performScrollTo().assertIsDisplayed().assertIsEnabled()
            for(tab in routes){
                val node=ui.onNodeWithTag("dock-label-"+tab.route,useUnmergedTree=true)
                node.performScrollTo().assertIsDisplayed()
                val outputs=mutableListOf<androidx.compose.ui.text.TextLayoutResult>()
                node.performSemanticsAction(androidx.compose.ui.semantics.SemanticsActions.GetTextLayoutResult){it(outputs)}
                check(outputs.single().lineCount==1 && !outputs.single().hasVisualOverflow)
            }
            ui.onNodeWithTag("jia-goal").performScrollTo().assertTextContains("test")
            android.util.Log.i("JiaQa","JU_TYPE locale=$i font=2.0 labels=5 overflow=false input=true")
        }
        ui.onNodeWithTag("jia-ask").performScrollTo().performClick()
        ui.onNodeWithText("إلغاء").performClick()
        fake.denied=true
        ui.onNodeWithTag("jia-refresh").performScrollTo().performClick()
        awaitControl("error"+Desk.JIA.route)
        ui.onNodeWithTag("jia-goal").assertDoesNotExist()
        fake.denied=false
        ui.onNodeWithTag("retry"+Desk.JIA.route).performScrollTo().performClick()
        awaitControl("jia-goal")
        ui.onNodeWithTag("jia-ask").performScrollTo().assertIsNotEnabled()
        android.util.Log.i("JiaQa","JU_DRAFT offline=retained forbidden=cleared confirmed=false threadCheck=true")
        check(session.owner==original && fake.requests.none{it.startsWith("/ai/")||it=="/jia/timed-voice"} && opened.isEmpty())
    }
}
