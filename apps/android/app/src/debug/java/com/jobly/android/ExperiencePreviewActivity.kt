package com.jobly.android

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.navigation3.runtime.NavEntry
import androidx.navigation3.ui.NavDisplay
import kotlinx.coroutines.launch

// Debug-only isolated native visual laboratory. It does not authenticate, access
// business APIs, or replace the protected single WebView / external form bridge.
class ExperiencePreviewActivity : ComponentActivity() {
 override fun onCreate(savedInstanceState: Bundle?) {
  super.onCreate(savedInstanceState)
  enableEdgeToEdge()
  setContent { JoblyExperience({ startActivity(Intent(this, MainActivity::class.java)) }, { startActivity(Intent(this, JiaFilamentProbeActivity::class.java)) }) }
 }
}
private val screens=listOf("Accueil","Offres","Candidatures","J’IA")
@OptIn(ExperimentalMaterial3Api::class)
@Composable private fun JoblyExperience(openReal:()->Unit, openFilament:()->Unit){
 AlphaDesignTheme("system"){
  val stack=remember { mutableStateListOf("Accueil") }
  val drawer=rememberDrawerState(DrawerValue.Closed)
  val scope=rememberCoroutineScope()
  var menu by remember { mutableStateOf(false) }
  val go:(String)->Unit={ target->if(stack.last()!=target)stack.add(target) }
  BoxWithConstraints(Modifier.fillMaxSize()){
   val wide=maxWidth>=600.dp
   ModalNavigationDrawer(drawerState=drawer,drawerContent={ModalDrawerSheet(drawerState=drawer){
    Text("JOBLY",style=MaterialTheme.typography.headlineMedium,modifier=Modifier.padding(24.dp))
    (screens+listOf("Paramètres","À propos")).forEach{item->NavigationDrawerItem(label={Text(item)},selected=stack.last()==item,onClick={go(item);scope.launch{drawer.close()}},modifier=Modifier.padding(horizontal=12.dp))}
   }}){
    Scaffold(topBar={TopAppBar(title={Text("JOBLY",style=MaterialTheme.typography.titleLarge)},navigationIcon={IconButton(onClick={scope.launch{drawer.open()}}){Text("☰")}},actions={Box{IconButton(onClick={menu=true}){Text("⋮")};DropdownMenu(expanded=menu,onDismissRequest={menu=false}){listOf("Paramètres","À propos").forEach{item->DropdownMenuItem(text={Text(item)},onClick={menu=false;go(item)})}}}})},
     bottomBar={if(!wide) NavigationBar{screens.forEachIndexed{index,item->NavigationBarItem(selected=stack.last()==item,onClick={go(item)},icon={Text(listOf("⌂","▣","✓","✦")[index])},label={Text(item)})}}}){
     padding->Row(Modifier.fillMaxSize().padding(padding)){
      if(wide)NavigationRail{screens.forEachIndexed{index,item->NavigationRailItem(selected=stack.last()==item,onClick={go(item)},icon={Text(listOf("⌂","▣","✓","✦")[index])},label={Text(item)})}}
      NavDisplay(backStack=stack,modifier=Modifier.weight(1f),onBack={if(stack.size>1)stack.removeAt(stack.lastIndex)},transitionSpec={fadeIn() togetherWith fadeOut()},popTransitionSpec={fadeIn() togetherWith fadeOut()},predictivePopTransitionSpec={fadeIn() togetherWith fadeOut()},entryProvider={key->NavEntry(key){Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(24.dp),verticalArrangement=Arrangement.spacedBy(18.dp)){
       Text("APERÇU ALPHA · DONNÉES NON CONNECTÉES",style=MaterialTheme.typography.labelMedium)
       Text(key,style=MaterialTheme.typography.headlineLarge)
       if(key=="Accueil"){Card(colors=CardDefaults.cardColors(containerColor=Color(0xFF0A1931))){Column(Modifier.padding(24.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){Text("Votre prochain chapitre",color=Color.White,style=MaterialTheme.typography.headlineMedium);Text("Un espace conçu autour de votre carrière.",color=Color.White);Button(onClick=openReal){Text("Ouvrir JOBLY")}}}
        val context = androidx.compose.ui.platform.LocalContext.current
        val motion = runCatching { android.provider.Settings.Global.getFloat(context.contentResolver, android.provider.Settings.Global.ANIMATOR_DURATION_SCALE, 1f) > 0f }.getOrDefault(false)
        NativeAuthHero(motion = motion)
        Text("Aperçu du haut de page KYC — formulaire réel non migré ; photo d’invitation manquante.",style=MaterialTheme.typography.bodySmall)
        screens.drop(1).forEach{item->ElevatedCard(onClick={go(item)},modifier=Modifier.fillMaxWidth()){Text(item,style=MaterialTheme.typography.titleMedium,modifier=Modifier.padding(20.dp))}}}
       else{if(key=="J’IA") Button(onClick=openFilament){Text("Laboratoire Filament Alpha")};Text("Aperçu de navigation. Les données métier restent dans l’application JOBLY existante.");Button(onClick=openReal){Text("Ouvrir l’espace JOBLY")}}
      }}})
     }
    }
   }
  }
 }
}
