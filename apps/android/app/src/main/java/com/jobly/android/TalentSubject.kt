package com.jobly.android

import android.graphics.Bitmap
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.segmentation.Segmentation
import com.google.mlkit.vision.segmentation.selfie.SelfieSegmenterOptions
import com.google.android.gms.tasks.Tasks
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.util.concurrent.TimeUnit

/** Single, bounded on-device inference. Never write a derivative to disk or upload it. */
internal suspend fun localSubject(original:Bitmap):Bitmap?=withContext(Dispatchers.IO){
    val segmenter=Segmentation.getClient(SelfieSegmenterOptions.Builder()
        .setDetectorMode(SelfieSegmenterOptions.SINGLE_IMAGE_MODE).build())
    try {
        val mask=Tasks.await(segmenter.process(InputImage.fromBitmap(original,0)),6,TimeUnit.SECONDS)
        val w=original.width
        val h=original.height
        require(mask.width==w && mask.height==h && w*h<=1000000)
        val buffer=mask.buffer.asFloatBuffer()
        val pixels=IntArray(w*h)
        original.getPixels(pixels,0,w,0,0,w,h)
        var fg=0
        var bg=0
        for(i in pixels.indices){
            val confidence=buffer.get()
            require(confidence.isFinite())
            val t=((confidence-.22f)/.56f).coerceIn(0f,1f)
            if(t==1f)fg++
            if(t==0f)bg++
            val alpha=((pixels[i] ushr 24)*t*t*(3f-2f*t)).toInt()
            pixels[i]=(alpha shl 24) or (pixels[i] and 0xFFFFFF)
        }
        if(fg<pixels.size/16 || bg<pixels.size/40)null
        else Bitmap.createBitmap(pixels,w,h,Bitmap.Config.ARGB_8888)
    }finally{segmenter.close()}
}