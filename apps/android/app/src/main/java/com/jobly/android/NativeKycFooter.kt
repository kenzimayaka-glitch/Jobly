package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

/** Legal content stays in the same composition; never clears the current KYC form or clock. */
@Composable internal fun NativeKycFooter(enabled: Boolean = true, modifier: Modifier = Modifier, language:String="fr") {
    var legal by remember { mutableStateOf<String?>(null) }
    Column(modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center) {
            TextButton(onClick = { legal = "/legal/terms" }, enabled = enabled,
                modifier = Modifier.weight(1f).heightIn(min = 48.dp)) { Text(if(language=="en")"Terms" else "Conditions") }
            TextButton(onClick = { legal = "/legal/privacy" }, enabled = enabled,
                modifier = Modifier.weight(1f).heightIn(min = 48.dp)) { Text(if(language=="en")"Privacy" else "Confidentialité") }
        }
        Text("© ${java.util.Calendar.getInstance().get(java.util.Calendar.YEAR)} NAXA",
            style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(bottom = 4.dp))
    }
    legal?.let { route ->
        val doc = NativePublicRoutes.documents.getValue(route)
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
