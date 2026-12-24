package com.jobly.android

import org.junit.Assert.*
import org.junit.Test

class PrimaryNavigationTest {
    @Test fun fiveDistinctTabsWithoutDuplicateDrawerItems() {
        for ((role, center) in mapOf("talent" to "/ai/companion", "recruiter" to "/recruiter/talents", "admin" to "/admin/workspaces", "partner" to "/partner/payment")) {
            val tabs = AlphaRoutes.primaryTabs(role)
            assertEquals(5, tabs.size)
            assertEquals(center, tabs[2].root)
            val roots = AlphaRoutes.destinations(role).map { it.root }
            assertEquals(roots.distinct(), roots)
            for (tab in tabs) assertEquals(tab.root, AlphaRoutes.tab(role, tab.root))
        }
    }
    @Test fun restrictedRolesNeverInheritTabs() {
        assertTrue(AlphaRoutes.destinations("unknown").isEmpty())
        for (role in AlphaRoutes.tabs.keys.filter { it.startsWith("mobility-") || it == "institution" }) {
            assertEquals(AlphaRoutes.tabs[role], AlphaRoutes.primaryTabs(role))
        }
    }
}
