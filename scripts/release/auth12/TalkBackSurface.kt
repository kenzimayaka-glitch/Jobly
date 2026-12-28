package com.jobly.android
import android.os.Bundle
import android.util.Log
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalView
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import kotlinx.coroutines.delay

class TalkBackSurface:ComponentActivity(){
  override fun onCreate(state:Bundle?){
    super.onCreate(state)
    check(!BuildConfig.JOBLY_PRODUCTION_ORIGIN)
    enableEdgeToEdge()
    val lang=intent.getStringExtra("lang")?:"fr"
    val p=IdentityAppearance(this)
    p.choose(lang)
    setContent{
        val v=LocalView.current
        LaunchedEffect(Unit){
            delay(2000)
            Log.i("JoblyTB","READY "+lang)
            while(true){
               val bottom=ViewCompat.getRootWindowInsets(v)?.getInsets(WindowInsetsCompat.Type.ime())?.bottom?:0
               Log.i("JoblyInsets","IME "+bottom)
               delay(300)
            }
        }
        CompositionLocalProvider(LocalAppearance provides p){AlphaDesignTheme(p.mode){JoblyDesk(onExit={finish()})}}
    }
  }
}
