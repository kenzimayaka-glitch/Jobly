package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.net.UnknownHostException

/** No device credentials or network. Only synthetic replies can reach these components. */
class JoblyPendingStatesTest {
    @get:Rule val ui=createComposeRule()
    private val t=DeskLanguage(true)
    private val denied=t.error(JoblyFailure(403))
    private val offline=t.error(UnknownHostException())
    private val expired:()->Unit={error("Unexpected expiry")}
    private val blocked:(Desk)->Unit={error("Unexpected navigation")}
    private fun session(role:String="admin",answer:suspend (String,String,JSONObject?)->JSONObject):JoblySession {
        val transport=object:JoblyTransport{
            override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
                if(path=="/auth/username/login")return JSONObject().put("access_token","sample")
                assertEquals("sample",bearer)
                if(path=="/me")return JSONObject().put("user",JSONObject().put("role",role).put("authUserId","sample-user"))
                return answer(path,method,body)
            }
        }
        return runBlocking { JoblySession(transport).also{it.login("sample","local")} }
    }
    private fun show(scroll:Boolean=true,content:@Composable ()->Unit){
        ui.setContent{
            AlphaDesignTheme("dark",motion=false){
                Surface(Modifier.fillMaxSize()){
                    if(scroll)Column(Modifier.safeDrawingPadding().verticalScroll(rememberScrollState())){content()}
                    else content()
                }
            }
        }
    }
    private fun visible(label:String):SemanticsNodeInteraction {
        ui.waitUntil(10000){ui.onAllNodesWithText(label).fetchSemanticsNodes().isNotEmpty()}
        return ui.onNodeWithText(label).assertIsDisplayed()
    }
    private fun tap(label:String){visible(label).performClick()}
    private fun capture(name:String,label:String){
        visible(label)
        ui.waitForIdle()
        saveFrame016(name)
    }
    private val gate=kotlinx.coroutines.CompletableDeferred<Unit>()
    private fun pending(id:String){
        val matcher=SemanticsMatcher.keyIsDefined(androidx.compose.ui.semantics.SemanticsProperties.ProgressBarRangeInfo)
        ui.waitUntil(12000){ui.onAllNodes(matcher).fetchSemanticsNodes().isNotEmpty()}
        ui.onAllNodes(matcher)[0].assertIsDisplayed()
        saveFrame016("J-$id-busy")
        gate.complete(Unit)
    }
    @Test fun account(){
        val session=session{path,method,_->
            assertEquals("GET",method)
            assertEquals("/admin/accounts/ac1",path)
            gate.await()
            throw JoblyFailure(404)
        }
        val row=JSONObject().put("id","ac1")
        show{ManagedAccount(t,session,row,expired)}
        pending("003")
        capture("J-003-absent",t.error(JoblyFailure(404)))
    }
    @Test fun reindex(){
        val session=session{_,method,_->
            assertEquals("POST",method)
            gate.await()
            JSONObject("""{"ok":true,"mode":"reprocess-all","offset":0,"nextOffset":0,"hasMore":false,"processed":0,"updated":0,"skipped":0,"deactivated":0}""")
        }
        val action="Reindex up to 10 jobs from 0"
        show{DirectTools(Desk.INDEX,JSONObject(),t,session,blocked,expired)}
        tap(action);tap("Confirm")
        pending("011")
        ui.waitUntil(12000){ui.onAllNodesWithText("Processed /",substring=true).fetchSemanticsNodes().isNotEmpty()}
        visible(action).assertIsNotEnabled()
        saveFrame016("J-011-zero")
    }
    @Test fun j014InvalidDeniedOfflineAndExplicitResubmit(){
        var calls=0
        val session=session{path,method,body->
            assertEquals("POST",method)
            assertEquals("/admin/partners/create",path)
            assertEquals("DLA",body?.field("city"))
            assertEquals("qa307",body?.field("userId"))
            assertEquals("FINANCE",body?.field("type"))
            gate.await()
            when(++calls){
                1->throw JoblyFailure(403)
                2->throw UnknownHostException()
                else->JSONObject("""{"code":"QA307","partner":{"code":"QA307","partnerUserId":"qa307","type":"FINANCE"}}""")
            }
        }
        show(false){DeskContent(session,t,Desk.CREATE_PARTNER,blocked,expired)}
        val action="Create partner"
        visible(action).assertIsNotEnabled()
        val fields=ui.onAllNodes(hasSetTextAction())
        fields[0].performTextReplacement("dla")
        fields[1].performTextReplacement("bad/id")
        visible(action).assertIsNotEnabled()
        fields[1].performTextReplacement("qa307")
        tap(action);tap("Cancel")
        ui.runOnIdle{assertEquals(0,calls)}
        tap(action);tap("Confirm")
        visible(action).assertIsNotEnabled()
        pending("014")
        capture("J-014-after-wait","Unconfirmed. Check before retrying. "+denied)
        assertEquals(1,calls)
    }
    @Test fun j018NoOptimisticDisableOnFailure(){
        var writes=0
        val session=session{path,method,body->
            assertEquals("/admin/workspaces",path)
            if(method=="GET"){
                JSONObject("""{"workspaces":[{"code":"QA307","label":"Sample workspace","enabled":${writes<4}}]}""")
            }else{
                assertEquals("DELETE",method)
                assertEquals("QA307",body?.field("code"))
                gate.await()
            when(++writes){
                    1->throw JoblyFailure(403)
                    2->throw UnknownHostException()
                    3->JSONObject("""{"workspace":{"code":"QA307","enabled":true}}""")
                    else->JSONObject("""{"workspace":{"code":"QA307","enabled":false}}""")
                }
            }
        }
        show(false){DeskContent(session,t,Desk.SPACES,blocked,expired)}
        tap("Sample workspace")
        tap("Disable");tap("Cancel")
        ui.runOnIdle{assertEquals(0,writes)}
        tap("Disable");tap("Confirm")
        pending("018")
    }
}
