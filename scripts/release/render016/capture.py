"""Instrument only the disposable Android test source set. No production data."""
from pathlib import Path
import re
base=Path("apps/android/app/src/androidTest/java/com/jobly/android")
refs=Path('docs/design/JOBLY-117-QA-20261224.md').read_text()
routes=dict(re.findall(r'^\| (J-\d+) \| \x60([^\x60]+)\x60',refs,re.M))
assert len(routes)==117
(base/"Evidence016.kt").write_text("""package com.jobly.android
import androidx.test.platform.app.InstrumentationRegistry
internal val routeID=mapOf(
"""+",\n".join('"'+route+'" to "'+i+'"' for i,route in routes.items())+"""
)
internal fun saveFrame016(key:String){
    val dev=InstrumentationRegistry.getInstrumentation()
    android.os.SystemClock.sleep(230)
    // Read the test activity's own window, not another process layered over it.
    // The three workspace dialogs live in separate windows, so use the display for them.
    val raw=if(key.take(5) in listOf("J-060","J-065","J-086")){
        checkNotNull(dev.uiAutomation.takeScreenshot())
    }else {
        val ready=java.util.concurrent.CountDownLatch(1)
        var image:android.graphics.Bitmap?=null
        var result=-1
        dev.runOnMainSync{
            val activity=androidx.test.runner.lifecycle.ActivityLifecycleMonitorRegistry.getInstance()
                .getActivitiesInStage(androidx.test.runner.lifecycle.Stage.RESUMED).first()
            val view=activity.window.decorView
            val pixels=android.graphics.Bitmap.createBitmap(view.width,view.height,android.graphics.Bitmap.Config.ARGB_8888)
            image=pixels
            android.view.PixelCopy.request(activity.window,pixels,{code->result=code;ready.countDown()},android.os.Handler(android.os.Looper.getMainLooper()))
        }
        check(ready.await(5,java.util.concurrent.TimeUnit.SECONDS)&&result==android.view.PixelCopy.SUCCESS)
        checkNotNull(image)
    }
    val image=android.graphics.Bitmap.createScaledBitmap(raw,630,raw.height*630/raw.width,true)
    val dir=java.io.File(dev.targetContext.filesDir,"screens016").apply{mkdirs()}
    java.io.File(dir,key+".jpg").outputStream().use{check(image.compress(android.graphics.Bitmap.CompressFormat.JPEG,92,it))}
    image.recycle()
    if(raw!==image)raw.recycle()
}
""")
p=base/'DeskRenderTest.kt'
s=p.read_text().replace('                    if(tab==home)DeskHome','''                    androidx.compose.material3.Surface(Modifier.fillMaxSize()){
                    Column(Modifier.safeDrawingPadding()){
                    androidx.compose.material3.Text(t.name(tab),Modifier.padding(16.dp),style=androidx.compose.material3.MaterialTheme.typography.headlineSmall)
                    if(tab==home)DeskHome''').replace('error("Unexpected session expiry")})','error("Unexpected session expiry")})\\n                    }}'.replace("\\n","\n"))
s=s.replace('            println("JOBLY_COMPOSE_FIXTURE', '''            ui.waitForIdle()
            saveFrame016(routeID.getValue(tab.route)+"-"+role+if(en)"-en" else "-fr")
            println("JOBLY_COMPOSE_FIXTURE''')
p.write_text(s)
for name in ('JoblyEntrySurfaceTest','RoleFileDoorsTest','TalentFileDoorsTest'):
    p=base/(name+'.kt')
    s=p.read_text()
    p.write_text(re.sub(r'class '+name+r'\s*\{','class '+name+''' {
    @get:org.junit.Rule val evidenceName=org.junit.rules.TestName()
    @org.junit.After fun recordState(){
        val id=evidenceName.methodName.take(4)
        if(id !in listOf("j026","j028","j081")){
            ui.waitForIdle()
            saveFrame016("J-"+id.drop(1)+"-flow")
        }
    }
''',s))
p=base/"Identity015Test.kt"
s=p.read_text().replace('capture("otp")','capture("otp"); saveFrame016("J-026-otp")').replace('capture("profile")','capture("profile"); saveFrame016("J-081-profile")')
p.write_text(s.rstrip()[:-1]+'''
    @Test fun verifiedRecovery(){
        val fake=object:NativeRecoveryGateway{
            override suspend fun request(payload:JSONObject)=NativeRecoveryReply(200,JSONObject().put("message","ok").put("verified",true))
            override fun clear(){}
        }
        ui.setContent{AlphaDesignTheme("light"){NativeRecoveryScreen(fake,false,{},{})}}
        ui.onNodeWithTag("recovery-email").performScrollTo().performTextInput("demo@example.org")
        ui.onNodeWithTag("recovery-submit-request").performScrollTo().performClick()
        ui.waitUntil(12000){ui.onAllNodesWithTag("recovery-code").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithTag("recovery-code").performScrollTo().performTextInput("123456")
        ui.onNodeWithTag("recovery-submit-verify").performScrollTo().performClick()
        ui.waitUntil(12000){ui.onAllNodesWithTag("recovery-password").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithTag("recovery-password").performScrollTo()
        saveFrame016("J-028-reset")
    }
}
''')

# Capture the surface under test before assertions take the user back.
p=base/'JoblyEntrySurfaceTest.kt'
s=p.read_text()
s=s.replace('    @org.junit.After fun recordState(){','''    private var recorded=false
    private fun captureHere(){
        ui.waitForIdle()
        saveFrame016("J-"+evidenceName.methodName.substring(1,4)+"-flow")
        recorded=true
    }
    @org.junit.After fun recordState(){
        if(recorded)return''')
