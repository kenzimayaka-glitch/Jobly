package com.jobly.android

import android.os.SystemClock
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
import androidx.compose.foundation.Canvas
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.res.imageResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import kotlin.math.roundToInt
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import kotlinx.coroutines.delay

internal fun authAccent(talent:Boolean) = if (talent) AlphaDesign.Canary else Color(0xFFB7D8FF)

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
    R.drawable.career_scene_search, R.drawable.career_scene_invitation, R.drawable.career_scene_interview,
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
private val arabicPhrases = listOf(
    "ابحثوا عن فرصة تناسب طموحاتكم.", "اكتشفوا من سيصنع مستقبل مؤسستكم.",
    "فرصتكم المقبلة في انتظاركم.", "ادعوا المرشحين الذين يصنعون الفرق.",
    "أظهروا أفضل ما لديكم.", "تعرّفوا إلى أصحاب المهارات التي تحتاجونها.",
    "مهاراتكم تفتح لكم أبوابًا جديدة.", "اختاروا من سيقود فريقكم إلى النجاح.",
    "حوّلوا طموحاتكم إلى واقع.", "ابنوا شراكات تدوم.",
    "احتفلوا بنجاحكم المستحق.", "رحّبوا بأعضاء فريقكم الجدد.",
    "واصلوا التعلّم والتطوّر.", "ساعدوا فريقكم على النمو."
)

@Composable internal fun GoogleBrandMark(modifier: Modifier = Modifier) {
    Image(painterResource(R.drawable.jobly_google_g), contentDescription = null, modifier = modifier.size(20.dp))
}

// The official PNG already has an alpha channel. A narrow keyline follows only its silhouette.
@Composable private fun AuthWordmark(modifier: Modifier) {
    val logo = ImageBitmap.imageResource(R.drawable.jobly_official_wordmark)
    Canvas(modifier.testTag("auth-logo").semantics { contentDescription = "Jobly" }) {
        val bounds = IntSize(size.width.roundToInt(),size.height.roundToInt())
        val delta = 0.7.dp.roundToPx().coerceAtLeast(1)
        val keyline = ColorFilter.tint(Color.White.copy(alpha = .68f))
        for (x in -1..1) for (y in -1..1) if (x != 0 || y != 0)
            drawImage(logo, dstOffset = IntOffset(x * delta, y * delta), dstSize = bounds, colorFilter = keyline)
        drawImage(logo, dstSize = bounds)
    }
}

@Composable private fun HeroTools(
    language: String, dark: Boolean, onLanguage: ((String) -> Unit)?,
    onToggleTheme: (() -> Unit)?, onAccessibility: (() -> Unit)?
) {
    fun label(fr: String, en: String, ar: String) = when (language) { "ar" -> ar; "en" -> en; else -> fr }
    val choices = listOf("fr" to "Français", "en" to "English", "ar" to "العربية")
    val active = choices.firstOrNull { it.first == language }?.second ?: "Français"
    var menu by remember { mutableStateOf(false) }
    Row(verticalAlignment = Alignment.CenterVertically) {
        if (onLanguage != null) Box {
            IconButton({ menu = true }, Modifier.size(48.dp).testTag("auth-language").semantics { stateDescription = active }) {
                Icon(painterResource(R.drawable.jobly_auth_language), label("Langue", "Language", "اللغة"), tint = Color.White)
            }
            DropdownMenu(expanded = menu, onDismissRequest = { menu = false }) {
                choices.forEach { (tag, name) ->
                    DropdownMenuItem(
                        text = { Text(name) },
                        modifier = Modifier.testTag("auth-language-"+tag).semantics { selected = language == tag },
                        trailingIcon = { if (language == tag) Icon(painterResource(R.drawable.alpha_ic_check), null) },
                        onClick = { menu = false; onLanguage(tag) }
                    )
                }
            }
        }
        if (onToggleTheme != null) IconButton(onToggleTheme, Modifier.size(48.dp).testTag("auth-theme")) {
            Icon(painterResource(if (dark) R.drawable.jobly_auth_sun else R.drawable.jobly_auth_moon),
                if (dark) label("Activer le mode clair", "Use light theme", "تفعيل المظهر الفاتح")
                else label("Activer le mode sombre", "Use dark theme", "تفعيل المظهر الداكن"), tint = Color.White)
        }
        if (onAccessibility != null) IconButton(onAccessibility, Modifier.size(48.dp).testTag("auth-accessibility")) {
            Icon(painterResource(R.drawable.jobly_auth_accessibility),
                label("Accessibilité Android et TalkBack", "Android accessibility and TalkBack", "إمكانية الوصول في أندرويد وTalkBack"),
                tint = Color.White)
        }
    }
}

// Keep the displayed photo and its successor only. Prepare the next texture between transitions.
internal class SceneCache(private val resources: android.content.res.Resources) {
    private val photos = android.util.LruCache<Int,android.graphics.Bitmap>(2)
    fun get(scene: Int): android.graphics.Bitmap {
        photos.get(scene)?.let { return it }
        val image = requireNotNull(android.graphics.BitmapFactory.decodeResource(resources, approvedScenes[scene]))
        image.prepareToDraw()
        photos.put(scene, image)
        return image
    }
}

