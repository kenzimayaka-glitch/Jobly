package com.jobly.android

import android.content.ContentValues
import android.net.Uri
import android.provider.MediaStore
import androidx.activity.ComponentActivity
import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.activity.result.ActivityResultRegistry
import androidx.activity.result.ActivityResultRegistryOwner
import androidx.activity.result.contract.ActivityResultContract
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.core.app.ActivityOptionsCompat
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class JoblyPhotoTest {
    @get:Rule val ui=createAndroidComposeRule<ComponentActivity>()
    private val testContext get()=InstrumentationRegistry.getInstrumentation().context
    private val resolver get()=ui.activity.contentResolver
    private fun capture(id:String){ui.waitForIdle();saveFrame016(id)}

    @Test fun selectCropCancelRemove(){
        val image=requireNotNull(resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI,ContentValues().apply{
            put(MediaStore.Images.Media.DISPLAY_NAME,"jobly-test.png")
            put(MediaStore.Images.Media.MIME_TYPE,"image/png")
        }))
        try{
            requireNotNull(resolver.openOutputStream(image)).use{out->testContext.assets.open("qa-portrait.png").use{it.copyTo(out)}}
            var next:Uri?=null
            val owner=object:ActivityResultRegistryOwner{
                override val activityResultRegistry=object:ActivityResultRegistry(){
                    override fun <I,O> onLaunch(requestCode:Int,contract:ActivityResultContract<I,O>,input:I,options:ActivityOptionsCompat?){
                        dispatchResult(requestCode,next)
                    }
                }
            }
            var photo by mutableStateOf<ByteArray?>(null)
            var writes=0
            var working=false
            ui.setContent{
                CompositionLocalProvider(LocalActivityResultRegistryOwner provides owner){
                    AlphaDesignTheme("light",motion=false){
                        Surface(Modifier.fillMaxSize()){
                            Column(Modifier.safeDrawingPadding().padding(18.dp)){
                                NativeProfilePhotoPicker("qa",photo,false,{photo=it;writes++},{working=it},DeskLanguage(true))
                            }
                        }
                    }
                }
            }
            fun click(label:String){ui.onNodeWithText(label).assertIsEnabled().performClick()}
            fun see(label:String){ui.waitUntil(15000){ui.onAllNodesWithText(label).fetchSemanticsNodes().isNotEmpty()}}
            click("Choose a photo")
            ui.runOnIdle{assertNull(photo);assertEquals(0,writes);next=Uri.EMPTY}
            click("Choose a photo")
            see("Unable to open this photo. Choose another image.")
            capture("J-116-picker-error")
            ui.runOnIdle{next=image}
            click("Choose a photo")
            see("Crop photo")
            click("Cancel")
            ui.runOnIdle{assertNull(photo);assertEquals(0,writes)}
            click("Choose a photo")
            see("Crop photo")
            ui.onAllNodes(SemanticsMatcher.keyIsDefined(SemanticsActions.SetProgress)).assertCountEquals(3)
            listOf(2.2f,.3f,.7f).forEachIndexed{i,v->
                ui.onAllNodes(SemanticsMatcher.keyIsDefined(SemanticsActions.SetProgress))[i].performSemanticsAction(SemanticsActions.SetProgress){it(v)}
            }
            ui.waitUntil(12000){ui.onAllNodesWithContentDescription("Crop preview").fetchSemanticsNodes().isNotEmpty()}
            click("Confirm")
            see("Change photo")
            ui.onNodeWithContentDescription("Profile photo preview").assertWidthIsEqualTo(88.dp).assertHeightIsEqualTo(88.dp)
            ui.runOnIdle{assertTrue(NativeProfilePhoto.valid(requireNotNull(photo)));assertFalse(working);assertEquals(1,writes)}
            capture("J-116-cropped")
            click("Change photo")
            see("Crop photo")
            click("Cancel")
            ui.runOnIdle{assertEquals(1,writes)}
            click("Remove")
            ui.runOnIdle{assertNull(photo);assertEquals(2,writes)}
            capture("J-116-removed")
        }finally{resolver.delete(image,null,null)}
    }

    @Test fun reveal(){
        val source=testContext.assets.open("qa-portrait.png").use{android.graphics.BitmapFactory.decodeStream(it).asImageBitmap()}
        val data=NativeTalentHomeData(firstName="Sam",portrait=source,cutout=true,completion=76,offers=8,applications=3)
        ui.mainClock.autoAdvance=false
        try{
            ui.setContent{AlphaDesignTheme("dark",motion=true){
                NativeTalentHomeScreen(data,"fr",{},{},{},motion=true)
            }}
            var last=0L
            for(ms in listOf(48L,192L,320L,448L,608L,752L,992L)){
                ui.mainClock.advanceTimeBy(ms-last)
                last=ms
                capture("J-057-reveal-"+ms)
            }
        }finally{ui.mainClock.autoAdvance=true}
        ui.onNodeWithContentDescription("Votre portrait de profil").assertIsDisplayed()
    }

    @Test fun sevenScenes(){
        for(i in 0..13){
            val boundary=2500L*i
            assertNull(NativeAuthTimeline.frame(boundary,true).phrase)
            val frame=NativeAuthTimeline.frame(boundary+900,true)
            assertEquals(i/2,frame.scene)
            assertEquals(i,frame.phrase)
            assertEquals(1f,frame.alpha,0f)
            assertEquals(null,NativeAuthTimeline.frame(boundary+299,true).phrase)
            assertEquals(.5f,NativeAuthTimeline.frame(boundary+475,true).alpha,.01f)
            assertEquals(.5f,NativeAuthTimeline.frame(boundary+2325,true).alpha,.01f)
            assertEquals(NativeAuthFrame(0,0,1f),NativeAuthTimeline.frame(boundary+700,false))
        }
        assertEquals(NativeAuthTimeline.frame(0,true),NativeAuthTimeline.frame(35000,true))
        ui.setContent{AlphaDesignTheme("dark",motion=true){NativeAuthHero(true)}}
        val samples=mutableSetOf<Int>()
        val start=android.os.SystemClock.elapsedRealtime()
        repeat(14){i->
            val ms=start+2500L*i+1200L-android.os.SystemClock.elapsedRealtime()
            if(ms>0)android.os.SystemClock.sleep(ms)
            ui.mainClock.advanceTimeBy(960)
            ui.waitForIdle()
            val image=ui.onRoot().captureToImage()
            val width=image.width
            val height=with(ui.density){224.dp.roundToPx()}
            val pixels=IntArray(width*height)
            image.readPixels(pixels,0,0,width,height)
            samples.add(pixels.contentHashCode())
            ui.onNodeWithContentDescription("JOBLY").assertIsDisplayed()
            capture("J-084-cycle-"+i.toString().padStart(2,'0'))
        }
        assertTrue(samples.size>=12)
    }
}
