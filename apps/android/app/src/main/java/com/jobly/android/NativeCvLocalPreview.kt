package com.jobly.android

import android.content.ContentResolver
import android.graphics.Color as AndroidColor
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import android.net.Uri
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.SecureFlagPolicy
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.coroutines.launch

// Explicit local draft export, not the official server-generated CV or ATS product.
internal object NativeCvLocalDocument {
    fun sections(fields:Map<String,String>,english:Boolean):List<Pair<String,String>> {
        require(fields.keys==NativeCvHubContract.limits.keys)
        require(NativeCvHubContract.draft(org.json.JSONObject(fields))!=null)
        val labels=if(english)listOf("Name","Headline","Email","Phone","Summary","Skills","Experience","Education") else listOf("Nom","Titre professionnel","Email","Téléphone","Résumé","Compétences","Expériences","Formation")
        return NativeCvHubContract.limits.keys.zip(labels).mapNotNull{(key,label)->fields.getValue(key).takeIf{it.isNotBlank()}?.let{label to it}}
    }
    fun write(resolver:ContentResolver,uri:Uri,fields:Map<String,String>,english:Boolean){
        require(uri.scheme=="content")
        val blocks=sections(fields,english)
        val doc=PdfDocument()
        var page:PdfDocument.Page?=null
        try {
            val paint=TextPaint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply{color=AndroidColor.rgb(17,24,39);textSize=11f;typeface=Typeface.DEFAULT}
            val heading=TextPaint(paint).apply{textSize=14f;typeface=Typeface.DEFAULT_BOLD;color=AndroidColor.rgb(0,70,170)}
            var pageNo=0
            var y=0
            fun startPage(){
                page?.let{doc.finishPage(it)};page=null
                pageNo++
                page=doc.startPage(PdfDocument.PageInfo.Builder(595,842,pageNo).create())
                page!!.canvas.drawColor(AndroidColor.WHITE)
                page!!.canvas.drawText(if(english)"JOBLY — Local draft" else "JOBLY — Brouillon local",40f,42f,heading)
                page!!.canvas.drawText(pageNo.toString(),540f,810f,paint)
                y=64
            }
            fun drawBlock(text:String,p:TextPaint){
                val layout=StaticLayout.Builder.obtain(text,0,text.length,p,515).setAlignment(Layout.Alignment.ALIGN_NORMAL).setIncludePad(false).build()
                var line=0
                while(line<layout.lineCount){
                    val top=layout.getLineTop(line)
                    if(y+layout.getLineBottom(line)-top>780)startPage()
                    var end=line+1
                    while(end<layout.lineCount&&y+layout.getLineBottom(end)-top<=780)end++
                    val height=layout.getLineBottom(end-1)-top
                    val canvas=checkNotNull(page).canvas
                    canvas.save();canvas.clipRect(40f,y.toFloat(),555f,(y+height).toFloat());canvas.translate(40f,(y-top).toFloat());layout.draw(canvas);canvas.restore()
                    y+=height+4;line=end
                }
            }
            startPage()
            for((title,value) in blocks){if(y>725)startPage();drawBlock(title,heading);drawBlock(value,paint);y+=10}
            page?.let{doc.finishPage(it)};page=null
            requireNotNull(resolver.openOutputStream(uri,"w")).use{doc.writeTo(it)}
        } finally { page?.let{doc.finishPage(it)};doc.close() }
    }
}
@Composable internal fun NativeCvLocalPreview(fields:Map<String,String>,lang:String,onClose:()->Unit){
    val en=lang=="en"
    val sections=remember(fields,lang){NativeCvLocalDocument.sections(fields,en)}
    val context=LocalContext.current
    val scope=rememberCoroutineScope()
    var pending by remember{mutableStateOf(false)}
    var busy by remember{mutableStateOf(false)}
    var notice by remember{mutableStateOf("")}
    val export=rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/pdf")){uri->
        if(pending){pending=false
            if(uri!=null){busy=true;scope.launch{
                val ok=withContext(Dispatchers.IO){runCatching{NativeCvLocalDocument.write(context.contentResolver,uri,fields,en)}.isSuccess}
                busy=false;notice=if(ok){if(en)"Local draft exported." else "Brouillon local exporté."}else{if(en)"Export failed." else "Export impossible."}
            }}
        }
    }
    DisposableEffect(Unit){onDispose{pending=false}}
    Dialog(onDismissRequest={if(!busy&&!pending)onClose()},properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn,usePlatformDefaultWidth=false,dismissOnClickOutside=false)){
        Surface(Modifier.fillMaxSize(),color=MaterialTheme.colorScheme.background){
            Column(Modifier.fillMaxSize().safeDrawingPadding().padding(16.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
                AlphaImmersiveHeading(if(en)"CV preview" else "Aperçu du CV",if(en)"Local draft — not the official JOBLY CV" else "Brouillon local — distinct du CV officiel JOBLY")
                Column(Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()),verticalArrangement=Arrangement.spacedBy(12.dp)){
                    sections.forEach{(label,value)->AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){Text(label,style=MaterialTheme.typography.titleMedium);Text(value)}}}
                    if(sections.isEmpty())Text(if(en)"No content entered." else "Aucun contenu saisi.")
                }
                if(notice.isNotBlank())Text(notice)
                AlphaImmersiveButton(onClick={pending=true;runCatching{export.launch("JOBLY-CV-brouillon.pdf")}.onFailure{pending=false;notice=if(en)"Document picker unavailable." else "Sélecteur de document indisponible."}},enabled=!busy&&!pending&&sections.isNotEmpty(),modifier=Modifier.fillMaxWidth().testTag("native-cv-local-export")){Text(if(en)"Export local draft (PDF)" else "Exporter le brouillon (PDF)")}
                OutlinedButton(onClick=onClose,enabled=!busy&&!pending,modifier=Modifier.fillMaxWidth()){Text(if(en)"Back to editor" else "Retour à l’éditeur")}
            }
        }
    }
}
