package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.dp

internal const val DESK_NETWORK_UNREACHABLE = -1
internal const val DESK_READ_TIMEOUT = -2
internal const val DESK_UNKNOWN_FAILURE = -3

@Composable internal fun DeskReadStatus(
    page:Desk, t:DeskLanguage, status:Int?, offerOffline:Boolean,
    offline:()->Unit, retry:()->Unit
) {
    val network=status==DESK_NETWORK_UNREACHABLE
    val title=when(status) {
        null -> t("Chargement…","Loading…")
        DESK_NETWORK_UNREACHABLE -> t("Connexion inaccessible","Can’t connect")
        DESK_READ_TIMEOUT -> t("Délai dépassé","Request timed out")
        403 -> t("Accès restreint","Restricted access")
        503 -> t("Service indisponible","Service unavailable")
        else -> t("Chargement interrompu","Couldn’t load this page")
    }
    val tag=when { status==null -> "loading"; network -> "offline"; else -> "error" }
    Column(Modifier.fillMaxWidth().safeDrawingPadding().imePadding().verticalScroll(rememberScrollState())
        .padding(horizontal=20.dp,vertical=24.dp).testTag(tag+page.route),
        verticalArrangement=Arrangement.spacedBy(10.dp)){
        Column(Modifier.semantics(mergeDescendants=true){liveRegion=LiveRegionMode.Polite},
            verticalArrangement=Arrangement.spacedBy(6.dp)){
            Text(title,style=MaterialTheme.typography.titleLarge,modifier=Modifier.semantics{heading()})
            val explanation=when(status) {
                null -> t.name(page)
                DESK_NETWORK_UNREACHABLE -> t("Vérifiez votre connexion avant de réessayer.","Check your connection and try again.")
                DESK_READ_TIMEOUT -> t("Le serveur n’a pas répondu à temps.","The server took too long to respond.")
                503 -> t("Réessayez dans quelques instants.","Try again in a moment.")
                else -> t.error(JoblyFailure(status))
            }
            Text(explanation,style=MaterialTheme.typography.bodyLarge,color=MaterialTheme.colorScheme.onSurfaceVariant)
        }
        if(status==null){
            if(LocalAlphaMotion.current) LinearProgressIndicator(Modifier.fillMaxWidth().clearAndSetSemantics{})
        } else {
            Button(onClick=retry,modifier=Modifier.heightIn(min=48.dp).testTag("retry"+page.route)){
                Text(t("Réessayer","Retry"))
            }
            if(offerOffline && (network || status==DESK_READ_TIMEOUT)){
                TextButton(onClick=offline,modifier=Modifier.heightIn(min=48.dp).testTag("cached-lists")){
                    Text(t("Voir les listes hors connexion","View offline lists"))
                }
            }
        }
    }
}

@Composable internal fun JoblyPendingRead(t:DeskLanguage) {
    Column(Modifier.fillMaxWidth().padding(vertical=8.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
        Text(t("Chargement…","Loading…"),Modifier.semantics{liveRegion=LiveRegionMode.Polite})
        if(LocalAlphaMotion.current)LinearProgressIndicator(Modifier.fillMaxWidth().clearAndSetSemantics{})
    }
}

@Composable internal fun JoblyReadError(message:String){
    Text(message,Modifier.semantics{liveRegion=LiveRegionMode.Polite},color=MaterialTheme.colorScheme.error)
}
