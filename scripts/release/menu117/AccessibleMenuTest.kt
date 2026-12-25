package com.jobly.android

import androidx.compose.runtime.key
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.unit.Density
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

/** Isolated rendering only. No assertion of parity, backend availability or production data. */
class AccessibleMenuTest {
    @get:Rule val ui=createComposeRule()

    private class ReadOnly(val role:String):JoblyTransport {
        val requests=java.util.concurrent.CopyOnWriteArrayList<String>()
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
            if(path=="/auth/username/login")return JSONObject().put("access_token","test")
            check(method=="GET" && bearer=="test")
            requests.add(path)
            if(path=="/partner/native-referral?view=/partner/payment&page=1")return JSONObject("""{"route":"/partner/payment","history":[],"totals":{"payable":0,"pending":0,"paid":0},"page":1,"hasNext":false,"hasPrevious":false}""")
            val response=JSONObject().put("user",JSONObject().put("authUserId","u1").put("role",role).put("firstName","QA"))
            for(name in listOf("jobs","events","communities","items","programs","topMatches","goals","recruitments","applications","reports","promoCodes","submissions","configs","opportunities","talents","tickets","devices","notifications","accounts","workspaces","layers","expenses","messages","roadmap","experiences","commissions","skills","education","gap"))
                response.put(name,org.json.JSONArray())
            return response.put("publicDiscoverable",false).put("profile",JSONObject()).put("readiness",70)
        }
    }


    @Test fun talent()=activateRoutes("talent")
    @Test fun recruiter()=activateRoutes("recruiter")
    @Test fun partner()=activateRoutes("partner")
    @Test fun admin()=activateRoutes("admin")

    private fun activateRoutes(role:String){
        val fixture=ReadOnly(role)
        val session=JoblySession(fixture)
        runBlocking{session.login("fixture","local")}
        val routes=Desk.allowed(role)
        val english=mutableStateOf(false)
        val chosen=java.util.concurrent.CopyOnWriteArrayList<Desk>()
        ui.setContent{
            val en=english.value
            CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density,1.5f)){
                key(en){
                    AlphaDesignTheme(if(en)"dark" else "light",motion=false){
                        DeskHome(session,DeskLanguage(en),routes){chosen.add(it)}
                    }
                }
            }
        }
        for(en in listOf(false,true)){
            ui.runOnIdle{english.value=en;chosen.clear()}
            val t=DeskLanguage(en)
            val menu=ui.onNodeWithTag("ready"+routes.first().route)
            menu.assertIsDisplayed()
            ui.onNodeWithText("QA").assertIsDisplayed()
            val buttons=listOf(routes[2])+routes.drop(1).filter{it!=routes[2]}
            val button=SemanticsMatcher.expectValue(SemanticsProperties.Role,Role.Button)
            buttons.forEachIndexed{i,tab->
                val label=t.name(tab)
                assertTrue(label.isNotBlank())
                menu.performScrollToIndex(i)
                val target=ui.onNode(hasText(label) and hasClickAction() and button)
                target.performScrollTo().assertIsDisplayed().assertIsEnabled()
                target.performSemanticsAction(SemanticsActions.OnClick)
                ui.runOnIdle{
                    assertEquals("one activation for "+tab.route,i+1,chosen.size)
                    assertEquals(tab,chosen.last())
                }
            }
            assertEquals(routes.drop(1).toSet(),chosen.toSet())
        }
        session.close()
    }
}
