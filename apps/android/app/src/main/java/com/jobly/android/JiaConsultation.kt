package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

// Focus is an attention cue only. No microphone or screen content is sampled.
internal val LocalJiaAttention=staticCompositionLocalOf{false}
private val canary=AlphaDesign.Canary
private val ink=AlphaDesign.DarkSurface
private val blue=AlphaDesign.BrandBlue

@Composable internal fun JiaQuestion(value:String,change:(String)->Unit,label:String,busy:Boolean,
    field:String,recruiting:Boolean=false,focus:(Boolean)->Unit){
    val dark=MaterialTheme.colorScheme.surface.luminance()<.5f
    val accent=if(!recruiting && dark)canary else if(dark)Color(0xFF9FC5FF) else AlphaDesign.Sapphire
    OutlinedTextField(value,change,enabled=!busy,modifier=Modifier.fillMaxWidth()
        .testTag(field).onFocusChanged{focus(it.isFocused)}.keepFieldVisible(),
        label={Text(label)},shape=RoundedCornerShape(16.dp),maxLines=5,
        colors=OutlinedTextFieldDefaults.colors(focusedBorderColor=accent,focusedLabelColor=accent,
            cursorColor=accent,unfocusedBorderColor=MaterialTheme.colorScheme.outline))
}

@Composable internal fun JiaSend(t:DeskLanguage,label:String,explanation:String,busy:Boolean,
    coach:Boolean=true,recruiting:Boolean=false,perform:()->Unit){
    if(!coach){ConfirmAction(t,label,explanation,busy,perform);return}
    var show by remember{mutableStateOf(false)}
    val scheme=MaterialTheme.colorScheme
    Button(enabled=!busy,onClick={show=true},shape=RoundedCornerShape(16.dp),
        colors=ButtonDefaults.buttonColors(containerColor=if(recruiting)blue else canary,
            contentColor=if(recruiting)Color.White else ink,
            disabledContainerColor=scheme.surfaceVariant,disabledContentColor=scheme.onSurfaceVariant),
        modifier=Modifier.fillMaxWidth().heightIn(min=50.dp).testTag("jia-ask")){
        Text(label,fontWeight=FontWeight.SemiBold)
    }
    if(show)AlertDialog(onDismissRequest={show=false},title={Text(label)},text={Text(explanation)},
        confirmButton={TextButton(onClick={show=false;perform()},enabled=!busy){Text(t.talentText("Confirmer","Confirm","تأكيد"))}},
        dismissButton={TextButton(onClick={show=false}){Text(t.talentText("Annuler","Cancel","إلغاء"))}})
}

@Composable internal fun JiaReply(answer:String,t:DeskLanguage,failed:Boolean=false,credits:String?=null){
    val scheme=MaterialTheme.colorScheme
    Surface(color=scheme.surfaceVariant,shape=RoundedCornerShape(18.dp),modifier=Modifier.fillMaxWidth()){
        Column(Modifier.padding(16.dp).semantics{liveRegion=LiveRegionMode.Polite},verticalArrangement=Arrangement.spacedBy(8.dp)){
            if(!failed)Text("J’IA",style=MaterialTheme.typography.titleMedium,modifier=Modifier.semantics{heading()})
            Text(answer,color=if(failed)scheme.error else scheme.onSurfaceVariant,style=MaterialTheme.typography.bodyLarge)
            if(!credits.isNullOrBlank())Text(t.talentText("Crédits restants","Remaining credits","الرصيد المتبقي")+" · "+credits,style=MaterialTheme.typography.labelLarge)
        }
    }
}

// Kept in memory for this page only. Never use a saved-state bundle or storage.
internal class JiaForm {
    val fields=mutableStateMapOf<String,String>()
    var busy by mutableStateOf(false)
}
internal val LocalJiaForm=staticCompositionLocalOf<JiaForm?>{null}

internal fun validJiaHistory(data:org.json.JSONObject,role:String):Boolean{
    val messages=data.optJSONArray("messages")?:return false
    if(data.isNull("conversation"))return messages.length()==0
    val thread=data.optJSONObject("conversation")?:return false
    if(thread.optString("ecosystem")!=role)return false
    val id=thread.optString("id")
    return id.isNotBlank() && (0 until messages.length()).all{messages.optJSONObject(it)?.optString("conversationId")==id}
}
