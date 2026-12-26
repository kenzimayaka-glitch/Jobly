package com.jobly.android

import android.os.SystemClock
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import kotlinx.coroutines.delay

internal data class NativeAuthFrame(val scene: Int, val phrase: Int?, val alpha: Float)
internal object NativeAuthTimeline {
    const val CYCLE_MS = 35000L
    fun frame(elapsedMs: Long, motion: Boolean): NativeAuthFrame {
        if (!motion) return NativeAuthFrame(0, 0, 1f)
        val t = Math.floorMod(elapsedMs, CYCLE_MS)
        val scene = (t / 5000L).toInt()
        val slot = (t / 2500L).toInt()
        val phase = t % 2500L
        // 300ms clear zone after every slot boundary; 350ms fades within the slot.
        val alpha = when {
            phase < 300L -> 0f
            phase < 650L -> (phase - 300L) / 350f
            phase < 2150L -> 1f
            else -> (2500L - phase) / 350f
        }.coerceIn(0f, 1f)
        return NativeAuthFrame(scene, if(alpha > 0f) slot else null, alpha)
    }
}
private val approvedScenes = listOf(
    R.drawable.career_scene_search, null, R.drawable.career_scene_interview,
    R.drawable.career_scene_acceptance, R.drawable.career_scene_contract,
    R.drawable.career_scene_congrats, R.drawable.career_scene_growth
)
private val phrases = listOf(
    "trouvez l'opportunité à la hauteur de vos ambitions.", "découvrez les talents qui construiront votre avenir.",
    "votre avenir vous donne rendez-vous.", "invitez les talents qui font la différence.",
    "révélez tout votre potentiel.", "rencontrez les compétences dont vous avez besoin.",
    "vos compétences ouvrent de nouvelles portes.", "choisissez les talents qui feront votre réussite.",
    "donnez vie à vos ambitions.", "construisez des collaborations durables.",
    "savourez votre réussite, vous l'avez méritée.", "célébrez l'arrivée de vos nouveaux talents.",
    "continuez à grandir et à vous surpasser.", "accompagnez l'évolution de vos talents."
)

// Use the bundled talent portrait until the dedicated invitation photograph is approved.
// No credential, role or account data is collected by this visual component.
private val englishPhrases = listOf(
    "find a job that matches your ambitions.", "discover the people who will shape your future.",
    "your next opportunity awaits.", "invite candidates who make a difference.",
    "unlock your full potential.", "meet candidates with the skills you need.",
    "your skills open new doors.", "choose the team that will help you succeed.",
    "bring your ambitions to life.", "build lasting partnerships.",
    "enjoy your success. You earned it.", "welcome your new team members.",
    "keep learning and growing.", "help your team grow."
)
@Composable internal fun NativeAuthHero(motion: Boolean, modifier: Modifier = Modifier, compact: Boolean = false, language: String = "fr") {
    val english = language == "en"
    val owner = LocalLifecycleOwner.current
    var resumed by remember(owner) { mutableStateOf(owner.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) }
    DisposableEffect(owner) {
        val observer = LifecycleEventObserver { _, _ -> resumed = owner.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED) }
        owner.lifecycle.addObserver(observer)
        onDispose { owner.lifecycle.removeObserver(observer) }
    }
    var elapsed by remember { mutableLongStateOf(0L) }
    LaunchedEffect(resumed, motion) {
        if (!resumed || !motion) return@LaunchedEffect
        val start = authEpoch
        while (true) { elapsed = (SystemClock.elapsedRealtime() - start) % NativeAuthTimeline.CYCLE_MS; delay(50) }
    }
    var wallTime by remember { mutableLongStateOf(System.currentTimeMillis()) }
    LaunchedEffect(resumed) { if (resumed) while (true) { wallTime = System.currentTimeMillis(); delay(1000) } }
    val configuration = androidx.compose.ui.platform.LocalConfiguration.current
    val deviceLocale = configuration.locales[0] ?: java.util.Locale.getDefault()
    val locale = if (language == deviceLocale.language) deviceLocale else java.util.Locale.forLanguageTag(language)
    val stamp = remember(wallTime / 60000, locale) { java.text.DateFormat.getDateTimeInstance(java.text.DateFormat.SHORT, java.text.DateFormat.SHORT, locale).format(java.util.Date(wallTime)) }
    val frame = NativeAuthTimeline.frame(elapsed, motion)
    val heroHeight = if (compact) 84.dp else 224.dp
    Box(modifier.fillMaxWidth().height(heroHeight).background(AlphaDesign.DarkSurface)) {
        Crossfade(targetState = frame.scene, animationSpec = tween(if (motion) 800 else 0), label = "careerScene") { scene ->
            Box(Modifier.fillMaxWidth().height(heroHeight).background(AlphaDesign.DarkSurface)) {
                val drawable = approvedScenes[scene]
                if (drawable == null) {
                    val ctx = LocalContext.current
                    val portrait = remember(ctx) { runCatching { ctx.assets.open("ecosystem/talent-20.jpg").use { android.graphics.BitmapFactory.decodeStream(it)?.asImageBitmap() } }.getOrNull() }
                    if (portrait != null) Image(portrait,null,Modifier.fillMaxSize(),contentScale=ContentScale.Crop,alpha=0.95f)
                } else {
                    Image(painterResource(drawable), contentDescription = null, contentScale = ContentScale.Crop,
                        alpha = 0.95f, modifier = Modifier.fillMaxSize())
                }
                Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color(0x99081B33), Color(0x10081B33), Color(0xEE041331), Color(0xFF06142C)))))
            }
        }
        Row(Modifier.align(Alignment.TopCenter).fillMaxWidth().padding(12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
            Image(painterResource(R.drawable.jobly_official_wordmark), "JOBLY", modifier = Modifier
                .background(Color.White, androidx.compose.foundation.shape.RoundedCornerShape(8.dp))
                .padding(horizontal=8.dp,vertical=3.dp).width(110.dp).height(36.dp))
            Text(stamp, color = Color.White, style = MaterialTheme.typography.labelMedium, modifier = Modifier.weight(1f).padding(start = 8.dp), textAlign = androidx.compose.ui.text.style.TextAlign.End)
        }
        // Decorative copy yields to readable controls when the font is very large.
        if (!compact && androidx.compose.ui.platform.LocalDensity.current.fontScale <= 1.3f) frame.phrase?.let { index ->
            val talent = index % 2 == 0
            Text(buildAnnotatedString {
                withStyle(SpanStyle(color = (if(talent) AlphaDesign.Canary else Color(0xFF9CC5FF)).copy(alpha = frame.alpha))) {
                    append(if (english) (if (talent) "Candidates, " else "Recruiters, ") else if (talent) "Chers talents, " else "Chers recruteurs, ")
                }
                withStyle(SpanStyle(color = Color.White.copy(alpha = frame.alpha))) { append(if (english) englishPhrases[index] else phrases[index]) }
            }, modifier = Modifier.align(Alignment.BottomStart).clearAndSetSemantics { }.padding(start=20.dp,end=20.dp,bottom=24.dp),
                color = Color.White.copy(alpha = frame.alpha), style = MaterialTheme.typography.bodyLarge)
        }
    }
}

