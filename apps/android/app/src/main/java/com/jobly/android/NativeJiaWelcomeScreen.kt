package com.jobly.android

import android.graphics.BitmapFactory
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import java.util.Calendar

internal data class WelcomeText(val kicker:String,val title:String,val subtitle:String,val features:List<Pair<String,String>>,val control:String,val continueLabel:String,val back:String)
internal object NativeJiaWelcomeCopy {
    private val values = mapOf(
        "fr" to WelcomeText("Votre intelligence de carrière","Bienvenue. Je suis J’IA.","Votre assistante JOBLY pour avancer avec méthode, du talent au recrutement.",listOf("Opportunités" to "Explorez les offres et les pistes adaptées à vos objectifs.","CV et candidatures" to "Préparez vos documents et vos démarches.","Évolution professionnelle" to "Identifiez vos compétences et vos prochaines étapes.","Recrutement" to "Aidez vos équipes à organiser et suivre leurs recrutements."),"J’IA vous accompagne. Vous gardez la maîtrise de vos choix et de vos actions.","Choisir mon espace JOBLY","Retour"),
        "en" to WelcomeText("Your career intelligence","Welcome. I’m J’IA.","Your JOBLY assistant for a structured journey, from talent to recruitment.",listOf("Opportunities" to "Explore jobs and pathways aligned with your goals.","CVs and applications" to "Prepare your documents and next steps.","Career growth" to "Identify your skills and plan what comes next.","Recruitment" to "Help your teams organize and track recruitment."),"J’IA supports you. You stay in control of your choices and actions.","Choose my JOBLY space","Back"),
        "ar" to WelcomeText("ذكاء مسيرتك المهنية","مرحبًا. أنا J’IA.","مساعدتك في JOBLY للتقدم بخطوات مدروسة، من البحث عن عمل إلى التوظيف.",listOf("الفرص" to "استكشف الوظائف والمسارات المناسبة لأهدافك.","السيرة الذاتية والطلبات" to "جهّز مستنداتك وخطواتك القادمة.","التطور المهني" to "حدد مهاراتك وخطط لخطواتك القادمة.","التوظيف" to "ساعد فريقك على تنظيم عمليات التوظيف ومتابعتها."),"تدعمك J’IA، وتظل أنت صاحب القرار والتحكم في أفعالك.","اختر مساحتي في JOBLY","رجوع"),
        "pt" to WelcomeText("A sua inteligência de carreira","Bem-vindo. Sou a J’IA.","A sua assistente JOBLY para avançar com método, do talento ao recrutamento.",listOf("Oportunidades" to "Explore vagas e caminhos alinhados com os seus objetivos.","Currículos e candidaturas" to "Prepare os seus documentos e próximos passos.","Evolução profissional" to "Identifique as suas competências e planeie os próximos passos.","Recrutamento" to "Ajude as suas equipas a organizar e acompanhar o recrutamento."),"A J’IA acompanha-o. Mantém o controlo das suas escolhas e ações.","Escolher o meu espaço JOBLY","Voltar"),
        "es" to WelcomeText("Tu inteligencia profesional","Bienvenido. Soy J’IA.","Tu asistente JOBLY para avanzar con método, del talento a la contratación.",listOf("Oportunidades" to "Explora ofertas y opciones acordes con tus objetivos.","Currículum y candidaturas" to "Prepara tus documentos y próximos pasos.","Desarrollo profesional" to "Identifica tus competencias y planifica tus próximos pasos.","Selección de personal" to "Ayuda a tu equipo a organizar y seguir sus procesos de selección."),"J’IA te acompaña. Tú mantienes el control de tus decisiones y acciones.","Elegir mi espacio JOBLY","Volver"),
        "sw" to WelcomeText("Akili kwa taaluma yako","Karibu. Mimi ni J’IA.","Msaidizi wako wa JOBLY kwa hatua za taaluma na uajiri.",listOf("Fursa" to "Chunguza nafasi za kazi zinazolingana na malengo yako.","Wasifu na maombi" to "Andaa nyaraka zako na hatua zinazofuata.","Ukuaji wa taaluma" to "Tambua ujuzi wako na panga hatua zinazofuata.","Uajiri" to "Saidia timu yako kupanga na kufuatilia uajiri."),"J’IA inakusaidia. Wewe ndiye unayedhibiti maamuzi na matendo yako.","Chagua nafasi yangu ya JOBLY","Rudi")
    )
    val languages = values.keys
    fun copy(language:String) = values[language] ?: values.getValue("fr")
    fun outfitAt(ms:Long):String = NativeJiaAppearanceRotation.at(ms)
}
private data class PortraitRect(val x:Float,val y:Float,val w:Float,val h:Float)
private val portraitRects = mapOf(
    "torso" to PortraitRect(25.213f,43.75f,49.787f,56.25f),
    "scarf" to PortraitRect(29.403f,43.75f,40.696f,56.25f),
    "arm_L" to PortraitRect(7.528f,49.932f,28.48f,50.068f),
    "arm_R" to PortraitRect(64.915f,43.75f,27.202f,56.25f),
    "hand_L" to PortraitRect(7.528f,81.114f,23.509f,18.886f),
    "hand_R" to PortraitRect(69.176f,81.114f,22.94f,18.886f),
    "head" to PortraitRect(27.983f,9.783f,44.247f,39.606f),
    "hair" to PortraitRect(18.821f,0.0f,61.222f,47.351f),
    "glasses" to PortraitRect(34.375f,19.973f,31.108f,13.451f),
    "eyebrows" to PortraitRect(37.571f,18.954f,25.071f,4.28f),
    "eye_L" to PortraitRect(37.571f,23.03f,10.866f,4.959f),
    "eye_R" to PortraitRect(51.776f,23.03f,10.866f,4.959f),
    "mouth" to PortraitRect(43.608f,31.861f,15.128f,6.997f)
)
internal fun welcomeLayers(outfit:String):List<String> = buildList {
    add("torso")
    if(outfit=="blue")add("scarf")
    if(outfit!="yellow")addAll(listOf("arm_L","hand_L","arm_R","hand_R"))
    addAll(listOf("head","hair","glasses","eyebrows","eye_L","eye_R","mouth"))
}
@Composable private fun WelcomePortrait(outfit:String,modifier:Modifier=Modifier) {
    val assets=LocalContext.current.assets
    val layers=remember(outfit){welcomeLayers(outfit)}
    val bitmaps by produceState<Map<String,ImageBitmap>>(emptyMap(),outfit,assets) {
        value=withContext(Dispatchers.IO){
            layers.mapNotNull { layer ->
                runCatching { assets.open("jia/outfits/$outfit/$layer.webp").use { stream ->
                    BitmapFactory.decodeStream(stream,null,BitmapFactory.Options().apply { inSampleSize=2 })?.asImageBitmap()
                } }.getOrNull()?.let { layer to it }
            }.toMap()
        }
    }
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
        BoxWithConstraints(modifier.aspectRatio(1408f/1472f)) {
            val width=maxWidth; val height=maxHeight
            layers.forEach { layer ->
                val bitmap=bitmaps[layer]
                val r=portraitRects.getValue(layer)
                if(bitmap!=null) Image(bitmap,null,Modifier.offset(width*(r.x/100f),height*(r.y/100f)).size(width*(r.w/100f),height*(r.h/100f)),contentScale=ContentScale.Fit)
            }
        }
    }
}
@Composable internal fun NativeJiaWelcomeScreen(language:String,motion:Boolean,onContinue:()->Unit,onBack:()->Unit) {
    val copy=NativeJiaWelcomeCopy.copy(language)
    val outfit by produceState(NativeJiaWelcomeCopy.outfitAt(System.currentTimeMillis())) {
        while(true) {
            val now=System.currentTimeMillis()
            value=NativeJiaWelcomeCopy.outfitAt(now)
            delay(minOf(60_000L,NativeJiaAppearanceRotation.untilNext(now)))
        }
    }
    val entrance=remember { Animatable(if(motion) 0f else 1f) }
    LaunchedEffect(motion) { if(motion) entrance.animateTo(1f,tween(340)) else entrance.snapTo(1f) }
    CompositionLocalProvider(LocalLayoutDirection provides if(language=="ar")LayoutDirection.Rtl else LayoutDirection.Ltr) {
        Surface(Modifier.fillMaxSize(),color=AlphaDesign.DarkSurface,contentColor=Color.White) {
            Column(Modifier.fillMaxSize().safeDrawingPadding().padding(horizontal=20.dp,vertical=12.dp)) {
                Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.SpaceBetween) {
                    Image(painterResource(R.drawable.jobly_official_wordmark),"JOBLY",Modifier.width(110.dp).height(36.dp))
                    TextButton(onClick=onBack,modifier=Modifier.heightIn(min=48.dp),colors=ButtonDefaults.textButtonColors(contentColor=Color.White)) { Text(copy.back) }
                }
                Column(Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()).graphicsLayer { alpha=entrance.value },verticalArrangement=Arrangement.spacedBy(12.dp)) {
                    Surface(Modifier.align(Alignment.CenterHorizontally).widthIn(max=280.dp).fillMaxWidth(),shape=RoundedCornerShape(28.dp),color=AlphaDesign.Sapphire) {
                        key(outfit) { WelcomePortrait(outfit,Modifier.fillMaxWidth().padding(12.dp)) }
                    }
                    Text(copy.kicker,color=AlphaDesign.Cyan,style=MaterialTheme.typography.labelLarge)
                    Text(copy.title,Modifier.semantics { heading() },style=MaterialTheme.typography.headlineLarge)
                    Text(copy.subtitle,style=MaterialTheme.typography.bodyLarge)
                    copy.features.forEach { (title,description) ->
                        Surface(shape=RoundedCornerShape(16.dp),color=AlphaDesign.Sapphire,contentColor=Color.White,modifier=Modifier.fillMaxWidth()) {
                            Column(Modifier.padding(12.dp),verticalArrangement=Arrangement.spacedBy(4.dp)) {
                                Text(title,style=MaterialTheme.typography.titleMedium)
                                Text(description,style=MaterialTheme.typography.bodyMedium)
                            }
                        }
                    }
                    Text(copy.control,color=AlphaDesign.Glacier,style=MaterialTheme.typography.bodyMedium)
                }
                Button(onClick=onContinue,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp),colors=ButtonDefaults.buttonColors(containerColor=AlphaDesign.Canary,contentColor=AlphaDesign.Ink)) { Text(copy.continueLabel) }
                Text("© "+Calendar.getInstance().get(Calendar.YEAR)+" NAXA",Modifier.align(Alignment.CenterHorizontally),style=MaterialTheme.typography.labelSmall)
            }
        }
    }
}
