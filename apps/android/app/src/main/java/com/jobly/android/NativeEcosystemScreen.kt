package com.jobly.android

import android.graphics.BitmapFactory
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
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

internal data class NativeEcosystemItem(val id:String,val title:String,val tagline:String,val asset:String,val tone:Color,val ink:Color)
internal object NativeEcosystemContract {
    val items=listOf(
        NativeEcosystemItem("talent","Talent","Construisez votre avenir professionnel.","talent-20.jpg",AlphaDesign.Canary,AlphaDesign.Ink),
        NativeEcosystemItem("recruiter","Recruiter","Trouvez les talents qui feront la différence.","recruiter-40.jpg",AlphaDesign.Sapphire,Color.White),
        NativeEcosystemItem("partner","Partner","Développez votre activité avec Jobly.","partner-22.jpg",Color(0xFF087F4E),Color.White)
    )
    fun accepts(url:String,origin:String):Boolean = url==origin+"/ecosystem" || url==origin+"/ecosystem?mode=switcher"
    fun validAction(action:String):Boolean = action in setOf("talent","recruiter","partner","institution","web")
}
@Composable private fun EcosystemCard(item:NativeEcosystemItem,onSelect:()->Unit,modifier:Modifier=Modifier,enabled:Boolean=true){
    val assets=LocalContext.current.assets
    val image by produceState<ImageBitmap?>(null,item.asset,assets){
        value=withContext(Dispatchers.IO){runCatching{
            assets.open("ecosystem/"+item.asset).use{stream ->
                BitmapFactory.decodeStream(stream,null,BitmapFactory.Options().apply { inSampleSize=2 })?.asImageBitmap()
            }
        }.getOrNull()}
    }
    Card(onClick=onSelect,enabled=enabled,modifier=modifier.heightIn(min=144.dp),
        colors=CardDefaults.cardColors(containerColor=item.tone,contentColor=item.ink),
        shape=RoundedCornerShape(24.dp)){
        Row(Modifier.fillMaxWidth().padding(16.dp),verticalAlignment=Alignment.CenterVertically,
            horizontalArrangement=Arrangement.spacedBy(12.dp)){
            Column(Modifier.weight(1f),verticalArrangement=Arrangement.spacedBy(8.dp)){
                Text(item.title,style=MaterialTheme.typography.headlineMedium)
                Text(item.tagline,style=MaterialTheme.typography.bodyMedium)
            }
            image?.let { Image(it,null,Modifier.widthIn(max=112.dp).fillMaxWidth(.36f).height(120.dp),contentScale=ContentScale.Crop) }
        }
    }
}
internal object NativeEcosystemCopy {
    private val languages=listOf("fr","en","ar","pt","es","sw")
    private val rows=mapOf(
        "welcome" to listOf("Bienvenue sur JOBLY","Welcome to JOBLY","مرحبًا بك في JOBLY","Bem-vindo ao JOBLY","Bienvenido a JOBLY","Karibu JOBLY"),
        "switch" to listOf("Changer d’espace","Switch workspace","تغيير المساحة","Mudar de espaço","Cambiar de espacio","Badili nafasi"),
        "choose" to listOf("Choisissez votre espace","Choose your workspace","اختر مساحتك","Escolha seu espaço","Elige tu espacio","Chagua nafasi yako"),
        "new" to listOf("Choisissez votre nouvel espace","Choose your new workspace","اختر مساحتك الجديدة","Escolha seu novo espaço","Elige tu nuevo espacio","Chagua nafasi yako mpya"),
        "switchBody" to listOf("Passez d’un écosystème à l’autre.","Switch between ecosystems.","انتقل بين الأنظمة.","Alterne entre ecossistemas.","Cambia entre ecosistemas.","Badili kati ya mifumo."),
        "body" to listOf("Un écosystème, des opportunités, une seule plateforme.","One ecosystem, opportunities, one platform.","نظام واحد وفرص متعددة ومنصة واحدة.","Um ecossistema, oportunidades, uma plataforma.","Un ecosistema, oportunidades, una plataforma.","Mfumo mmoja, fursa, jukwaa moja."),
        "institution" to listOf("Institution partenaire","Partner institution","مؤسسة شريكة","Instituição parceira","Institución asociada","Taasisi mshirika"),
        "remember" to listOf("Votre choix sera mémorisé pour vos prochaines connexions.","Your choice will be remembered for future sign-ins.","سيتم حفظ اختيارك للدخول مستقبلاً.","Sua escolha será lembrada nos próximos acessos.","Tu elección se recordará en futuros accesos.","Chaguo lako litakumbukwa utakapoingia tena."),
        "more" to listOf("Autres options JOBLY","Other JOBLY options","خيارات JOBLY الأخرى","Outras opções JOBLY","Otras opciones JOBLY","Chaguo nyingine za JOBLY"),
        "talent" to listOf("Construisez votre avenir professionnel.","Build your professional future.","ابنِ مستقبلك المهني.","Construa seu futuro profissional.","Construye tu futuro profesional.","Jenga mustakabali wako wa kazi."),
        "recruiter" to listOf("Trouvez les talents qui feront la différence.","Find talent that makes a difference.","اعثر على المواهب المميزة.","Encontre talentos que fazem a diferença.","Encuentra talentos que marcan la diferencia.","Pata vipaji vinavyoleta tofauti."),
        "partner" to listOf("Développez votre activité avec Jobly.","Grow your business with Jobly.","طوّر نشاطك مع Jobly.","Expanda seu negócio com Jobly.","Desarrolla tu negocio con Jobly.","Kuza biashara yako na Jobly.")
    )
    fun text(key:String,lang:String)=rows.getValue(key)[languages.indexOf(lang).coerceAtLeast(0)]
}
@Composable internal fun NativeEcosystemScreen(switcher:Boolean,onAction:(String)->Unit,lang:String="fr"){
    fun label(key:String)=NativeEcosystemCopy.text(key,lang)
    val items=NativeEcosystemContract.items.map{it.copy(tagline=label(it.id))}
    var selected by remember(switcher){mutableStateOf(false)}
    val select:(String)->Unit={if(!selected){selected=true;onAction(it)}}
    CompositionLocalProvider(LocalLayoutDirection provides if(lang=="ar")LayoutDirection.Rtl else LayoutDirection.Ltr){
    Surface(Modifier.fillMaxSize(),color=MaterialTheme.colorScheme.background){
        BoxWithConstraints(Modifier.fillMaxSize().safeDrawingPadding()){
            val wide=maxWidth>=720.dp
            Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp),
                verticalArrangement=Arrangement.spacedBy(16.dp)){
                Image(painterResource(R.drawable.jobly_official_wordmark),"JOBLY",Modifier.width(120.dp).height(40.dp))
                Text(label(if(switcher)"switch" else "welcome"),style=MaterialTheme.typography.labelLarge)
                Text(label(if(switcher)"new" else "choose"),
                    Modifier.semantics { heading() },style=MaterialTheme.typography.headlineLarge)
                Text(label(if(switcher)"switchBody" else "body"))
                if(wide) Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(12.dp)){
                    items.forEach{item->EcosystemCard(item,{select(item.id)},Modifier.weight(1f),enabled=!selected)}
                } else items.forEach{item->EcosystemCard(item,{select(item.id)},Modifier.fillMaxWidth(),enabled=!selected)}
                OutlinedButton(onClick={select("institution")},enabled=!selected,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){
                    Text(label("institution"))
                }
                if(!switcher)Text(label("remember"),style=MaterialTheme.typography.bodySmall)
                TextButton(onClick={select("web")},enabled=!selected,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){
                    Text(label("more"))
                }
            }
        }
    }
}
}