private val authEpoch = SystemClock.elapsedRealtime()
internal fun authMotion() = android.os.Build.VERSION.SDK_INT >= 26 && android.animation.ValueAnimator.areAnimatorsEnabled()

@Composable internal fun IdentityPanel(t:DeskLanguage,step:Int,enabled:Boolean,openDocument:(String)->Unit,content:@Composable ColumnScope.()->Unit) {
    val scroll=rememberScrollState()
    val motion=authMotion()
    val reveal=remember { androidx.compose.animation.core.Animatable(if(motion)0f else 1f) }
    val focus=androidx.compose.ui.platform.LocalFocusManager.current
    LaunchedEffect(step) {
        focus.clearFocus(force=true)
        scroll.scrollTo(0)
        if(motion){reveal.snapTo(0f);reveal.animateTo(1f,tween(320))}
    }
    MaterialTheme(colorScheme=if(step<0)joblyColorScheme(true).copy(surface=AlphaDesign.DarkSurface) else MaterialTheme.colorScheme){
    BoxWithConstraints(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.surface)
        .safeDrawingPadding().imePadding(),contentAlignment=Alignment.TopCenter) {
        val compact = maxHeight < 590.dp
        // Preserve the entire entry area in landscape, split screen and with the keyboard.
        val short = maxHeight < 320.dp
        val footerScroll = if (short) Modifier.verticalScroll(scroll) else Modifier
        androidx.compose.runtime.CompositionLocalProvider(androidx.compose.material3.LocalContentColor provides MaterialTheme.colorScheme.onSurface) {
            Column(Modifier.widthIn(max=560.dp).fillMaxSize().then(footerScroll)){
                Column(if (short) Modifier.fillMaxWidth() else Modifier.fillMaxWidth().weight(1f),
                    verticalArrangement=Arrangement.spacedBy((-16).dp)){
                    NativeAuthHero(motion,compact=compact,language=if(t.english)"en" else "fr")
                    val formScroll = if (short) Modifier else Modifier.weight(1f).verticalScroll(scroll)
                    Column(Modifier.fillMaxWidth().graphicsLayer { translationY=(1f-reveal.value)*14.dp.toPx() }
                        .clip(RoundedCornerShape(topStart=28.dp,topEnd=28.dp)).background(MaterialTheme.colorScheme.surface)
                        .then(formScroll).padding(horizontal=22.dp,vertical=14.dp),verticalArrangement=Arrangement.spacedBy(10.dp)){
                        Box(Modifier.align(Alignment.CenterHorizontally).size(42.dp,4.dp).background(AlphaDesign.Canary,RoundedCornerShape(8.dp)))
                        content()
                    }
                }
                NativeKycFooter(enabled=enabled,language=if(t.english)"en" else "fr",enrollment=step>=0,openDocument=openDocument)
            }
        }
    }
    }
}
@Composable internal fun ProofProgress(value:String){
    if(value.any{!it.isDigit()})return
    val count=maxOf(6,value.length.coerceAtMost(10))
    Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(6.dp)){
        repeat(count){i->
            Box(Modifier.weight(1f).height(6.dp).background(if(i<value.length) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceVariant,RoundedCornerShape(8.dp)))
        }
    }
}
