package com.jobly.android
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeImmersiveContractsTest {
    @Test fun allRoleTabsRemainReachableWithFourPrimaryMaximum() {
        for ((role, tabs) in AlphaRoutes.tabs) {
            val primary = AlphaRoutes.primaryTabs(role)
            val secondary = AlphaRoutes.secondaryTabs(role)
            assertTrue(primary.size <= 4)
            assertEquals(tabs.toSet(), (primary + secondary).toSet())
            assertEquals(tabs.size, (primary + secondary).size)
        }
        assertEquals("/ai/companion", AlphaRoutes.secondaryTabs("talent").single().root)
        assertEquals("/recruiter/ats", AlphaRoutes.secondaryTabs("recruiter").single().root)
    }
    @Test fun photoAndPhraseShareOneClockWithoutCrossSceneText() {
        for (i in 0..6) {
            val start = i * 5000L
            assertEquals(i, NativeAuthTimeline.frame(start, true).scene)
            assertNull(NativeAuthTimeline.frame(start, true).phrase)
            assertEquals(i*2, NativeAuthTimeline.frame(start+1000, true).phrase)
            assertEquals(i*2+1, NativeAuthTimeline.frame(start+3500, true).phrase)
        }
        assertEquals(0, NativeAuthTimeline.frame(35000, true).scene)
        assertEquals(0, NativeAuthTimeline.frame(18000, false).phrase)
    }
}
