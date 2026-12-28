package com.jobly.android

import android.content.Intent
import android.provider.Settings
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.*
import androidx.compose.ui.semantics.*
import androidx.compose.ui.semantics.error as semanticError
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.*
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.*
import androidx.lifecycle.*
import androidx.lifecycle.compose.LocalLifecycleOwner
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import org.json.JSONObject

internal fun androidAccessibility(ctx:android.content.Context){
    runCatching{ctx.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))}
        .onFailure{android.widget.Toast.makeText(ctx,"Android · TalkBack",android.widget.Toast.LENGTH_LONG).show()}
}
internal fun authLabel(lang:String,fr:String,en:String,ar:String)=when(lang){"en"->en;"ar"->ar;else->fr}
internal val LocalEntryWide=staticCompositionLocalOf{false}
internal val frost=Color(0xff101c34)
@Composable internal fun EntrySheet(lang:String,language:(String)->Unit,signup:Boolean=false,recoveryPage:Int?=null,motion:Boolean=authMotion(),content:@Composable ColumnScope.()->Unit){
    val appearance=LocalAppearance.current
    val dark=alphaDark(appearance?.mode?:"system")
    val ctx=LocalContext.current
    val turn=formTurn(recoveryPage ?: if(signup)1 else 0,motion)
    val page=if(dark)frost else Color.White
    val ink=if(dark)Color.White else Color.Black
    val action=if(dark)AlphaDesign.Canary else frost
    val red=if(dark)Color(0xffff8a89) else Color(0xffb31b26)
    val focus=LocalFocusManager.current
    val keyboard=LocalSoftwareKeyboardController.current
    val ime=WindowInsets.ime.getBottom(LocalDensity.current)>0
    BackHandler(ime){keyboard?.hide();focus.clearFocus(force=true)}
    JoblyBarContrast(true,dark)
    CompositionLocalProvider(LocalLayoutDirection provides if(lang=="ar") LayoutDirection.Rtl else LayoutDirection.Ltr,
        LocalContentColor provides ink){
        MaterialTheme(colorScheme=MaterialTheme.colorScheme.copy(surface=page,onSurface=ink,
            primary=action,onSurfaceVariant=ink,error=red,outline=ink.copy(alpha=.42f))){
            BoxWithConstraints(Modifier.fillMaxSize().background(page).then(Modifier.background(androidx.compose.ui.graphics.Brush.verticalGradient(listOf(frost,page),startY=0f,endY=with(LocalDensity.current){56.dp.toPx()}))).safeDrawingPadding().imePadding()){
                val large=LocalDensity.current.fontScale>1.18f
                val wide=maxWidth>maxHeight && maxWidth>=560.dp && (LocalConfiguration.current.orientation==android.content.res.Configuration.ORIENTATION_LANDSCAPE || !ime)
                val available=maxHeight
                val formWidth=(maxWidth*.61f).coerceAtMost(480.dp)
                val compact=maxHeight<645.dp
                val scroll=key(recoveryPage){rememberScrollState()}
                val hero:@Composable (Modifier)->Unit={m->
                    NativeAuthHero(motion,m,compact=compact,language=lang,extend=true,
                        onLanguage=language,onToggleTheme={appearance?.flip(dark)},onAccessibility={androidAccessibility(ctx)},turn=turn)
                }
                val form:@Composable (Modifier)->Unit={m->
                    CompositionLocalProvider(LocalEntryWide provides (wide && !large)){
                    val viewKey=listOf(maxWidth,maxHeight,LocalDensity.current.fontScale)
                    val secondary=signup || recoveryPage!=null
                    val anchor=if(!wide && !ime && secondary && turn.flow.viewport==viewKey) turn.flow.loginHeight else 0
                    val frame=if(wide || ime) m else if(!secondary) m.onSizeChanged { measured ->
                        turn.flow.viewport=viewKey
                        turn.flow.loginHeight=measured.height
                    } else if(anchor>0) m.height(with(LocalDensity.current){anchor.toDp()}) else m
                    Column(frame.clip(RoundedCornerShape(topStart=24.dp,topEnd=24.dp)).background(page)
                        .testTag("auth-sheet").liquidPanel(turn).verticalScroll(scroll).padding(horizontal=if(wide)12.dp else 18.dp,vertical=if(wide)2.dp else 8.dp),
                        horizontalAlignment=Alignment.CenterHorizontally,
                        verticalArrangement=Arrangement.spacedBy(if(wide)0.dp else if(compact)2.dp else 4.dp, if(recoveryPage==null) Alignment.Bottom else Alignment.CenterVertically)){
                        content()
                    }
                    }
                }
                if(wide){
                    Row(Modifier.fillMaxSize(),verticalAlignment=Alignment.CenterVertically){
                        hero(Modifier.weight(1f).fillMaxHeight())
                        form(Modifier.width(formWidth))
                    }
                }else{
                    Column(Modifier.fillMaxSize(),horizontalAlignment=Alignment.CenterHorizontally,
                        verticalArrangement=Arrangement.spacedBy((-16).dp)){
                        val room=if(ime)0.dp else if(large)104.dp else 134.dp
                        hero(Modifier.fillMaxWidth().weight(1f))
                        form(Modifier.widthIn(max=520.dp).fillMaxWidth().heightIn(max=(available-room).coerceAtLeast(48.dp)))
                    }
                }
            }
        }
    }
}

