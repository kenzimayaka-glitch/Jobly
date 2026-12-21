package com.jobly.android

import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith

/** Native stack rules. Visual render and the predictive system gesture are separate gates. */
@RunWith(AndroidJUnit4::class)
class NativeCareerBackStackTest {
    @Test fun everyCareerRouteReturnsToItsOwnTabAndClaimsOnlyOnce() {
        val destinations = mapOf(
            "/career-gps" to "/career-os",
            "/career-gap" to "/career-os",
            "/readiness" to "/career-os",
            "/opportunity-radar" to "/jobs",
            "/career-journey" to "/career-os"
        )
        destinations.forEach { (route, expectedRoot) ->
            val nav = AlphaNativeNavigation()
            assertTrue(route, nav.sync("fixture-owner", "talent", route, "fr"))
            assertEquals(expectedRoot, nav.state?.tab)
            assertEquals("Preview must not mutate a stack", expectedRoot, nav.backTarget())
            assertEquals(route, nav.state?.route)
            assertEquals(expectedRoot, nav.claimCareerBack()?.route)
            assertNull("Do not redispatch a pending request", nav.claimCareerBack())
            assertTrue(nav.sync("fixture-owner", "talent", expectedRoot, "fr"))
            assertEquals(listOf(expectedRoot), nav.state?.stack)
            assertNull(nav.claimCareerBack())
        }
    }

    @Test fun historyResumesPerTabAndOldRequestCannotUnlockNewBack() {
        val nav = AlphaNativeNavigation()
        fun sync(path: String) = assertTrue(nav.sync("fixture-owner", "talent", path, "fr"))
        sync("/career-gps")
        sync("/readiness")
        val old = requireNotNull(nav.claimCareerBack())
        assertEquals("/career-gps", old.route)
        sync("/opportunity-radar")
        assertEquals("/readiness", nav.target("/career-os"))
        sync("/readiness")
        assertEquals("/opportunity-radar", nav.target("/jobs"))
        val current = requireNotNull(nav.claimCareerBack())
        assertEquals("/career-gps", current.route)
        nav.releaseCareerBack(old)
        assertNull(nav.claimCareerBack())
        nav.releaseCareerBack(current)
        assertEquals("/career-gps", nav.claimCareerBack()?.route)
        assertTrue(nav.sync("new-fixture-owner", "talent", "/readiness", "fr"))
        assertEquals(listOf("/career-os", "/readiness"), nav.state?.stack)
        assertEquals("/career-os", nav.claimCareerBack()?.route)
        nav.reset()
        assertNull(nav.claimCareerBack())
    }
}
