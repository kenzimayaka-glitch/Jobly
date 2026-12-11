package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp

@Composable internal fun NativeBaAgreementCard(agreement:NativeBaAgreement,lang:String){
    val en=lang=="en";fun l(fr:String,e:String)=if(en)e else fr
    var expanded by remember(agreement.id,agreement.version){mutableStateOf(false)}
    AlphaImmersiveCard(Modifier.fillMaxWidth()){
        Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
            Text(l("Mon accord de collaboration","My collaboration agreement"),style=MaterialTheme.typography.titleLarge)
            Text(l("Version enregistrée : ","Recorded version: ")+agreement.version,style=MaterialTheme.typography.bodyMedium)
            Text(if(agreement.kycStatus=="SUBMITTED")l("Dossier transmis — vérification humaine en attente.","Application submitted — human review pending.") else l("Consultez le statut enregistré de votre dossier.","Check your recorded application status."))
            OutlinedButton(onClick={expanded=!expanded},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("ba-agreement-toggle")){Text(if(expanded)l("Masquer le document","Hide document")else l("Lire mon accord","Read my agreement"))}
            if(expanded){
                HorizontalDivider()
                Text(agreement.document,style=MaterialTheme.typography.bodyMedium,modifier=Modifier.testTag("ba-agreement-content"))
            }
        }
    }
}
