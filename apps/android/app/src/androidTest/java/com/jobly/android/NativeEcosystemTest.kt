package com.jobly.android
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeEcosystemTest {
    @get:Rule val compose=createComposeRule()
    @Test fun choiceIsExplicitAndSingleFlight(){
        val actions=mutableListOf<String>()
        compose.setContent { AlphaDesignTheme("light"){NativeEcosystemScreen(false,{actions.add(it)})} }
        compose.runOnIdle { assertTrue(actions.isEmpty()) }
        compose.onNodeWithText("Talent").performScrollTo().performClick()
        compose.onNodeWithText("Recruiter").performScrollTo().performClick()
        compose.runOnIdle { assertEquals(listOf("talent"),actions) }
    }
    @Test fun exactRoutesAndBundledOfficialImages(){
        val origin="https://jobly.test"
        assertTrue(NativeEcosystemContract.accepts("$origin/ecosystem",origin))
        assertTrue(NativeEcosystemContract.accepts("$origin/ecosystem?mode=switcher",origin))
        for(url in listOf("$origin/ecosystem?role=admin","$origin/ecosystem#token","https://evil.test/ecosystem","$origin/ecosystem/other"))assertFalse(NativeEcosystemContract.accepts(url,origin))
        assertFalse(NativeEcosystemContract.validAction("admin"))
        assertFalse(NativeEcosystemContract.validAction("/admin"))
        val assets=InstrumentationRegistry.getInstrumentation().targetContext.assets
        for(item in NativeEcosystemContract.items)assets.open("ecosystem/"+item.asset).use { assertTrue(it.read()!=-1) }
    }
}
