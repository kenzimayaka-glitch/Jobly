package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import java.security.MessageDigest
import java.util.UUID

/** Transient local evidence only. No account identifier, credentials or server attestation. */
internal class TermsReceipt private constructor(
    val sessionId:UUID,
    val language:String,
    val revision:String,
    val acceptedAtMillis:Long
) {
    companion object {
        fun revision(english:Boolean):String {
            val document=nativePublicDocument("/legal/terms",english)
            val body=buildList {
                add(document.title)
                add(document.date.orEmpty())
                document.sections.forEach{add(it.heading);add(it.body)}
                add(document.note.orEmpty())
            }.joinToString("\u0000")
            return MessageDigest.getInstance("SHA-256").digest(body.toByteArray())
                .joinToString(""){"%02x".format(it.toInt() and 255)}
        }
        fun accepted(english:Boolean)=TermsReceipt(UUID.randomUUID(),if(english)"en" else "fr",
            revision(english),System.currentTimeMillis())
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable internal fun TermsChoice(
    t:DeskLanguage, enabled:Boolean, receipt:TermsReceipt?, open:()->Unit,
    choose:(TermsReceipt?)->Unit
){
    var refused by remember(t.english){mutableStateOf(false)}
    TextButton(enabled=enabled,onClick=open,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("terms-document")){
        Text(t("En continuant vous acceptez les conditions générales d'utilisation",
            "By continuing you accept the terms of use"),textDecoration=TextDecoration.Underline)
    }
    FlowRow(horizontalArrangement=Arrangement.spacedBy(12.dp)){
        FilterChip(selected=receipt!=null,enabled=enabled,onClick={
            refused=false
            if(receipt==null)choose(TermsReceipt.accepted(t.english))
        },modifier=Modifier.heightIn(min=48.dp).testTag("terms-accept"),
            label={Text(t("J’accepte","I accept"))})
        FilterChip(selected=refused && receipt==null,enabled=enabled,onClick={
            refused=true
            choose(null)
        },modifier=Modifier.heightIn(min=48.dp).testTag("terms-decline"),
            label={Text(t("Je refuse","I decline"))})
    }
    if(refused && receipt==null)Text(t("Vous pouvez consulter les conditions ou revenir en arrière.",
        "You can review the terms or go back."),style=MaterialTheme.typography.bodyMedium)
}
