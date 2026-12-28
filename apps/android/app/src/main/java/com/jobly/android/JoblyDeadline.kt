package com.jobly.android

import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import kotlinx.coroutines.delay

/** Re-evaluate after sleep even if the uptime-based delay has not fired. */
@Composable internal fun JoblySession.deadlineClosed(limit:Long?,t:DeskLanguage):Boolean {
    if(limit==null)return false
    val clock=serverTime
    val owner=LocalLifecycleOwner.current
    var remaining by remember(clock,owner,limit){mutableStateOf(clock.remaining(limit)?.let{it>0})}
    var resumed by remember(owner){mutableStateOf(owner.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED))}
    DisposableEffect(owner,clock,limit){
        val listener=LifecycleEventObserver{_,_->
            resumed=owner.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)
            remaining=clock.remaining(limit)?.let{it>0}
        }
        owner.lifecycle.addObserver(listener)
        onDispose{owner.lifecycle.removeObserver(listener)}
    }
    LaunchedEffect(clock,limit,resumed){
        while(resumed){
            val left=clock.remaining(limit)
            remaining=left?.let{it>0}
            if(left==0L)break
            delay(minOf(left?:1000L,1000L))
        }
    }
    if(remaining==null)Text(t("Heure du serveur indisponible. Actualisez la page.","Server time unavailable. Refresh this page."))
    return remaining!=true || !clock.before(limit)
}
