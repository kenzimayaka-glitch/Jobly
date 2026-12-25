package com.jobly.android

import android.accessibilityservice.AccessibilityServiceInfo
import android.os.Bundle
import android.util.Log
import android.view.MotionEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionOnScreen
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import kotlin.math.roundToInt

// No UiAutomation or accessibility proxy. All touch input comes from the AVD.
class TalkBackSurface:ComponentActivity(){
    override fun dispatchGenericMotionEvent(ev:MotionEvent):Boolean {
        if(ev.actionMasked==MotionEvent.ACTION_HOVER_ENTER)Log.i("JoblyTB","HOVER_ENTER")
        return super.dispatchGenericMotionEvent(ev)
    }
    override fun dispatchTouchEvent(ev:MotionEvent):Boolean {
        if(ev.actionMasked==MotionEvent.ACTION_DOWN)Log.i("JoblyTB","DIRECT_TOUCH")
        return super.dispatchTouchEvent(ev)
    }
    override fun onCreate(state:Bundle?){
        super.onCreate(state)
        val lang=if(intent.getStringExtra("lang")=="fr")"fr" else "en"
        val manager=getSystemService(AccessibilityManager::class.java)
        setContent {
            val density=LocalDensity.current
            val view=LocalView.current
            LaunchedEffect(view){
                var last=""
                for(sample in 1..600){
                    val node=view.accessibilityNodeProvider?.findFocus(AccessibilityNodeInfo.FOCUS_ACCESSIBILITY)
                    if(node!=null){
                        val bounds=android.graphics.Rect()
                        node.getBoundsInScreen(bounds)
                        val position="${bounds.centerX()} ${bounds.centerY()}"
                        if(last!=position)Log.i("JoblyTB","FOCUS "+position)
                        last=position
                    }
                    delay(150)
                }
            }
            LaunchedEffect(lang){
                for(attempt in 1..90){
                    val active=manager.getEnabledAccessibilityServiceList(AccessibilityServiceInfo.FEEDBACK_ALL_MASK)
                        .any{it.resolveInfo.serviceInfo.packageName=="com.android.talkback" &&
                            it.resolveInfo.serviceInfo.name=="com.google.android.marvin.talkback.TalkBackService"}
                    if(active && manager.isTouchExplorationEnabled && window.decorView.hasWindowFocus()){
                        Log.i("JoblyTB","READY "+lang)
                        break
                    }
                    delay(250)
                }
            }
            AlphaDesignTheme("light",motion=true){
                Box(Modifier.fillMaxSize().safeDrawingPadding(),contentAlignment=Alignment.Center){
                    NativeTalentHomeScreen(NativeTalentHomeData(firstName="QA",offers=5,applications=2,completion=87),
                        lang,{route->if(route=="/candidatures")Log.i("JoblyTB","OPENED "+lang)}, {}, {},
                        modifier=Modifier.size(360.dp,640.dp).onGloballyPositioned{layout->
                            val start=layout.positionOnScreen()
                            val margin=with(density){12.dp.toPx()}
                            fun x(tab:Int)=(start.x+margin+(layout.size.width-2*margin)*(tab+.5f)/5f).roundToInt()
                            val y=(start.y+layout.size.height-with(density){44.dp.toPx()}).roundToInt()
                            Log.i("JoblyTB","TARGETS "+lang+" "+x(1)+" "+x(4)+" "+x(3)+" "+y)
                        })
                }
            }
        }
    }
}
