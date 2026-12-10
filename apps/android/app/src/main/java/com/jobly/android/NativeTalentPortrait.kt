package com.jobly.android

import android.graphics.BitmapFactory
import android.util.Base64
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap

/** Local WebView display derivative only; no filesystem, network, signed URL or token. */
internal object NativeTalentPortrait {
    fun decode(encoded:String):ImageBitmap?=runCatching{
        require(encoded.length in 32..840_000 && encoded.matches(Regex("[A-Za-z0-9+/]+={0,2}")))
        val bytes=Base64.decode(encoded,Base64.NO_WRAP)
        require(bytes.size<=630_000 && bytes.size>8 && bytes.copyOfRange(0,8).contentEquals(byteArrayOf(-119,80,78,71,13,10,26,10)))
        val bounds=BitmapFactory.Options().apply{inJustDecodeBounds=true}
        BitmapFactory.decodeByteArray(bytes,0,bytes.size,bounds)
        require(bounds.outWidth in 1..512 && bounds.outHeight in 1..512 && bounds.outMimeType=="image/png")
        BitmapFactory.decodeByteArray(bytes,0,bytes.size)?.asImageBitmap()
    }.getOrNull()
}
