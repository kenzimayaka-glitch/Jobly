package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.semantics.*
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

/** Offline transport only. ReadOnly is shared with the render fixture in this source set. */
class JoblyStateMatrixTest {
    @get:Rule val ui=createComposeRule()

    private class Network(val role:String):JoblyTransport{
        val source=DeskRenderTest.ReadOnly(role)
        var gate=CompletableDeferred<Unit>()
        var attempt=0
        var target:Desk?=null
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
            val screen=target
            if(screen!=null && path.startsWith(screen.api)){
                check(method=="GET")
                when(++attempt) {
                    1 -> {gate.await();throw java.net.UnknownHostException()}
                    2 -> throw JoblyFailure(503)
                }
            }
            return source.request(path,method,body,bearer)
        }
    }

    private fun visible(tag:String){
        ui.waitUntil(15000){ui.onAllNodesWithTag(tag).fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithTag(tag).assertIsDisplayed()
    }

    @Test fun offlineOptInAndLanguageSwitch(){
        val status=mutableStateOf(DESK_NETWORK_UNREACHABLE)
        val allow=mutableStateOf(false)
        val en=mutableStateOf(false)
        var opened=0
        ui.setContent{
            AlphaDesignTheme("dark",motion=false){
                DeskReadStatus(Desk.FILES,DeskLanguage(en.value),status.value,allow.value,{opened++},{})
            }
        }
        ui.onNodeWithTag("cached-lists").assertDoesNotExist()
        ui.runOnIdle{allow.value=true;en.value=true}
        ui.onNodeWithTag("cached-lists").performScrollTo().performClick()
        ui.runOnIdle{assertEquals(1,opened);status.value=403}
        ui.onNodeWithTag("cached-lists").assertDoesNotExist()
        ui.onNodeWithText("Restricted access",useUnmergedTree=true).assertExists()
        ui.runOnIdle{status.value=DESK_READ_TIMEOUT}
        ui.onNodeWithText("Request timed out",useUnmergedTree=true).assertExists()
    }
    @Test fun recruiterSearchIsScopedToTheSignedInOwner(){
        val gateway=Network("recruiter")
        val session=JoblySession(gateway)
        runBlocking{session.login("fixture","local")}
        session.appliedPeopleSearch="Douala"
        session.positions[Desk.PEOPLE]=Triple(2,"","")
        val mounted=mutableStateOf(true)
        ui.setContent{
            if(mounted.value)DeskContent(session,DeskLanguage(true),Desk.PEOPLE,{},{})
        }
        visible("ready"+Desk.PEOPLE.route)
        assertTrue(gateway.source.requests.any{it.endsWith("?nativePage=2&search=Douala")})
        ui.runOnIdle{mounted.value=false}
        ui.waitForIdle()
        assertEquals("Douala",session.appliedPeopleSearch)
        session.close()
        assertTrue(session.appliedPeopleSearch.isEmpty())
        assertTrue(session.positions.isEmpty())
    }

    @Test fun candidate()=verify("talent",false)
    @Test fun employer()=verify("recruiter",true)
    @Test fun administration()=verify("admin",false)
    @Test fun partners()=verify("partner",true)
    private fun verify(role:String,en:Boolean){
        val network=Network(role)
        val session=JoblySession(network)
        runBlocking{session.login("fixture","local")}
        val selected=mutableStateOf<Desk?>(null)
        val t=DeskLanguage(en)
        ui.setContent {
            AlphaDesignTheme(if(en)"dark" else "light",motion=false){
                Surface(Modifier.fillMaxSize()){
                    selected.value?.let{tab->
                        key(tab){DeskContent(session,t,tab,{},{error("Unexpected expiration")})}
                    }
                }
            }
        }
        for(tab in Desk.allowed(role).drop(1).filter{it.api.isNotBlank()}){
            val id=routeID.getValue(tab.route)+"-"+role
            println("STATE_BEGIN "+id)
            ui.runOnIdle{
                network.gate=CompletableDeferred()
                network.attempt=0
                network.target=tab
                network.source.tab=tab
                selected.value=tab
            }
            visible("loading"+tab.route)
            ui.onNodeWithTag("retry"+tab.route).assertDoesNotExist()
            ui.onNodeWithText(t("Chargement…","Loading…"),useUnmergedTree=true).assertExists()
            saveFrame016(id+"-loading")
            ui.runOnIdle{network.gate.complete(Unit)}
            visible("offline"+tab.route)
            ui.onNodeWithTag("retry"+tab.route).assertHasClickAction().assertHeightIsAtLeast(48.dp)
            saveFrame016(id+"-offline")
            ui.onNodeWithTag("retry"+tab.route).performClick()
            visible("error"+tab.route)
            ui.onNodeWithText(t("Service indisponible","Service unavailable"),useUnmergedTree=true).assertExists()
            ui.onNodeWithTag("cached-lists").assertDoesNotExist()
            saveFrame016(id+"-error")
            ui.onNodeWithTag("retry"+tab.route).performClick()
            visible("ready"+tab.route)
            ui.onNodeWithTag("error"+tab.route).assertDoesNotExist()
            assertTrue(network.attempt>=3)
            val empty=ui.onAllNodesWithText(t("Aucun résultat.","No results."),useUnmergedTree=true).fetchSemanticsNodes().isNotEmpty()
            if(empty)saveFrame016(id+"-empty")
            println("STATE_PASS "+id+" resumed empty="+empty)
        }
        ui.runOnIdle{session.close()}
    }
}
