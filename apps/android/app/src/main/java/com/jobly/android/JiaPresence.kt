package com.jobly.android

import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.Alignment
import androidx.compose.ui.AbsoluteAlignment
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.ui.graphics.Color
import kotlin.math.roundToInt
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.findViewTreeLifecycleOwner
import kotlinx.coroutines.*
import org.json.JSONObject
import java.nio.ByteBuffer
import java.security.MessageDigest

internal data class JiaAsset(val id:String,val sha:String,val stream:()->java.io.InputStream){
    /** GLB header specifies the exact little endian size. Keep only one full
     * transport buffer and a bounded digest window, including for compressed APK assets. */
    fun verified():ByteBuffer=java.io.DataInputStream(stream()).use{source->
        val header=ByteArray(12)
        source.readFully(header)
        val h=ByteBuffer.wrap(header).order(java.nio.ByteOrder.LITTLE_ENDIAN)
        require(h.int==0x46546c67 && h.int==2)
        val size=h.int
        require(size in 200..48*1024*1024)
        val digest=MessageDigest.getInstance("SHA-256")
        val result=ByteBuffer.allocateDirect(size)
        digest.update(header);result.put(header)
        val chunk=ByteArray(65536)
        while(result.hasRemaining()){
            val n=minOf(chunk.size,result.remaining())
            source.readFully(chunk,0,n)
            digest.update(chunk,0,n);result.put(chunk,0,n)
        }
        require(source.read()==-1)
        require(digest.digest().joinToString(""){"%02x".format(it)}==sha)
        result.rewind()
        result
    }
}
internal val LocalJiaBenchTime=staticCompositionLocalOf<Long?>{null}
internal val LocalJiaBench=staticCompositionLocalOf<List<JiaAsset>> {emptyList()}

