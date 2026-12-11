package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import java.net.URI

internal object NativeEventRegistrationContract{
    fun host(raw:String):String?=runCatching{
        require(raw.length in 1..2000&&raw.none{it.isISOControl()||it.isWhitespace()})
        val u=URI(raw)
        require(u.scheme=="https"&&u.userInfo==null&&u.fragment==null&&u.port==-1&&!u.host.isNullOrBlank())
        require(u.host.matches(Regex("[A-Za-z0-9.-]+")))
        u.host
    }.getOrNull()
}

@Composable internal fun NativeEventRegistrationCard(data:NativeB6Catalog,lang:String,onAction:(String,String)->Unit){
    val en=lang=="en";fun l(fr:String,e:String)=if(en)e else fr
    val url=data.eventRegistrationUrl
    val host=url?.let{NativeEventRegistrationContract.host(it)}
    var confirm by remember(data.route,url){mutableStateOf(false)}
    if(url==null||host==null){
        Text(l("Le lien d’inscription ne peut pas être ouvert depuis la vue native.","The registration link cannot be opened from the native view."))
        return
    }
    AlphaImmersiveCard(Modifier.fillMaxWidth()){
        Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Text(l("Inscription à l’événement","Event registration"),style=MaterialTheme.typography.titleLarge)
            Text(l("Site de destination : ","Destination website: ")+host)
            if(confirm){
                Text(l("Vous allez quitter JOBLY pour ce site. L’inscription sera gérée par l’organisateur.","You will leave JOBLY for this site. Registration is managed by the organizer."))
                AlphaImmersiveButton(onClick={if(NativeB6CatalogContract.permits(data,"eventRegistrationOpen",url)){confirm=false;onAction("eventRegistrationOpen",url)}},modifier=Modifier.fillMaxWidth()){Text(l("Ouvrir le site","Open website"))}
                TextButton(onClick={confirm=false}){Text(l("Annuler","Cancel"))}
            }else AlphaImmersiveButton(onClick={confirm=true},enabled=NativeB6CatalogContract.permits(data,"eventRegistrationOpen",url),modifier=Modifier.fillMaxWidth()){Text(l("S’inscrire","Register"))}
        }
    }
}
