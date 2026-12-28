package com.jobly.android

import androidx.compose.material3.*
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.io.File
import java.util.UUID
import java.security.MessageDigest

class JoblyRetentionTest {
    private val ctx get()=InstrumentationRegistry.getInstrumentation().targetContext
    private val owner=UUID.randomUUID().toString()
    private var now=1800000000000L
    private val week=7L*24*60*60*1000
    private fun open(role:String="talent")=DeskOffline(ctx,owner,role){now}
    private fun file(kind:String,role:String):File{
        val hash=MessageDigest.getInstance("SHA-256").digest("jobly-offline-v1:$role:$owner".toByteArray())
        return File(ctx.noBackupFilesDir,kind+"-"+hash.joinToString(""){"%02x".format(it)}+".bin")
    }
    @Test fun expiredTitlesRemovedAtReadEvenAfterClockRewind(){
        val store=open()
        val file=file("desk","talent")
        try{
            val original=now
            store.save(mapOf(Desk.JOBS to (now to listOf("test"))))
            assertTrue(file.exists())
            now+=week-1
            assertEquals(listOf("test"),open().load()[Desk.JOBS]?.second)
            now++
            assertTrue(open().load().isEmpty())
            assertFalse(file.exists())
            store.save(mapOf(Desk.JOBS to (original to listOf("old"))))
            assertFalse(file.exists())
            now=original
            assertTrue(open().load().isEmpty())
            store.save(mapOf(Desk.JOBS to ((now+1) to listOf("future"))))
            assertFalse(file.exists())
        }finally{store.erase()}
    }
    @Test fun compactWithoutLosingRecentTitlesOrReceipts(){
        val store=open()
        val start=now
        val id=UUID.randomUUID().toString()
        val later=UUID.randomUUID().toString()
        try{
            store.queue(id,true,emptyMap())
            now+=30000
            store.queue(later,true,mapOf(Desk.JOBS to (now to listOf("fresh"))))
            now=start+week
            val restored=open()
            assertEquals(listOf("fresh"),restored.load()[Desk.JOBS]?.second)
            assertEquals(listOf(later),restored.pending())
            now-=500
            val earlier=open()
            earlier.load()
            assertEquals(listOf(later),earlier.pending())
            now=start+week+30000
            assertTrue(open().load().isEmpty())
            assertFalse(file("desk","talent").exists())
        }finally{store.erase()}
    }
    @Test fun roleSpecificDraftsExpireOnAccess(){
        val store=open("recruiter")
        try{
            assertNull(store.loadJob())
            assertNull(store.loadEvent())
            store.writeJob(Triple("Job","Test","D"),1L)
            store.writeEvent("E",1L)
            now+=week-1
            assertEquals("Job",open("recruiter").loadJob()?.first)
            assertEquals("E",open("recruiter").loadEvent())
            now++
            assertNull(open("recruiter").loadJob())
            assertNull(open("recruiter").loadEvent())
            for(type in listOf("job","event"))assertFalse(file(type,"recruiter").exists())
        }finally{store.erase()}
    }
}

class JoblyPolicyTest {
    @get:Rule val ui=createComposeRule()
    @Test fun frenchLightLarge()=document(false)
    @Test fun englishDarkLarge()=document(true)
    private fun document(en:Boolean){
        var left=false
        val doc=nativePublicDocument("/legal/privacy",en)
        assertEquals(9,doc.sections.size)
        assertTrue(doc.sections[5].body.contains(if(en)"seven days" else "sept jours"))
        ui.setContent {
            CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density,2f)){
                MaterialTheme(colorScheme=if(en)darkColorScheme() else lightColorScheme()){
                    NativePublicPage("/legal/privacy",{left=true},english=en)
                }
            }
        }
        ui.onNodeWithText(doc.title).assertExists()
        for(i in listOf(5,8)){
            ui.onNode(hasScrollToIndexAction()).performScrollToIndex(i+1)
            ui.onNodeWithText(doc.sections[i].heading).assertIsDisplayed()
            ui.onNodeWithText(doc.sections[i].body).assertExists()
        }
        ui.onNodeWithText(if(en)"← Back to JOBLY" else "← Retour à JOBLY").assertIsDisplayed().performClick()
        ui.runOnIdle{assertTrue(left)}
    }
}