@Composable internal fun EntryTitle(label:String){
    Text(label,Modifier.fillMaxWidth().semantics{heading()},fontSize=23.sp,lineHeight=29.sp,fontWeight=FontWeight.Bold)
}
@Composable internal fun authCtaColors(accent:Color=authAccent(LocalAppearance.current?.profile!="recruiter")) =
    ButtonDefaults.buttonColors(containerColor=accent,contentColor=frost,
        disabledContainerColor=accent.copy(alpha=.65f),disabledContentColor=frost)

@Composable internal fun EntryButton(label:String,tag:String,enabled:Boolean,busy:Boolean,accent:Color=AlphaDesign.Canary,click:()->Unit){
    Button(enabled=enabled,onClick=click,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag(tag),
        shape=RoundedCornerShape(15.dp),colors=authCtaColors(accent)){
        if(busy)CircularProgressIndicator(Modifier.size(19.dp),color=frost,strokeWidth=2.dp) else Text(label,fontWeight=FontWeight.Bold)
    }
}

@Composable internal fun EntryLogin(session:JoblySession, t:DeskLanguage, lang:String, language:(String)->Unit,
    access:String, initialError:String, navigate:(String)->Unit,success:suspend ()->Unit){
    fun l(fr:String,en:String,ar:String)=authLabel(lang,fr,en,ar)
    val ctx=LocalContext.current
    val appearance=LocalAppearance.current
    var profile by remember{mutableStateOf(appearance?.profile?:"talent")}
    var login by remember{mutableStateOf("")}
    var secret by remember{mutableStateOf("")}
    var keep by remember{mutableStateOf(false)}
    var busy by remember{mutableStateOf(false)}
    var issue by remember{mutableStateOf(initialError)}
    var pendingTerms by remember{mutableStateOf(false)}
    var document by remember{mutableStateOf(false)}
    var setup by remember{mutableStateOf(false)}
    val scope=rememberCoroutineScope()
    val focus=LocalFocusManager.current
    val keyboard=LocalSoftwareKeyboardController.current
    fun rejected(e:Exception){
        if(e is CancellationException)throw e
        session.close()
        pendingTerms=false
        issue=if(lang!="ar") t.error(e) else if(e is JoblyFailure && e.status in setOf(401,403)) "تعذر تسجيل الدخول. تحقق من بياناتك." else "تعذر الاتصال. حاول مجدداً."
        busy=false
    }
    fun ready(){secret="";pendingTerms=true;busy=false}
    fun submit(google:Boolean){
        if(busy)return
        keyboard?.hide();focus.clearFocus(force=true)
        busy=true;issue=""
        scope.launch{
            try{
                if(google)session.startGoogle(ctx,access,keep)
                else{session.passwordLogin(ctx,login.trim(),secret,access,keep);ready()}
            }catch(e:Exception){rejected(e)}
        }
    }
    val owner=LocalLifecycleOwner.current
    DisposableEffect(owner,session){
        var cancellation:kotlinx.coroutines.Job?=null
        val observer=LifecycleEventObserver{_,event->
            if(event==Lifecycle.Event.ON_PAUSE)cancellation?.cancel()
            if(event==Lifecycle.Event.ON_RESUME && session.googlePending && !JoblyGoogle.callbackReady){
                // A browser can resume this activity just before Android dispatches the callback.
                // Only defer the cancellation. A valid callback is consumed immediately.
                cancellation?.cancel()
                cancellation=scope.launch {
                    kotlinx.coroutines.delay(1100)
                    if(session.googlePending && !JoblyGoogle.callbackReady) {
                        session.cancelGoogle(ctx);busy=false
                        issue=l("Connexion Google annulée.","Google sign-in cancelled.","تم إلغاء تسجيل الدخول عبر Google.")
                    }
                }
            }
        }
        owner.lifecycle.addObserver(observer)
        onDispose{cancellation?.cancel();owner.lifecycle.removeObserver(observer)}
    }
    LaunchedEffect(session){
        JoblyGoogle.returns.collect{
            busy=true
            try{
                if(session.finishGoogle(ctx))ready() else {setup=true;busy=false}
            }catch(e:Exception){rejected(e)}
        }
    }
    LaunchedEffect(session,access){
        if(access.isEmpty() && !session.googlePending && !JoblyGoogle.callbackReady && initialError.isEmpty()){
            busy=true
            try{if(session.restoreRemembered(ctx))ready()}catch(e:Exception){rejected(e)}finally{busy=false}
        }
    }
    if(setup){
        JoinJobly(t,google=session,profile=profile,onGoogleReady={receipt->
            session.acceptTerms(receipt);success()
        }){session.cancelGoogle(ctx);setup=false}
        return
    }
    if(document){
        BackHandler{document=false}
        NativePublicPage("/legal/terms",{document=false},Modifier.fillMaxSize(),t.english)
        return
    }
    if(pendingTerms){
        fun decline(){
            if(!busy){busy=true;scope.launch{try{session.logout(ctx)}finally{session.close();busy=false;pendingTerms=false}}}
        }
        AlertDialog(onDismissRequest={decline()},title={Text(l("Conditions d’utilisation","Terms of use","شروط الاستخدام"))},
            text={TextButton(onClick={document=true},enabled=!busy,modifier=Modifier.testTag("terms-document")){
                Text(l("Consulter les conditions générales d’utilisation","Read the terms of use","قراءة شروط الاستخدام بالفرنسية"),textDecoration=TextDecoration.Underline)
            }},
            confirmButton={TextButton(modifier=Modifier.testTag("terms-accept"),enabled=!busy,onClick={
                busy=true
                scope.launch{try{session.acceptTerms(TermsReceipt.accepted(t.english));success()}catch(e:Exception){rejected(e)}}
            }){Text(l("J’accepte","I accept","أوافق"))}},
            dismissButton={TextButton(modifier=Modifier.testTag("terms-decline"),enabled=!busy,onClick={decline()}){Text(l("Je refuse","I decline","أرفض"))}})
        return
    }
    EntrySheet(lang,{language(it);issue=""}){
        val landscape=LocalEntryWide.current
        val accent=authAccent(access.isNotEmpty() || profile!="recruiter")
        val title=when(access){"partner"->l("Connexion partenaire","Partner sign-in","دخول الشريك")
            "institution"->l("Connexion établissement","Institution sign-in","دخول المؤسسة")
            else->l("Connexion","Sign in","تسجيل الدخول")}
        if(!landscape || access.isNotEmpty())EntryTitle(title)
        val segments:@Composable (Modifier)->Unit={root->
        if(access.isEmpty())Row(root.selectableGroup().background(LocalContentColor.current.copy(alpha=.07f),RoundedCornerShape(15.dp))){
            listOf("talent","recruiter").forEach{key->
                val active=profile==key
                Box(Modifier.weight(1f).heightIn(min=48.dp).testTag("role-"+key)
                    .selectable(active,enabled=!busy,role=Role.RadioButton,onClick={profile=key;appearance?.selectProfile(key)})
                    .padding(4.dp).background(if(active)accent else Color.Transparent,RoundedCornerShape(12.dp))
                    .padding(vertical=9.dp),contentAlignment=Alignment.Center){
                    Text(if(key=="talent")l("Talent","Talent","موهبة") else l("Recruteur","Recruiter","مسؤول توظيف"),
                        color=if(active)frost else LocalContentColor.current,fontWeight=FontWeight.SemiBold,fontSize=14.sp,lineHeight=20.sp)
                }
            }
        }
        }
        if(landscape && access.isEmpty()){
            Row(verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(8.dp)){
                Text(title,Modifier.semantics{heading()},fontSize=16.sp,fontWeight=FontWeight.Bold)
                segments(Modifier.weight(1f))
            }
        }else segments(Modifier.fillMaxWidth())
        val address:@Composable (Modifier)->Unit={field->
        OutlinedTextField(login,{if(it.length<=254){login=it;issue=""}},field.keepFieldVisible().testTag("desk-user"),
            enabled=!busy,singleLine=true,label={Text(l("Adresse mail","Email address","البريد الإلكتروني"))},shape=RoundedCornerShape(14.dp),
            keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Email,imeAction=ImeAction.Next))
        }
        val password:@Composable (Modifier)->Unit={field->
        IdentitySecret(secret,{secret=it;issue=""},field.keepFieldVisible(),!busy,l("Mot de passe","Password","كلمة المرور"),t,"desk-password",
            options=KeyboardOptions(keyboardType=KeyboardType.Password,imeAction=ImeAction.Done),
            actions=KeyboardActions(onDone={keyboard?.hide();focus.clearFocus(force=true)}))
        }
        if(landscape)Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(8.dp)){
            address(Modifier.weight(1f));password(Modifier.weight(1f))
        }else{address(Modifier.fillMaxWidth());password(Modifier.fillMaxWidth())}
        Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically){
            Row(Modifier.weight(1f).heightIn(min=48.dp).testTag("keep-session").toggleable(keep,!busy,Role.Checkbox){keep=it},
                verticalAlignment=Alignment.CenterVertically){
                Checkbox(keep,onCheckedChange=null,enabled=!busy,modifier=Modifier.padding(end=6.dp))
                Text(l("Rester connecté","Stay signed in","تذكرني"),fontSize=12.sp,lineHeight=16.sp)
            }
            Box(Modifier.weight(1.12f).heightIn(min=48.dp).testTag("native/auth/recovery").clickable(enabled=!busy,role=Role.Button){navigate("/auth/recovery")},contentAlignment=Alignment.CenterEnd){
                Text(l("Mot de passe oublié ?","Forgot password?","نسيت كلمة المرور؟"),fontSize=12.sp,lineHeight=16.sp,fontWeight=FontWeight.SemiBold)
            }
        }
        if(issue.isNotEmpty())Text(issue,Modifier.fillMaxWidth().testTag("login-error").semantics{liveRegion=LiveRegionMode.Polite;semanticError(issue)},color=MaterialTheme.colorScheme.error)
        EntryButton(l("Se connecter","Sign in","تسجيل الدخول"),"login-submit",!busy&&login.isNotBlank()&&secret.isNotEmpty(),busy,accent){submit(false)}
        OutlinedButton(enabled=!busy,onClick={submit(true)},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("google-signin"),
            colors=ButtonDefaults.outlinedButtonColors(containerColor=Color.White,contentColor=Color.Black),shape=RoundedCornerShape(15.dp)){
            GoogleBrandMark(Modifier.size(20.dp))
            Spacer(Modifier.width(10.dp))
            Text(l("Continuer avec Google","Continue with Google","المتابعة باستخدام Google"))
        }
        TextButton(enabled=!busy,onClick={navigate("/join")},modifier=Modifier.testTag("native/join").heightIn(min=48.dp)){
            Text(l("Créer un compte","Create account","إنشاء حساب"),fontWeight=FontWeight.Bold)
        }
    }
}