@Composable private fun CareerPhoto(scene: Int, inset: Int, cache: SceneCache) {
    val bitmap = remember(scene, cache) { cache.get(scene) }
    // Keep the eyes below the controls on the 4:3 originals. Clamp the top edge under the gradient.
    val anchor = when (scene) { 0, 1, 3 -> .34f; 4 -> .42f; else -> .5f }
    Box(Modifier.fillMaxSize().drawWithCache {
        val headroom = (inset + 17.dp.toPx()).coerceAtMost(size.height * .23f)
        val scale = maxOf(size.width / bitmap.width, (size.height - headroom) / bitmap.height)
        val matrix = android.graphics.Matrix().apply {
            setScale(scale, scale)
            postTranslate((size.width - bitmap.width * scale) * anchor, headroom)
        }
        val paint = android.graphics.Paint(android.graphics.Paint.FILTER_BITMAP_FLAG).apply {
            shader = android.graphics.BitmapShader(bitmap, android.graphics.Shader.TileMode.CLAMP,
                android.graphics.Shader.TileMode.CLAMP).apply { setLocalMatrix(matrix) }
        }
        onDrawBehind {
            drawIntoCanvas { it.nativeCanvas.drawRect(0f, 0f, size.width, size.height, paint) }
        }
    })
}

@Composable internal fun NativeAuthHero(
    motion: Boolean, modifier: Modifier = Modifier, compact: Boolean = false,
    language: String = "fr", extend: Boolean = true,
    onLanguage: ((String) -> Unit)? = null, onToggleTheme: (() -> Unit)? = null,
    onAccessibility: (() -> Unit)? = null, turn: FormTurn? = null
) {
    val owner = LocalLifecycleOwner.current
    var resumed by remember(owner) { mutableStateOf(owner.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) }
    DisposableEffect(owner) {
        val observer = LifecycleEventObserver { _, _ -> resumed = owner.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED) }
        owner.lifecycle.addObserver(observer)
        onDispose { owner.lifecycle.removeObserver(observer) }
    }
    val flow = turn?.flow
    val held = turn?.running == true
    var elapsed by remember(flow) { mutableLongStateOf(flow?.elapsed ?: 0L) }
    LaunchedEffect(resumed, motion, held) {
        if (!resumed || !motion || held) return@LaunchedEffect
        while (true) {
            elapsed = (flow?.now?.invoke() ?: SystemClock.elapsedRealtime()) - authEpoch - (flow?.offset ?: 0L)
            val phase = elapsed % 2500L
            delay(when {
                flow != null && (elapsed/5000L != flow.elapsed/5000L || (flow.oldScene >= 0 && elapsed-flow.sceneStart < 800)) -> 16L
                phase < 300 -> 300L - phase + 16L
                phase in 650L..2149L -> 2150L - phase
                else -> 24L
            })
        }
    }
    val frame = NativeAuthTimeline.frame(elapsed, motion)
    val resources = androidx.compose.ui.platform.LocalContext.current.resources
    val cache = remember(resources,flow) { flow?.cache ?: SceneCache(resources) }
    val prior = if(flow!=null) NativeAuthTimeline.frame(flow.elapsed,motion).scene else frame.scene
    val changed = flow != null && prior != frame.scene
    val outgoing = if(changed) prior else flow?.oldScene ?: -1
    val since = if(changed) 0L else elapsed - (flow?.sceneStart ?: -1L)
    val fading = outgoing >= 0 && since in 0L..799L
    SideEffect {
        if(flow != null) {
            flow.cache = cache
            flow.elapsed = elapsed
            if(changed) flow.sceneStart = elapsed
            flow.oldScene = if(fading) outgoing else -1
        }
    }
    LaunchedEffect(frame.scene, cache, resumed, motion) {
        if (resumed && motion) {
            delay(900L)
            kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.Default) {
                cache.get((frame.scene + 1) % approvedScenes.size)
            }
        }
    }
    val density = androidx.compose.ui.platform.LocalDensity.current
    val top = if (extend) WindowInsets.safeDrawing.getTop(density) else 0
    val dark = MaterialTheme.colorScheme.surface.luminance() < .5f
    JoblyBarContrast(extend, dark)
    val heroHeight = if (compact) 92.dp else 224.dp
    BoxWithConstraints(modifier.fillMaxWidth().height(heroHeight).background(AlphaDesign.DarkSurface)) {
        val showCopy = maxHeight >= 170.dp && maxWidth >= 260.dp && density.fontScale <= 1.3f
        val shade = Color(0xff041634)
        Box(Modifier.layout { measurable, constraints ->
            val full = constraints.maxHeight + top
            val image = measurable.measure(constraints.copy(minHeight = full, maxHeight = full))
            layout(image.width, constraints.maxHeight) { image.placeRelative(0, -top) }
        }.fillMaxSize().testTag("identity-photo")) {
            if(flow == null) {
                Crossfade(targetState = frame.scene, animationSpec = tween(if (motion) 800 else 0),
                    label = "careerScene", modifier = Modifier.fillMaxSize()) { scene -> CareerPhoto(scene, top, cache) }
            } else {
                // Same 800 ms tween on a pausable clock, including a switch halfway through a dissolve.
                val mix = if(fading) androidx.compose.animation.core.FastOutSlowInEasing.transform(since/800f) else 1f
                if(fading) Box(Modifier.fillMaxSize().graphicsLayer { alpha=1f-mix }) { CareerPhoto(outgoing,top,cache) }
                Box(Modifier.fillMaxSize().graphicsLayer { alpha=mix }) { CareerPhoto(frame.scene,top,cache) }
            }
            Box(Modifier.fillMaxSize().background(Brush.verticalGradient(
                0f to shade.copy(alpha = .94f), .42f to shade.copy(alpha = .73f), 1f to shade.copy(alpha = 0f),
                endY = top + with(density) { 92.dp.toPx() }
            )))
            if (showCopy) Box(Modifier.align(Alignment.BottomCenter).fillMaxWidth().height(145.dp).background(
                Brush.verticalGradient(0f to shade.copy(alpha = 0f), .5f to shade.copy(alpha = .81f), 1f to shade)
            ))
        }
        if (maxHeight >= 48.dp) Row(Modifier.align(Alignment.TopCenter).fillMaxWidth()
            .padding(start = 14.dp, end = 6.dp, top = if (maxHeight >= 76.dp) 5.dp else 0.dp),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
            Box(Modifier.weight(1f)) {
                AuthWordmark(Modifier.widthIn(max = 132.dp).fillMaxWidth().aspectRatio(400f/120f))
            }
            HeroTools(language, dark, onLanguage, onToggleTheme, onAccessibility)
        }
        if (showCopy) frame.phrase?.let { index ->
            val talent = index % 2 == 0
            val copy = when (language) { "ar" -> arabicPhrases; "en" -> englishPhrases; else -> phrases }
            val lead = when (language) {
                "ar" -> if (talent) "أيها المرشحون، " else "أصحاب العمل، "
                "en" -> if (talent) "Candidates, " else "Recruiters, "
                else -> if (talent) "Chers talents, " else "Chers recruteurs, "
            }
            Text(buildAnnotatedString {
                withStyle(SpanStyle(color = authAccent(talent),
                    fontWeight = androidx.compose.ui.text.font.FontWeight.Bold)) { append(lead) }
                append(copy[index])
            }, modifier = Modifier.align(Alignment.BottomStart).clearAndSetSemantics { }
                .padding(start = 20.dp, end = 20.dp, bottom = 28.dp).graphicsLayer { alpha = frame.alpha },
                color = Color.White, style = MaterialTheme.typography.bodyMedium, maxLines = 3,
                overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
        }
    }
}