for mark in ['ui.onNodeWithText("← Back to JOBLY")','ui.onNodeWithTag("native-signup-close")','ui.onNodeWithText("Back").performClick()', 'ui.onNodeWithText(label).performClick()', 'ui.onNode(hasSetTextAction()).performScrollTo().performTextReplacement(input)']:
    s=s.replace('        '+mark,'        captureHere()\n        '+mark)
p.write_text(s)
p=base/'DeskRenderTest.kt'
s=p.read_text().replace('        val requests=java.', '''        var tab:Desk?=null
        val requests=java.''').replace('            ui.runOnIdle{state.value=tab to en}', '            ui.runOnIdle{fixture.tab=tab;state.value=tab to en}')
s=s.replace('            return response.put("publicDiscoverable"', '''            val kind=when(tab){
                Desk.FUND,Desk.FOLDERS->"FINANCE"
                Desk.HOUSING,Desk.DEMAND->"HOUSING"
                else->"TRANSPORT"
            }
            if(path==Desk.PROVIDER.api)return JSONObject().put("provider",JSONObject().put("legalName","Demo").put("providerType",kind).put("status","ACTIVE").put("kycStatus","VERIFIED"))
            if(tab in listOf(Desk.FUND,Desk.FOLDERS,Desk.DEMAND,Desk.HOUSING,Desk.TRIPS,Desk.CHECKS,Desk.STATS)){
                for(k in listOf("assignments","services","rows"))response.put(k,org.json.JSONArray())
                response.put("pagination",JSONObject().put("page",1).put("hasNext",false).put("hasPrevious",false))
            }
            if(tab==Desk.ATS)response.put("applications",org.json.JSONArray().put(JSONObject().put("id","demo").put("candidateName","Alex").put("status","SUBMITTED").put("jobTitle","Analyste")).put(JSONObject().put("id","demo2").put("candidateName","Camille").put("status","INTERVIEW").put("jobTitle","Analyste")))
            if(tab==Desk.CAREER)response.put("roadmap",org.json.JSONArray().put(JSONObject().put("title","Portfolio").put("action","CV")).put(JSONObject().put("title","Formation").put("action","SQL")))
            return response.put("publicDiscoverable"''')
# Only instrumented fixtures are expanded. Do not change the normal regression suite.
for original, expanded in [
    ("mutableStateOf(home to false)", "mutableStateOf(Triple(home,false,false))"),
    ("val (tab,english)=state.value", "val (tab,english,dark)=state.value"),
    ('AlphaDesignTheme(if(english)"dark" else "light",motion=false)', 'AlphaDesignTheme(if(dark)"dark" else "light",motion=false)'),
    ("key(tab,english){", "key(tab,english,dark){"),
    ("for(en in listOf(false,true))for(tab in tabs){",
     "for(en in listOf(false,true))for(dark in listOf(false,true))for(tab in tabs){"),
    ("fixture.tab=tab;state.value=tab to en", "fixture.tab=tab;state.value=Triple(tab,en,dark)"),
    ('+role+if(en)"-en" else "-fr"', '+role+"-"+variant'),
    ('+if(en)"en-dark" else "fr-light"', '+variant'),
    ("saveFrame016(routeID.getValue(tab.route)",
     'val variant=(if(en)"en" else "fr")+(if(dark)"-dark" else "-light")\n            saveFrame016(routeID.getValue(tab.route)'),
]:
    if s.count(original) != 1:
        raise ValueError("DeskRenderTest: incompatible fixture for language/theme coverage")
    s=s.replace(original, expanded)
p.write_text(s)
p=base/'Identity015Test.kt'
p.write_text(p.read_text().rstrip()[:-1]+'''
    @Test fun talentDashboard(){
        val events=mutableListOf<String>()
        ui.setContent{
            AlphaDesignTheme("dark",motion=false){
                androidx.compose.material3.Surface(Modifier.fillMaxSize()){
                    NativeTalentHomeScreen(NativeTalentHomeData(firstName="Sam", offers=3, applications=1,completion=87,
                        recommendations=listOf(NativeTalentOffer("job01","recruiter","Analyste","Atelier","Douala",93))),
                        "fr",{events.add(it)},{},{},modifier=Modifier.safeDrawingPadding(),motion=false)
                }
            }
        }
        ui.onNodeWithTag("talent-explore").assertExists()
        saveFrame016(routeID.getValue(Desk.HOME.route)+"-talent-main")
        ui.onNodeWithTag("talent-explore").performScrollTo().performClick()
        ui.runOnIdle{assertEquals(listOf("/jobs"),events)}
    }
}
''')

for name in ['RoleFileDoorsTest','TalentFileDoorsTest']:
    p=base/(name+'.kt')
    s=p.read_text().replace('package com.jobly.android','package com.jobly.android\nimport androidx.compose.foundation.layout.safeDrawingPadding')
    s=s.replace('Column(Modifier.fillMaxSize().verticalScroll','Column(Modifier.fillMaxSize().safeDrawingPadding().verticalScroll').replace('Column(Modifier.verticalScroll','Column(Modifier.safeDrawingPadding().verticalScroll')
    s=s.replace('        ui.runOnIdle{row.value=JSONObject()', '        saveFrame016("J-"+evidenceName.methodName.substring(1,4)+"-detail")\n        ui.runOnIdle{row.value=JSONObject()')
    p.write_text(s)
