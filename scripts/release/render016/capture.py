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
    val raw=checkNotNull(dev.uiAutomation.takeScreenshot())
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