internal val authEpoch = SystemClock.elapsedRealtime()
internal fun authMotion() = android.os.Build.VERSION.SDK_INT >= 26 && android.animation.ValueAnimator.areAnimatorsEnabled()

@Composable internal fun IdentityPanel(t:DeskLanguage,step:Int,enabled:Boolean,openDocument:(String)->Unit,content:@Composable ColumnScope.()->Unit) {
    val scroll=rememberScrollState()
    val motion=authMotion()
    val turn=formTurn(when(step){-1->10;1->11;2->12;else->null},motion)
    val focus=androidx.compose.ui.platform.LocalFocusManager.current
    LaunchedEffect(step) {
        focus.clearFocus(force=true)
        scroll.scrollTo(0)
    }
    MaterialTheme(colorScheme=MaterialTheme.colorScheme){
    BoxWithConstraints(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.surface)
        .safeDrawingPadding().imePadding(),contentAlignment=Alignment.TopCenter) {
        val compact = maxHeight < 680.dp || androidx.compose.ui.platform.LocalDensity.current.fontScale >= 1.5f
        // Preserve the entire entry area in landscape, split screen and with the keyboard.
        val short = maxHeight < 440.dp
        val footerScroll = if (short) Modifier.verticalScroll(scroll) else Modifier
        androidx.compose.runtime.CompositionLocalProvider(androidx.compose.material3.LocalContentColor provides MaterialTheme.colorScheme.onSurface) {
            Column(Modifier.widthIn(max=560.dp).fillMaxSize().then(footerScroll)){
                Column(if (short) Modifier.fillMaxWidth() else Modifier.fillMaxWidth().weight(1f),
                    verticalArrangement=Arrangement.spacedBy((-16).dp)){
                    NativeAuthHero(motion,compact=compact,turn=turn,extend=!short,language=if(t.arabic)"ar" else if(t.english)"en" else "fr")
                    val formScroll = if (short) Modifier else Modifier.weight(1f).verticalScroll(scroll)
                    Column(Modifier.fillMaxWidth()
                        .clip(RoundedCornerShape(topStart=28.dp,topEnd=28.dp)).background(MaterialTheme.colorScheme.surface)
                        .liquidPanel(turn).then(formScroll).padding(horizontal=22.dp,vertical=14.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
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
