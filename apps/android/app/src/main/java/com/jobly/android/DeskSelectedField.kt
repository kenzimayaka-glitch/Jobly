package com.jobly.android

import android.app.Activity
import android.content.Intent
import androidx.compose.runtime.compositionLocalOf

// This handles one explicit selection. No accessibility service, clipboard or background access.
internal val LocalSelectedField=compositionLocalOf<SelectedField?>{null}

internal class SelectedField private constructor(
    val caller:String,
    val question:String,
    private val host:Activity
){
    private var finished=false
    fun complete(answer:String){
        if(finished || host.isFinishing || host.callingPackage!=caller || answer.isBlank() || answer.length>6000)return
        finished=true
        host.setResult(Activity.RESULT_OK, Intent().putExtra(Intent.EXTRA_PROCESS_TEXT,answer))
        host.finish()
    }
    fun cancel(){
        if(!finished){
            finished=true
            host.setResult(Activity.RESULT_CANCELED)
            host.finish()
        }
    }
    companion object {
        fun read(host:Activity):SelectedField?{
            val request=host.intent
            if(request.action!=Intent.ACTION_PROCESS_TEXT || request.type!="text/plain")return null
            val origin=host.callingPackage?.takeIf{it.isNotBlank()}?:return null
            return runCatching{
                check(!request.getBooleanExtra(Intent.EXTRA_PROCESS_TEXT_READONLY,true))
                val value=request.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT)?.toString().orEmpty()
                require(value.isNotBlank() && value.length<=5600)
                SelectedField(origin,value,host)
            }.getOrNull()
        }
    }
}
