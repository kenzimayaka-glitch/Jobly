package com.jobly.android

import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.input.*
import androidx.compose.ui.unit.dp
import androidx.core.view.WindowCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner

// Only presentation choices cross session boundaries. Never persist input or consent.
internal class IdentityAppearance(context:Context) {
    private val prefs=context.applicationContext.getSharedPreferences("jobly_display",Context.MODE_PRIVATE)
    var mode by mutableStateOf(prefs.getString("theme","system")?:"system")
        private set
    var locale by mutableStateOf(prefs.getString("lang",if(prefs.getBoolean("en",false))"en" else "fr")?:"fr")
        private set
    val initialEnglish get()=locale=="en"
    var profile by mutableStateOf(prefs.getString("profile","talent")?:"talent")
        private set
    fun selectProfile(key:String){
        require(key in setOf("talent","recruiter"))
        profile=key;prefs.edit().putString("profile",key).apply()
    }
    fun choose(key:String){
        require(key in setOf("fr","en","ar"))
        locale=key
        prefs.edit().putString("lang",key).putBoolean("en",key=="en").apply()
    }
    fun language(en:Boolean){choose(if(en)"en" else "fr")}
    fun flip(dark:Boolean){
        mode=if(dark)"light" else "dark"
        prefs.edit().putString("theme",mode).apply()
    }
    fun next(){
        mode=when(mode){"system"->"light";"light"->"dark";else->"system"}
        prefs.edit().putString("theme",mode).apply()
    }
}
internal val LocalAppearance=staticCompositionLocalOf<IdentityAppearance?>{null}

@Composable internal fun ThemeChoice(t:DeskLanguage,enabled:Boolean){
    val display=LocalAppearance.current?:return
    val current=when(display.mode){"light"->t("Clair","Light");"dark"->t("Sombre","Dark");else->t("Système","System")}
    val description=t("Changer de thème","Change theme")
    IconButton(onClick=display::next,enabled=enabled,modifier=Modifier.size(48.dp).testTag("identity-theme")
        .semantics{contentDescription=description;stateDescription=current}){
        val ink=LocalContentColor.current
        Canvas(Modifier.size(22.dp)){
            drawCircle(ink,size.width*.43f,style=Stroke(2.dp.toPx()))
            drawArc(ink,90f,180f,true,topLeft=Offset(size.width*.07f,size.height*.07f),size=size*.86f)
        }
    }
}

@Composable internal fun IdentitySecret(value:String,change:(String)->Unit,modifier:Modifier,
    enabled:Boolean,label:String,t:DeskLanguage,tag:String,code:Boolean=false,invalid:Boolean=false,
    options:KeyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Password),
    actions:KeyboardActions=KeyboardActions.Default){
    val owner=LocalLifecycleOwner.current
    var shown by remember(enabled,owner,tag){mutableStateOf(false)}
    DisposableEffect(owner,enabled,tag){
        val observer=LifecycleEventObserver{_,event->if(event==Lifecycle.Event.ON_PAUSE)shown=false}
        owner.lifecycle.addObserver(observer)
        onDispose{owner.lifecycle.removeObserver(observer)}
    }
    val visible=enabled && shown
    val description=if(t.arabic) (if(visible)"إخفاء" else "إظهار")+(if(code)" الرمز" else " كلمة المرور") else when {
        code && visible->t("Masquer le code","Hide code")
        code->t("Afficher le code","Show code")
        visible->t("Masquer le mot de passe","Hide password")
        else->t("Afficher le mot de passe","Show password")
    }
    OutlinedTextField(value,{if(it.isEmpty())shown=false;change(it)},modifier.testTag(tag),enabled=enabled,
        shape=androidx.compose.foundation.shape.RoundedCornerShape(14.dp),label={Text(label)},singleLine=true,isError=invalid,keyboardOptions=options,keyboardActions=actions,
        visualTransformation=if(visible)VisualTransformation.None else PasswordVisualTransformation(),
        trailingIcon={
            IconButton(onClick={shown=!shown},enabled=enabled,modifier=Modifier.size(48.dp)
                .testTag(tag+"-visibility").semantics{contentDescription=description}){
                val ink=LocalContentColor.current
                Canvas(Modifier.size(24.dp)){
                    val w=size.width
                    val eye=Path().apply{
                        moveTo(.06f*w,.5f*w)
                        quadraticTo(.5f*w,-.08f*w,.94f*w,.5f*w)
                        quadraticTo(.5f*w,1.08f*w,.06f*w,.5f*w)
                        close()
                    }
                    drawPath(eye,ink,style=Stroke(1.7.dp.toPx()))
                    drawCircle(ink,w*.13f)
                    if(!visible)drawLine(ink,Offset(.12f*w,.12f*w),Offset(.88f*w,.88f*w),2.dp.toPx())
                }
            }
        })
}

@Composable internal fun RemaskWhenPaused(hide:()->Unit) {
    val owner=LocalLifecycleOwner.current
    val current by rememberUpdatedState(hide)
    DisposableEffect(owner){
        val observer=LifecycleEventObserver{_,event->if(event==Lifecycle.Event.ON_PAUSE)current()}
        owner.lifecycle.addObserver(observer)
        onDispose{owner.lifecycle.removeObserver(observer)}
    }
}

@Composable internal fun JoblyBarContrast(photo:Boolean,dark:Boolean){
    val view=LocalView.current
    val context=LocalContext.current
    val activity=remember(context){generateSequence<Context>(context){(it as? ContextWrapper)?.baseContext}.filterIsInstance<Activity>().firstOrNull()}?:return
    val controller=remember(activity,view){WindowCompat.getInsetsController(activity.window,view)}
    DisposableEffect(controller,photo,dark){
        val top=controller.isAppearanceLightStatusBars
        val bottom=controller.isAppearanceLightNavigationBars
        controller.isAppearanceLightStatusBars=!photo && !dark
        controller.isAppearanceLightNavigationBars=!dark
        onDispose{
            controller.isAppearanceLightStatusBars=top
            controller.isAppearanceLightNavigationBars=bottom
        }
    }
}
