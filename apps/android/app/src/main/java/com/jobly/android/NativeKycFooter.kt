package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextAlign

/** Legal content stays in the same composition; never clears the current KYC form or clock. */
@Composable internal fun NativeKycFooter(enabled: Boolean = true, modifier: Modifier = Modifier, language:String="fr",
    enrollment:Boolean=false, openDocument:((String)->Unit)?=null) {
    var legal by remember { mutableStateOf<String?>(null) }
    fun open(path:String) {
        if (openDocument != null) openDocument(path) else legal = path
    }
    val en = language=="en"
    val terms = if(enrollment) (if(en)"Terms of use" else "Conditions d’utilisation") else if(en)"Terms" else "Conditions"
    val privacy = if(enrollment) (if(en)"Privacy policy" else "Politique de confidentialité") else if(en)"Privacy" else "Confidentialité"
    Column(modifier.fillMaxWidth().heightIn(max = 116.dp).verticalScroll(rememberScrollState()), horizontalAlignment = Alignment.CenterHorizontally) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center) {
            TextButton(onClick = { open("/legal/terms") }, enabled = enabled,
                modifier = Modifier.weight(1f).heightIn(min = 48.dp).testTag("native/legal/terms")) { Text(terms, textAlign = TextAlign.Center) }
            TextButton(onClick = { open("/legal/privacy") }, enabled = enabled,
                modifier = Modifier.weight(1f).heightIn(min = 48.dp).testTag("native/legal/privacy")) { Text(privacy, textAlign = TextAlign.Center) }
        }
        Text("© ${java.util.Calendar.getInstance().get(java.util.Calendar.YEAR)} NAXA",
            style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(bottom = 4.dp))
    }
    legal?.let { route ->
        val doc = nativePublicDocument(route,en)
        AlertDialog(onDismissRequest = { legal = null },
            title = { Text(doc.title) },
            text = {
                Column(Modifier.heightIn(max = 420.dp).verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    doc.date?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
                    doc.sections.forEach { section ->
                        if (section.heading.isNotBlank()) Text(section.heading, style = MaterialTheme.typography.titleMedium)
                        Text(section.body)
                    }
                    doc.note?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
                }
            }, confirmButton = { TextButton(onClick = { legal = null }) { Text(if(language=="en")"Close" else "Fermer") } })
    }
}
