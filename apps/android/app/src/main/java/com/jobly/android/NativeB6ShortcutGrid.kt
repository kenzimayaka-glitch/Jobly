package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp

internal data class NativeB6Shortcut(val action:String,val value:String,val fr:String,val en:String,val featured:Boolean=false)

/** Existing authorized actions only. No route, entitlement, or mutation is granted by presentation. */
internal object NativeB6ShortcutContract {
    fun actions(data:NativeB6Catalog):List<NativeB6Shortcut>{
        if(!data.allowed||data.loading||data.loadFailure)return emptyList()
        fun link(action:String,fr:String,en:String,featured:Boolean=false)=NativeB6Shortcut(action,"",fr,en,featured)
        val candidates=when(data.route){
            "/bons-plans"->listOf(link("campus","Campus","Campus",true),link("community","Communautés","Communities"),link("mobility","Mobilité","Mobility"),link("events","Événements","Events"))
            "/campus"->listOf(link("jobs","Offres d'emploi","Job offers",true),link("cv","Mes CV","My CVs"),link("community","Communautés","Communities"))
            "/events"->listOf(link("createEvent","Créer un événement","Create an event",true))
            in NativeB6CatalogContract.mobilityRoutes->listOf(link("mobilityRequest","Demande","Request",true),link("mobilityStatus","Suivi","Status"),link("mobilityPrograms","Programmes","Programs"),link("mobilityPass","Mon pass","My pass")).filter{a->when(a.action){"mobilityRequest"->!data.route.endsWith("/talent/request");"mobilityStatus"->!data.route.endsWith("/talent/status");"mobilityPrograms"->!data.route.endsWith("/talent/programs");else->!data.route.endsWith("/talent/pass")}}
            else->emptyList()
        }
        return candidates.filter{NativeB6CatalogContract.permits(data,it.action,it.value)}
    }
}
@Composable internal fun NativeB6ShortcutGrid(data:NativeB6Catalog,lang:String,onAction:(String,String)->Unit){
    val actions=NativeB6ShortcutContract.actions(data)
    if(actions.isEmpty())return
    val en=lang=="en"
    val config=LocalConfiguration.current
    val columns=if(config.screenWidthDp<360||config.fontScale>=1.5f)1 else 2
    Column(Modifier.fillMaxWidth().testTag("native-b6-shortcuts"),verticalArrangement=Arrangement.spacedBy(8.dp)){
        Text(if(en)"Quick access" else "Accès rapides",Modifier.semantics{heading()},style=MaterialTheme.typography.titleMedium)
        actions.chunked(columns).forEach{group->
            Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(8.dp)){
                group.forEach{action->
                    AlphaImmersiveCard(onClick={if(NativeB6CatalogContract.permits(data,action.action,action.value))onAction(action.action,action.value)},modifier=Modifier.weight(1f).heightIn(min=64.dp).testTag("native-shortcut-"+action.action),featured=action.featured){
                        Column(Modifier.padding(12.dp),verticalArrangement=Arrangement.spacedBy(4.dp)){
                            Text(if(en)action.en else action.fr,style=MaterialTheme.typography.titleSmall)
                        }
                    }
                }
                if(columns==2&&group.size==1)Spacer(Modifier.weight(1f))
            }
        }
    }
}
