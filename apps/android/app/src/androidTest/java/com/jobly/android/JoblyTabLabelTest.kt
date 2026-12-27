package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

class JoblyTabLabelTest {
    @get:Rule val ui = createComposeRule()

    @Test fun narrowFrenchLight() = checkTabs(
        "light", listOf("Accueil", "Offres", "Candidatures", "Carrière", "Profil")
    )

    @Test fun narrowEnglishDark() = checkTabs(
        "dark", listOf("Home", "Jobs", "Applications", "Career", "Profile")
    )

    private fun checkTabs(mode: String, names: List<String>) {
        var selected by mutableIntStateOf(0)
        ui.setContent {
            CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density, 2f)) {
                AlphaDesignTheme(mode, motion = false) {
                    NavigationBar(Modifier.width(320.dp), windowInsets = WindowInsets(0, 0, 0, 0)) {
                        names.forEachIndexed { index, label ->
                            NavigationBarItem(
                                selected = selected == index,
                                onClick = { selected = index },
                                icon = { AlphaTabIcon("/jobs", index == 2, index == selected) },
                                label = { JoblyTabLabel(label) }
                            )
                        }
                    }
                }
            }
        }
        val tabs = ui.onAllNodes(isSelectable(), useUnmergedTree = true)
        tabs.assertCountEquals(5)
        names.forEachIndexed { index, name ->
            ui.onNodeWithText(name, useUnmergedTree = true).assertIsDisplayed()
            tabs[index].assertIsDisplayed().assertHasClickAction()
                .assertWidthIsAtLeast(48.dp).assertHeightIsAtLeast(48.dp)
        }
        val central = names[2]
        tabs[2].performClick().assertIsSelected()
        ui.onNodeWithText(central, useUnmergedTree = true).performTouchInput { longClick() }
        ui.waitUntil(3000) {
            ui.onAllNodesWithText(central, useUnmergedTree = true).fetchSemanticsNodes().size == 2
        }
        ui.runOnIdle { assertEquals(2, selected) }
    }
}
