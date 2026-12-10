package com.jobly.android
import android.graphics.Bitmap
import android.graphics.Color
import android.util.Base64
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import java.io.ByteArrayOutputStream

@RunWith(AndroidJUnit4::class)
class NativeTalentPortraitTest {
    private fun png(width:Int,height:Int):String {
        val image=Bitmap.createBitmap(width,height,Bitmap.Config.ARGB_8888)
        return try{
            image.setPixel(0,0,Color.rgb(23,87,139))
            val output=ByteArrayOutputStream()
            assertTrue(image.compress(Bitmap.CompressFormat.PNG,100,output))
            Base64.encodeToString(output.toByteArray(),Base64.NO_WRAP)
        }finally{image.recycle()}
    }
    @Test fun validAlphaPngRetainsOpaqueSourceAndRejectsOversize(){
        val bitmap=requireNotNull(NativeTalentPortrait.decode(png(2,2))).asAndroidBitmap()
        assertEquals(Color.rgb(23,87,139),bitmap.getPixel(0,0))
        assertEquals(0,Color.alpha(bitmap.getPixel(1,1)))
        assertNull(NativeTalentPortrait.decode(png(513,1)))
        assertNull(NativeTalentPortrait.decode("not-png"))
        assertNull(NativeTalentPortrait.decode("A".repeat(840001)))
    }
}
