package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.SecureFlagPolicy

@Composable internal fun NativeCareerStatusScreen(title:String,state:String,lang:String,onAction:(String)->Unit){
    val en=lang=="en";fun l(fr:String,e:String)=if(en)e else fr
    Dialog(onDismissRequest={onAction("web")},properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn,usePlatformDefaultWidth=false,dismissOnClickOutside=false)){
        Surface(Modifier.fillMaxSize(),color=MaterialTheme.colorScheme.background){
            Column(Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(horizontal=alphaContentGutter(),vertical=16.dp).testTag("native-career-status"),verticalArrangement=Arrangement.spacedBy(16.dp)){
                AlphaImmersiveHeading(title)
                Text(when(state){"loading"->l("Chargement de votre analyse…","Loading your assessment…");"expired"->l("Votre analyse doit être actualisée.","Your assessment must be refreshed.");else->l("Votre analyse est momentanément indisponible.","Your assessment is temporarily unavailable.")},Modifier.semantics{liveRegion=LiveRegionMode.Polite},style=MaterialTheme.typography.titleMedium)
                if(state=="loading"){repeat(3){AlphaSkeletonCard()}}
                else {
                    Text(l("Vos informations précédentes ne sont plus affichées. Actualisez pour récupérer les données actuelles.","Previous information is no longer displayed. Refresh to retrieve current data."))
                    AlphaImmersiveButton(onClick={onAction("refresh")},modifier=Modifier.fillMaxWidth().testTag("native-career-retry")){Text(l("Actualiser","Refresh"))}
                }
                TextButton(onClick={onAction("web")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(l("Retour","Back"))}
            }
        }
    }
}
