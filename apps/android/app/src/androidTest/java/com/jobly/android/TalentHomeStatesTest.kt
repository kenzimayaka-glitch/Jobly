package com.jobly.android

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

class TalentHomeStatesTest {
    @get:Rule val screen=createComposeRule()

    @Test fun cutoutLayersFollowTheApprovedTimeline(){
        for((a,b) in listOf(0 to 200,200 to 450,450 to 750,750 to 950)){
            fun phase(time:Int)=talentRevealPhase(FastOutSlowInEasing.transform(time/950f),a,b)
            assertEquals(0f,phase(a),0f)
            assertEquals(1f,phase(b),0f)
        }
    }

    @Test fun failedAndAbsentPhotoHaveDifferentActions(){
        val model=mutableStateOf(NativeTalentHomeData(portraitLoading=true))
        val routes=mutableListOf<String>()
        var retries=0
        screen.setContent{
            AlphaDesignTheme("dark",motion=false){
                NativeTalentHomeScreen(model.value,"fr",{routes.add(it)},{},{},
                    motion=false,onRetry={retries++})
            }
        }
        screen.onNodeWithText("Chargement du portrait…").assertIsDisplayed()
        screen.runOnIdle{model.value=NativeTalentHomeData(portraitFailed=true)}
        screen.onNodeWithText("Réessayer de charger le portrait").performScrollTo().performClick()
        screen.runOnIdle{
            assertEquals(1,retries)
            assertEquals(emptyList<String>(),routes)
            model.value=NativeTalentHomeData()
        }
        screen.onNodeWithContentDescription("Votre portrait de profil").assertDoesNotExist()
        screen.onNodeWithText("Mon profil").performScrollTo().performClick()
        screen.onNodeWithContentDescription("Notifications").performScrollTo().performClick()
        screen.runOnIdle{assertEquals(listOf("/talent/profile","/notifications"),routes)}
    }
}
