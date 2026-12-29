package com.jobly.android

import android.content.Context
import com.google.android.filament.android.UiHelper
import kotlin.math.roundToInt
import android.opengl.Matrix
import android.view.Choreographer
import android.view.TextureView
import com.google.android.filament.utils.ModelViewer
import com.google.android.filament.utils.Utils
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.sin

internal fun lookAtSlot(size:Int,ms:Long):Int {
    require(size>0)
    val slot=ms.coerceAtLeast(0L)/18000000L
    if(size<=2)return (slot%size).toInt()
    fun mix(value:Long):Long {
        var x=value.toInt()
        repeat(2){x=(x xor (x ushr 16))*0x45d9f3b}
        return (x xor (x ushr 16)).toLong() and 0xffffffffL
    }
    val group=slot/size
    val first=(mix(group+173)%size).toInt()
    val pos=(slot%size).toInt()
    if(pos==0)return first
    val rest=(0 until size).filter{it!=first}.toMutableList()
    for(i in rest.lastIndex downTo 1) java.util.Collections.swap(rest,i,(mix(group+991+i)%(i+1)).toInt())
    if(rest.last()==(mix(group+174)%size).toInt())java.util.Collections.swap(rest,0,rest.lastIndex)
    return rest[pos-1]
}

/** Retain an observed GPU limit across wardrobe swaps, never across sessions. */
internal class JiaSurfaceLimit(var pixels:Int=Int.MAX_VALUE)
internal class JiaStage(context:Context,private val limit:JiaSurfaceLimit=JiaSurfaceLimit()):TextureView(context),Choreographer.FrameCallback {
    var lookId=""
    internal var isolateSpeechForBench=false
    internal var firstLipSubmission=-1
        private set
    internal val detachedForBench get()=!isAttachedToWindow && viewer==null && voice==null && pending==null
    var speechSamples=0;private set
    var largestSpeechGap=0;private set
    var lastSpeechMs=-1;private set
    var timedBuffers=0;private set
    var maxAudioDifference=0;private set
    var speechSurfaceSamples=0;private set
    private var sampledAudio:JiaAudio?=null
    private var lastSpeechBuffer=0
    private var viewer:ModelViewer?=null
    private val choreographer=Choreographer.getInstance()
    private var previous=0L
    private var warm=0
    private var stillSince=0L
    private var stillBaseline=0L
    internal val stillReady get()=!motion && warm==0 && firstModelBuffer<0L && !lastError
    var frames=0;private set
    var jawFrames=0;private set
    // Count distinct timestamps of buffers consumed by TextureView, not render() calls.
    var presented=0;private set
    private var lastBuffer=0L
    private var sizedAt=0
    private var slow=0
    private var budgetWidth=0
    private var budgetHeight=0
    private var budget=limit.pixels
    val startingBudget=budget
    val currentBudget get()=budget
    private var measured=0
    private var applied=0
    private val helper=UiHelper(UiHelper.ContextErrorPolicy.DONT_CHECK)
    internal fun lowBudgetForBench(){
        check(BuildConfig.DEBUG && isAttachedToWindow && voice==null && active)
        budget=432
        limit.pixels=budget
        applyBudget()
    }
    internal fun viewportForBench():Pair<Int,Int>{
        check(BuildConfig.DEBUG)
        val v=checkNotNull(viewer).view.viewport
        return v.width to v.height
    }
    // UiHelper 1.68.5 sets the inherited buffer size before TextureView is
    // available but its first resize callback can still carry the layout size.
    // Resolve this once per new SurfaceTexture, including reduced motion.
    private var checkedSurface:android.graphics.SurfaceTexture?=null
    private fun reconcileViewport(model:ModelViewer){
        val surface=surfaceTexture?:return
        if(checkedSurface===surface || !helper.isReadyToRender)return
        if(budget!=Int.MAX_VALUE && applied==budget){
            val w=helper.desiredWidth
            val h=helper.desiredHeight
            val current=model.view.viewport
            if(w>0 && h>0 && (current.width!=w || current.height!=h)){
                if(BuildConfig.DEBUG)android.util.Log.i("JiaQa","JU_RESIZE look=$lookId old=${current.width}x${current.height} buffer=${w}x$h")
                helper.setDesiredSize(w,h)
            }
        }
        checkedSurface=surface
    }
    private fun tuneSurface(delta:Long){
        if(width<=0 || height<=0 || !isAvailable)return
        val timestamp=surfaceTexture?.timestamp?:0L
        if(timestamp>0 && timestamp!=lastBuffer){presented++;lastBuffer=timestamp}
        if(!motion || voice!=null || frames<6)return
        if(delta in 60_000_000L..1_000_000_000L)slow++ else slow=(slow-1).coerceAtLeast(0)
        // Two bounded steps, keeping the Compose viewport and pointer geometry stable.
        // Do not resize on speech or on a single long frame (e.g. resume).
        measured++
        if(slow>=5 && measured>=10 && budget>432 && maxOf(width,height)>432){
            budget=if(budget>540 && maxOf(width,height)>540)540 else 432
            limit.pixels=budget
            measured=0;slow=0
        }
        applyBudget()
    }
    private fun applyBudget(){
        if(width<=0 || height<=0 || budget==Int.MAX_VALUE || (budgetWidth==width && budgetHeight==height && applied==budget))return
        val ratio=minOf(1f,budget.toFloat()/maxOf(width,height))
        val w=(width*ratio).roundToInt().coerceAtLeast(1)
        val h=(height*ratio).roundToInt().coerceAtLeast(1)
        helper.setDesiredSize(w,h)
        budgetWidth=width;budgetHeight=height;applied=budget;sizedAt=frames
        if(BuildConfig.DEBUG)android.util.Log.i("JiaQa","JIA_BUDGET ${w}x$h at=$sizedAt")
    }
    var lastError=false;private set
    var onError:()->Unit={}
    var motion=true
    var active=false
    var voice:JiaAudio?=null
    var thinking=false
    var attending=false
    var onPresented:()->Unit={}
    private var firstModelBuffer=0L
    private var fill:com.google.android.filament.IndirectLight?=null
    var daylight=false
        set(value){field=value;viewer?.let(::setBackdrop)}
    private fun setBackdrop(model:ModelViewer){
        model.renderer.clearOptions=com.google.android.filament.Renderer.ClearOptions().apply{
            clear=true
            clearColor=if(daylight)floatArrayOf(.79f,.875f,.977f,1f) else floatArrayOf(.13f,.23f,.36f,1f)
        }
    }
    private var gesture=0L
    private val mouth=FloatArray(4)
    private class Bone(val id:Int,val neutral:FloatArray,val live:FloatArray=FloatArray(16))
    private class Face(val id:Int,val names:Array<String>,val weights:FloatArray=FloatArray(names.size))
    private val bones=mutableMapOf<String,Bone>()
    private val faces=mutableListOf<Face>()
    private var pending:ByteBuffer?=null
    fun load(data:ByteBuffer){
        pending=data
        initializeIfSized()
    }
    override fun onSizeChanged(w:Int,h:Int,oldw:Int,oldh:Int){
        super.onSizeChanged(w,h,oldw,oldh)
        initializeIfSized()
    }
    private fun initializeIfSized(){
        if(!isAttachedToWindow || width<=0 || height<=0 || viewer!=null)return
        val data=pending?:return
        pending=null
        try {
            Utils.init()
            applyBudget()
            val model=ModelViewer(this,uiHelper=helper)
            viewer=model
            // Frame the whole upper body. Use the short axis on narrow panels.
            model.cameraFocalLength=51f*minOf(1f,width.toFloat()/height)
            setBackdrop(model)
            val lights=model.engine.lightManager
            val key=lights.getInstance(model.light)
            lights.setDirection(key,.28f,-.31f,-.91f)
            lights.setIntensity(key,88000f)
            model.camera.setExposure(14f,1f/125f,100f)
            fill=com.google.android.filament.IndirectLight.Builder()
                .irradiance(1,floatArrayOf(1f,.98f,.96f)).intensity(24000f).build(model.engine)
            model.scene.indirectLight=fill


            model.view.setShadowingEnabled(false)

            model.loadModelGlb(data)

            val asset=checkNotNull(model.asset)
            require(asset.boundingBox.halfExtent.all{it.isFinite()} && asset.boundingBox.halfExtent.any{it>0f})
            model.transformToUnitCube()
            if(BuildConfig.DEBUG)android.util.Log.i("JiaQa","JIA_VIEW ${width}x$height center=${asset.boundingBox.center.toList()} extent=${asset.boundingBox.halfExtent.toList()}")
            val tm=model.engine.transformManager
            val rm=model.engine.renderableManager
            // The deformation of a skinned bust can exceed a mesh's static bounds.
            for(entity in asset.entities){
                val instance=rm.getInstance(entity)
                if(instance!=0)rm.setCulling(instance,false)
            }
            for(n in listOf("JIA_HEAD","JIA_SHOULDER_L","JIA_SHOULDER_R","JIA_ELBOW_L","JIA_ELBOW_R","JIA_INDEX_L","JIA_INDEX_R")){
                val id=tm.getInstance(asset.getFirstEntityByName(n))
                check(id!=0)
                val bind=FloatArray(16)
                tm.getTransform(id,bind)
                bones[n]=Bone(id,bind)
            }
            for(n in listOf("JIA_FACE_LOCKED","JIA_NECK")){
                val entity=asset.getFirstEntityByName(n)
                val id=rm.getInstance(entity)
                val names=asset.getMorphTargetNames(entity)
                check(id!=0 && names.size==13 && rm.getMorphTargetCount(id)==names.size && "jawOpen" in names)
                faces.add(Face(id,names))
            }
            gesture=android.os.SystemClock.uptimeMillis()
            wake()
        } catch(e:Exception){fail()} catch(e:LinkageError){fail()}
    }
    private fun fail(){lastError=true;pause();onError()}
    fun wake(){
        choreographer.removeFrameCallback(this)
        if(active && !lastError && viewer!=null && isAttachedToWindow){
            warm=12
            stillSince=0L
            stillBaseline=surfaceTexture?.timestamp?:0L
            choreographer.postFrameCallback(this)
        }
    }
    fun greet(){gesture=android.os.SystemClock.uptimeMillis();wake()}
    fun pause(){choreographer.removeFrameCallback(this);slow=0;measured=0;previous=0L}
    override fun onAttachedToWindow(){super.onAttachedToWindow();initializeIfSized();wake()}
    override fun onDetachedFromWindow(){
        pause();active=false;voice=null;sampledAudio=null;pending=null
        viewer?.let{model->fill?.let{lamp->
            model.scene.indirectLight=null
            model.engine.destroyIndirectLight(lamp)
        }}
        fill=null;onPresented={};onError={}
        super.onDetachedFromWindow()
        checkedSurface=null;viewer=null;bones.clear();faces.clear()
    }
    override fun doFrame(nanos:Long){
        if(!active || !isAttachedToWindow || lastError)return
        // Leave headroom for UI work at rest. Speech still follows AudioTrack.
        val rest=voice==null && !thinking && !attending && frames>32 &&
            android.os.SystemClock.uptimeMillis()-gesture>1750
        if(nanos-previous<(if(rest)48_000_000L else 32_000_000L)){choreographer.postFrameCallback(this);return}
        val model=viewer?:return
        try{
            reconcileViewport(model)
            tuneSurface(nanos-previous)
            previous=nanos
            val time=android.os.SystemClock.uptimeMillis()
            // Timestamp delivery can lag the commands, particularly on software
            // GPUs. Observe the compositor without rendering another neutral pose.
            if(!motion && warm==0){
                if(firstModelBuffer>=0L){
                    if(lastBuffer>0L && lastBuffer!=stillBaseline){
                        firstModelBuffer=-1L
                        onPresented()
                    }else if(time-stillSince<5000L){
                        choreographer.postFrameCallbackDelayed(this,80L)
                    }else fail()
                }
                return
            }
            val bodyMotion=motion && !(BuildConfig.DEBUG && isolateSpeechForBench)
            val wave=if(bodyMotion)sin((time%6500)*2*Math.PI/6500).toFloat() else 0f
            val t=((time-gesture)/1650f).coerceIn(0f,1f)
            val lift=if(bodyMotion)sin(t*Math.PI).toFloat().let{it*it} else 0f
            val blink=if(bodyMotion)(1f-kotlin.math.abs((time%4250)-110)/110f).coerceAtLeast(0f) else 0f
            val cue=if(bodyMotion)voice?.clockMs?:0f else 0f
            val phrase=if(cue>0f)voice?.emphasis(cue)?:0f else 0f
            val listen=if(bodyMotion && attending && !thinking && voice==null)1f else 0f
            val tm=model.engine.transformManager
            tm.openLocalTransformTransaction()
            try { for((name,b) in bones){
                b.neutral.copyInto(b.live)
                when(name){
                    "JIA_HEAD"->{
                        Matrix.rotateM(b.live,0,2.2f*wave+3*lift-1.5f*phrase,0f,1f,0f)
                        Matrix.rotateM(b.live,0,if(thinking)2*wave else 2*lift+2*phrase+listen*(1.2f+wave),1f,0f,0f)
                    }
                    "JIA_SHOULDER_R"->Matrix.rotateM(b.live,0,7*lift+2*phrase,-1f,0f,1f)
                    "JIA_ELBOW_R"->Matrix.rotateM(b.live,0,-11*lift-4*phrase,1f,0f,0f)
                    "JIA_INDEX_R"->Matrix.rotateM(b.live,0,-5*lift-3*phrase,1f,0f,0f)
                    "JIA_SHOULDER_L"->Matrix.rotateM(b.live,0,1.1f*wave-1.7f*phrase,1f,0f,0f)
                }
                tm.setTransform(b.id,b.live)
            }
            } finally { tm.commitLocalTransformTransaction() }
            var judged=-1
            val speech=voice
            if(speech!=null && motion){
                val cursor=speech.clockMs
                speech.sample(cursor,mouth)
                if(BuildConfig.DEBUG){
                    if(sampledAudio!==speech){
                        sampledAudio=speech;lastSpeechMs=-1;largestSpeechGap=0
                        firstLipSubmission=-1
                        timedBuffers=0;maxAudioDifference=0;speechSurfaceSamples=0;speechSamples=0;lastSpeechBuffer=presented
                    }
                    if(firstLipSubmission<0 && cursor>0f && mouth.any{it>.035f})judged=cursor.toInt()
                    if(cursor>0f && cursor<speech.durationMs && cursor.toInt()>lastSpeechMs){
                        if(lastSpeechMs>=0)largestSpeechGap=maxOf(largestSpeechGap,cursor.toInt()-lastSpeechMs)
                        lastSpeechMs=cursor.toInt();speechSamples++
                        speech.presentationDelta(cursor)?.let{d->timedBuffers++;maxAudioDifference=maxOf(maxAudioDifference,d)}
                        if(presented!=lastSpeechBuffer){speechSurfaceSamples++;lastSpeechBuffer=presented}
                    }
                }
            }else{sampledAudio=null;mouth.fill(0f)}
            if(mouth[0]>0)jawFrames++
            for(face in faces){
                for(i in face.names.indices)face.weights[i]=when(face.names[i]){
                    "eyeBlinkLeft","eyeBlinkRight"->blink
                    "mouthSmileLeft","mouthSmileRight"->.23f*lift+.065f*listen+.05f*phrase
                    "browInnerUp"->if(thinking).22f*wave.coerceAtLeast(0f) else .13f*lift+.08f*phrase+.055f*listen
                    "jawOpen"->mouth[0]
                    "mouthFunnel"->mouth[1]
                    "mouthPucker"->mouth[2]
                    "mouthClose"->mouth[3]
                    else->0f
                }
                model.engine.renderableManager.setMorphWeights(face.id,face.weights,0)
            }
            model.animator?.updateBoneMatrices()
            model.render(nanos)
            if(firstModelBuffer>=0 && model.progress>=1f && model.scene.entityCount>1 && presented>0){
                if(firstModelBuffer==0L)firstModelBuffer=presented.toLong()
                else if(presented>=firstModelBuffer+2){
                    firstModelBuffer=-1;onPresented()
                }
            }
            if(judged>=0)firstLipSubmission=judged
            frames++
            if(BuildConfig.DEBUG && (frames==15 || frames%90==0))
                android.util.Log.i("JiaQa","JIA_SCENE $frames progress=${model.progress} entities=${model.scene.entityCount} shown=$isShown available=$isAvailable")
            // Charge the warm-up budget on every ready submission, including
            // those waiting for a new SurfaceTexture timestamp. Short-circuiting
            // this decrement used to add another 12 renders after presentation.
            if(!motion && warm>0 && isAvailable && model.progress>=1f && model.scene.entityCount>1){
                if(warm==12)stillBaseline=lastBuffer
                warm--
                if(warm==0)stillSince=time
            }
            if(motion || warm>0 || firstModelBuffer>=0L)choreographer.postFrameCallback(this)
        }catch(e:Exception){fail()}
    }
}