@Composable internal fun JiaPresence(session:JoblySession,t:DeskLanguage,busy:Boolean,reply:String,expired:()->Unit){
    if((session.role!="talent" && session.role!="recruiter") || session.institutionOnly)return
    val context=LocalContext.current
    val lang=if(t.arabic)"ar" else if(t.english)"en" else "fr"
    fun label(fr:String,en:String,ar:String)=if(t.arabic)ar else if(t.english)en else fr
    val gallery=if(BuildConfig.DEBUG)LocalJiaBench.current else remember{
        BuildConfig.JIA_APPROVED.split(",").filter{it.isNotBlank()}.map{row->
            val id=row.substringBefore(":")
            JiaAsset(id,row.substringAfter(":")){context.assets.open("jia/approved/$id.glb",android.content.res.AssetManager.ACCESS_STREAMING)}
        }
    }
    val view=LocalView.current
    val lifecycle=view.findViewTreeLifecycleOwner()?.lifecycle
    val accessibility=remember(context){
        context.getSystemService(android.content.Context.ACCESSIBILITY_SERVICE) as android.view.accessibility.AccessibilityManager
    }
    var exploring by remember(accessibility){mutableStateOf(accessibility.isTouchExplorationEnabled)}
    DisposableEffect(accessibility){
        val listener=android.view.accessibility.AccessibilityManager.TouchExplorationStateChangeListener{exploring=it}
        accessibility.addTouchExplorationStateChangeListener(listener)
        exploring=accessibility.isTouchExplorationEnabled
        onDispose{accessibility.removeTouchExplorationStateChangeListener(listener)}
    }
    val scope=rememberCoroutineScope()
    var stage by remember{mutableStateOf<JiaStage?>(null)}
    var playing by remember{mutableStateOf<Job?>(null)}
    var speech by remember{mutableStateOf<JiaAudio?>(null)}
    var problem by remember{mutableStateOf(false)}
    var active by remember{mutableStateOf(false)}
    fun stop(){playing?.cancel();playing=null;speech=null;stage?.voice=null}
    DisposableEffect(lifecycle,session.owner,reply,lang){
        val observer=LifecycleEventObserver{_,event->
            if(event==Lifecycle.Event.ON_RESUME){active=true;stage?.let{it.active=true;it.wake()}}
            if(event==Lifecycle.Event.ON_PAUSE || event==Lifecycle.Event.ON_STOP){
                active=false;stop();stage?.let{it.active=false;it.pause()}
            }
        }
        lifecycle?.addObserver(observer)
        onDispose{lifecycle?.removeObserver(observer);stop();stage?.pause()}
    }
    if(gallery.isNotEmpty()){
        val surfaceLimit=remember(session.owner){JiaSurfaceLimit()}
        val benchTime=if(BuildConfig.DEBUG)LocalJiaBenchTime.current else null
        var index by remember(gallery){mutableIntStateOf(lookAtSlot(gallery.size,benchTime?:System.currentTimeMillis()))}
        LaunchedEffect(active,gallery,playing,benchTime){
            while(active && playing==null){
                val now=benchTime?:System.currentTimeMillis()
                index=lookAtSlot(gallery.size,now)
                delay(minOf(60000L,18000000L-now%18000000L))
            }
        }
        var location by remember(session.owner){mutableFloatStateOf(1f)}
        key(index,gallery[index].sha,session.owner){
            val asset=gallery[index]
            var unavailable by remember{mutableStateOf(false)}
            val bytes by produceState<ByteBuffer?>(null,asset){
                try{value=withContext(Dispatchers.IO){
                    asset.verified()
                }}catch(e:CancellationException){throw e}catch(_:Exception){unavailable=true}
            }
            val motion=LocalAlphaMotion.current && android.os.Build.VERSION.SDK_INT>=26 && android.animation.ValueAnimator.areAnimatorsEnabled() &&
                !exploring
            val data=bytes
            val light=MaterialTheme.colorScheme.surface.luminance()>.5f
            val attending=LocalJiaAttention.current
            val spoken=if(session.role=="recruiter")label("J’IA, conseillère recrutement","J’IA, recruiting adviser","J’IA، مستشارة التوظيف") else label("J’IA, conseillère carrière","J’IA, career coach","J’IA، مستشارة مهنية")
            val ready=remember{mutableStateOf(false)}
            val height=(LocalConfiguration.current.screenHeightDp*.30f).coerceIn(164f,248f).dp
            if(unavailable)Text(label("Animation indisponible","Animation unavailable","الحركة غير متاحة"),modifier=Modifier.semantics{liveRegion=LiveRegionMode.Polite})
            else BoxWithConstraints(Modifier.fillMaxWidth().height(height).clip(RoundedCornerShape(20.dp))
                .background(if(light)AlphaDesign.Glacier else MaterialTheme.colorScheme.surface)){
                // Move the Android layer in a reserved strip. No orbit, zoom,
                // or tap dispatch to the form or controls behind it.
                val side=minOf(maxWidth,maxOf(height,maxWidth*.58f))
                val gap=maxWidth-side
                val density=LocalDensity.current
                val travel=with(density){gap.toPx()}
                val atRight=location>=.5f
                val space=gap*maxOf(location,1f-location)
                val flip=if(atRight)label("Placer à gauche","Move left","نقل إلى اليسار") else label("Placer à droite","Move right","نقل إلى اليمين")
                if(space>=108.dp*density.fontScale && height>=120.dp*density.fontScale){
                    val words=when {
                        playing!=null->label("Lecture en cours","Speaking","قراءة الرد")
                        busy->label("Préparation de la réponse","Preparing your reply","جارٍ إعداد الرد")
                        session.role=="recruiter"->label("Conseillère recrutement","Recruiting adviser","مستشارة التوظيف")
                        else->label("Conseillère carrière","Career coach","مستشارة مهنية")
                    }
                    Column(Modifier.align(if(atRight)AbsoluteAlignment.CenterLeft else AbsoluteAlignment.CenterRight)
                        .width(space).padding(horizontal=10.dp).clearAndSetSemantics{},
                        verticalArrangement=Arrangement.spacedBy(5.dp)){
                        Text("J’IA",style=MaterialTheme.typography.titleLarge,
                            color=if(session.role=="talent" && !light)AlphaDesign.Canary else if(light)AlphaDesign.Sapphire else AlphaDesign.Glacier)
                        Text(words,style=MaterialTheme.typography.labelLarge,color=if(light)AlphaDesign.DarkSurface else Color.White)
                    }
                }
                if(data!=null)AndroidView(factory={ctx->JiaStage(ctx,surfaceLimit).also{
                    it.lookId=asset.id;stage=it;it.onError={unavailable=true}
                    it.onPresented={ready.value=true};it.daylight=light;it.load(data.duplicate())
                }},modifier=Modifier.align(AbsoluteAlignment.BottomLeft).width(side).fillMaxHeight()
                    .absoluteOffset{IntOffset((travel*location).roundToInt(),0)}
                    .clip(RoundedCornerShape(18.dp)).pointerInput(travel){
                        if(travel>0f)detectHorizontalDragGestures{_,dx->location=(location+dx/travel).coerceIn(0f,1f)}
                    }.testTag("jia-live").semantics{
                        contentDescription=spoken
                        if(travel>0f)customActions=listOf(CustomAccessibilityAction(flip){location=if(atRight)0f else 1f;true})
                    },
                    update={surface->
                        // A label, a drag or a loading overlay must not restart
                        // a resting render loop. Repaint only for visual changes.
                        val redraw=surface.active!=active || surface.motion!=motion || surface.daylight!=light ||
                            (motion && (surface.attending!=attending || surface.voice!==speech))
                        val startGesture=motion && surface.thinking!=busy
                        surface.active=active;surface.motion=motion;surface.voice=speech
                        if(surface.daylight!=light)surface.daylight=light
                        surface.attending=attending;surface.thinking=busy
                        when{
                            !active->surface.pause()
                            startGesture->surface.greet()
                            redraw->surface.wake()
                            else->Unit
                        }
                    })
                if(!ready.value)Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.surfaceVariant),
                    contentAlignment=Alignment.Center){
                    Text(label("Préparation de J’IA…","Preparing J’IA…","جارٍ تحضير J’IA…"),modifier=Modifier.semantics{liveRegion=LiveRegionMode.Polite})
                }
            }
        }
    }
    if(reply.isBlank() || busy)return
    if(playing!=null)TextButton(onClick={stop()}){Text(label("Arrêter","Stop","إيقاف"))}
    else ConfirmAction(t,label("Écouter la réponse","Listen to reply","استمع إلى الرد"),
        label("Envoyer uniquement la réponse au service vocal Jobly et la lire à voix haute ?",
            "Send only this answer to Jobly speech and play it aloud?",
            "هل تريد إرسال الرد فقط إلى خدمة الصوت في Jobly وقراءته بصوت عالٍ؟"),!active){
        problem=false
        playing=scope.launch{
            try{
                val role=session.role
                fun generation():Long=if(role=="recruiter")session.recruiterTicket() else session.photoTicket()
                val ticket=generation()
                fun authorized()=active && role==session.role && runCatching{generation()==ticket}.getOrDefault(false)
                var rest=reply.trim()
                while(rest.isNotEmpty()){
                    var n=minOf(rest.length,260)
                    if(n<rest.length)n=rest.take(n).lastIndexOfAny(charArrayOf('.','!','?',' ','\n')).takeIf{it>=60}?.plus(1)?:n
                    if(Character.isHighSurrogate(rest[n-1]))n--
                    val part=rest.take(n)
                    rest=rest.drop(n).trimStart()
                    check(authorized())
                    val payload=session.call("/jia/timed-voice","POST",JSONObject().put("text",part).put("lang",lang))
                    val audio=withContext(Dispatchers.Default){JiaAudio.decode(payload,lang)}
                    ensureActive()
                    check(authorized())
                    speech=audio
                    audio.play(::authorized)
                }
            }catch(e:CancellationException){throw e}
            catch(e:Exception){if((e as? JoblyFailure)?.status==401)expired() else problem=true}
            finally{if(playing==coroutineContext[Job]){playing=null;speech=null}}
        }
    }
    if(problem)Text(label("Lecture indisponible. La réponse reste accessible.","Audio unavailable. The answer remains available.","الصوت غير متاح. الرد متاح للقراءة."),color=MaterialTheme.colorScheme.error)
}
