package com.jobly.android
import android.graphics.Bitmap
import android.graphics.Rect
import android.graphics.BitmapFactory
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeProfilePhotoTest {
    @Test fun boundedCropAndJpeg(){
        assertEquals(Rect(250,0,750,500),NativeProfilePhoto.cropRect(1000,500,1f,.5f,.5f))
        assertEquals(Rect(750,250,1000,500),NativeProfilePhoto.cropRect(1000,500,2f,1f,1f))
        val src=Bitmap.createBitmap(1000,500,Bitmap.Config.ARGB_8888)
        try{
            val bytes=NativeProfilePhoto.jpeg(src,1f,.5f,.5f)
            assertTrue(NativeProfilePhoto.valid(bytes))
            assertTrue(bytes.size<=NativeProfilePhoto.MAX_BYTES)
            val result=BitmapFactory.decodeByteArray(bytes,0,bytes.size)
            assertEquals(500,result.width);assertEquals(500,result.height);result.recycle()
        }finally{src.recycle()}
        assertFalse(NativeProfilePhoto.valid(byteArrayOf(1,2,3,4)))
        assertFalse(NativeProfilePhoto.valid(ByteArray(NativeProfilePhoto.MAX_BYTES+1)))
        assertTrue(NativeProfilePhoto.valid(null))
    }
}
