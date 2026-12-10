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
@Composable private fun EcosystemCard(item:NativeEcosystemItem,onSelect:()->Unit,modifier:Modifier=Modifier){
    val assets=LocalContext.current.assets
    val image by produceState<ImageBitmap?>(null,item.asset,assets){
        value=withContext(Dispatchers.IO){runCatching{
            assets.open("ecosystem/"+item.asset).use{stream ->
                BitmapFactory.decodeStream(stream,null,BitmapFactory.Options().apply { inSampleSize=2 })?.asImageBitmap()
            }
        }.getOrNull()}
    }
    Card(onClick=onSelect,modifier=modifier.heightIn(min=144.dp),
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
@Composable internal fun NativeEcosystemScreen(switcher:Boolean,onAction:(String)->Unit){
    var selected by remember(switcher){mutableStateOf(false)}
    val select:(String)->Unit={if(!selected){selected=true;onAction(it)}}
    Surface(Modifier.fillMaxSize(),color=MaterialTheme.colorScheme.background){
        BoxWithConstraints(Modifier.fillMaxSize().safeDrawingPadding()){
            val wide=maxWidth>=720.dp
            Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp),
                verticalArrangement=Arrangement.spacedBy(16.dp)){
                Image(painterResource(R.drawable.jobly_official_wordmark),"JOBLY",Modifier.width(120.dp).height(40.dp))
                Text(if(switcher)"Changer d’espace" else "Bienvenue sur JOBLY",style=MaterialTheme.typography.labelLarge)
                Text(if(switcher)"Choisissez votre nouvel espace" else "Choisissez votre espace",
                    Modifier.semantics { heading() },style=MaterialTheme.typography.headlineLarge)
                Text(if(switcher)"Passez d’un écosystème à l’autre." else "Un écosystème, des opportunités, une seule plateforme.")
                if(wide) Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(12.dp)){
                    NativeEcosystemContract.items.forEach{item->EcosystemCard(item,{select(item.id)},Modifier.weight(1f))}
                } else NativeEcosystemContract.items.forEach{item->EcosystemCard(item,{select(item.id)},Modifier.fillMaxWidth())}
                OutlinedButton(onClick={select("institution")},enabled=!selected,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){
                    Text("Institution partenaire")
                }
                if(!switcher)Text("Votre choix sera mémorisé pour vos prochaines connexions.",style=MaterialTheme.typography.bodySmall)
                TextButton(onClick={select("web")},enabled=!selected,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){
                    Text("Autres options JOBLY")
                }
            }
        }
    }
}
