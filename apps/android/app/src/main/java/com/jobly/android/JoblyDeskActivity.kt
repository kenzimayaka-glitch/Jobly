package com.jobly.android

import android.os.Bundle
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.*
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.layout.*
import androidx.compose.ui.semantics.error as semanticError
import androidx.compose.foundation.lazy.*
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.DialogProperties
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import org.json.JSONObject

internal class JoblyDeskActivity: ComponentActivity(){
    override fun onCreate(savedInstanceState:Bundle?){
        super.onCreate(savedInstanceState)
        enableEdgeToEdge(androidx.activity.SystemBarStyle.dark(android.graphics.Color.TRANSPARENT),
            androidx.activity.SystemBarStyle.auto(android.graphics.Color.TRANSPARENT,android.graphics.Color.TRANSPARENT))
        if(android.os.Build.VERSION.SDK_INT>=29)window.isNavigationBarContrastEnforced=false
        window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        val selectedField=if(savedInstanceState==null)SelectedField.read(this) else null
        if(intent.action==android.content.Intent.ACTION_PROCESS_TEXT && selectedField==null){
            setResult(android.app.Activity.RESULT_CANCELED)
            finish()
            return
        }
        val incoming=if(savedInstanceState==null && intent.action==JoblyPush.ACTION) NativeEntry(alerts=true)
            else if(savedInstanceState==null && intent.action==android.content.Intent.ACTION_SEND && intent.type=="text/plain"){
                val posting=runCatching{intent.getStringExtra(android.content.Intent.EXTRA_TEXT)}.getOrNull()
                NativeEntry(posting=checkedPosting(posting).orEmpty())
            }
            else if(savedInstanceState==null && intent.action==android.content.Intent.ACTION_VIEW) nativeEntry(intent.dataString) else null
        if(intent.action==android.content.Intent.ACTION_SEND || selectedField!=null){
            intent.replaceExtras(null as Bundle?)
            intent.clipData=null
        }
        intent.data=null
        if(incoming?.gmailStatus==true && GmailBrowserReturn.returnToCaller(this)){
            finish()
            return
        }
        val motion=android.provider.Settings.Global.getFloat(contentResolver,android.provider.Settings.Global.ANIMATOR_DURATION_SCALE,1f)>0f
        setContent {
            val display=remember{IdentityAppearance(this)}
            AlphaDesignTheme(display.mode,motion=motion){
                CompositionLocalProvider(LocalSelectedField provides selectedField,LocalAppearance provides display){
                    JoblyDesk(entry=incoming,onExit={finish()})
                }
            }
        }
    }
}

internal class DeskLanguage(val english:Boolean,val arabic:Boolean=false){
    operator fun invoke(fr:String,en:String)=if(arabic)arabicIdentity(fr) else if(english)en else fr
    fun name(tab:Desk)=invoke(tab.fr,tab.en)
    fun error(e:Exception)=when((e as? JoblyFailure)?.status){
        401->invoke("Session expirée ou identifiants incorrects.","Session expired or invalid credentials.")
        403->invoke("Accès refusé. Vérifiez vos droits et votre activation.","Access denied. Check permissions and activation.")
        404->invoke("Élément indisponible.","Item unavailable.")
        409->invoke("Les données ont changé. Actualisez avant de continuer.","Data changed. Refresh before continuing.")
        410->invoke("Cette correspondance n’est plus disponible.","This match is no longer available.")
        429->invoke("Limite atteinte. Réessayez plus tard.","Limit reached. Try again later.")
        else->invoke("Réponse indisponible. Vérifiez votre connexion.","No response available. Check your connection.")
    }
}
@OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)
@Composable internal fun JoblyDesk(session:JoblySession=remember{JoblySession()},entry:NativeEntry?=null,onExit:()->Unit){
    val appearance=LocalAppearance.current
    var lang by androidx.compose.runtime.saveable.rememberSaveable{mutableStateOf(appearance?.locale?:"fr")}
    val en=lang=="en"
    fun chooseLanguage(next:String){lang=next;appearance?.choose(next)}
    fun language(next:Boolean){chooseLanguage(if(next)"en" else "fr")}
    JoblyBarContrast(false,alphaDark(appearance?.mode?:"system"))
    val t=remember(lang){DeskLanguage(en,lang=="ar")}
    var launch by remember{mutableStateOf(entry)}
    var portal by remember{mutableStateOf(entry?.page.orEmpty())}
    var access by androidx.compose.runtime.saveable.rememberSaveable{mutableStateOf(entry?.scope.orEmpty())}
    var shared by remember{mutableStateOf(!entry?.share.isNullOrBlank())}
    var role by remember{mutableStateOf(session.role)}
    var error by remember{mutableStateOf("")}
    var busy by remember{mutableStateOf(false)}
    val scope=rememberCoroutineScope()
    val context=androidx.compose.ui.platform.LocalContext.current.applicationContext
    LaunchedEffect(role,session.owner){
        if(role.isNotBlank() && JoblyPush.enabled(context) && JoblyPush.permitted(context)) {
            try{if(session.call("/notifications/preferences").getJSONObject("preferences").optBoolean("push") && JoblyPush.hasConsentFor(context,session.owner))JoblyPush.activate(context,session) else JoblyPush.clearLocal(context)}
            catch(e:CancellationException){throw e}catch(_:Exception){JoblyPush.clearLocal(context)}
        }
    }
    LaunchedEffect(role,session.owner){if(role.isNotBlank())JoblyPush.observeRegistration(context,session)}
    DisposableEffect(session){onDispose{session.close()}}
    val forms = LocalFormFlow.current ?: remember(session,role) { if(role.isBlank()) FormFlow() else null }
    CompositionLocalProvider(LocalFormFlow provides forms) {
    Surface(Modifier.fillMaxSize()){
        if(portal.isNotEmpty()){
            val done:()->Unit={portal="";launch=null}
            BackHandler{done()}
            val presentation=NativeIdentityPresentation(lang,true)
            CompositionLocalProvider(androidx.compose.ui.platform.LocalLayoutDirection provides if(lang=="ar")androidx.compose.ui.unit.LayoutDirection.Rtl else androidx.compose.ui.unit.LayoutDirection.Ltr){
            if(NativePublicPassContract.code(portal)!=null)NativePublicPassScreen(portal,done,t=t) else when(portal){
                "/join"->JoinJobly(t,initialReferral=launch?.referral.orEmpty(),profile=appearance?.profile?:"talent",language=::chooseLanguage,close=done)
                "/auth/recovery"->NativeRecoveryScreen(remember{NativeRecoveryApi(BuildConfig.JOBLY_BASE_URL)},authMotion(),done,done,presentation,::chooseLanguage)
                "/auth/activation"->NativeActivationScreen(remember{NativeActivationApi(BuildConfig.JOBLY_BASE_URL)},authMotion(),done,done,presentation,::chooseLanguage)
                "/pass"->{
                    var input by remember{mutableStateOf("")}
                    var route by remember{mutableStateOf("")}
                    if(route.isNotEmpty())NativePublicPassScreen(route,done,t=t)
                    else Column(Modifier.fillMaxSize().safeDrawingPadding().imePadding().clipToBounds().verticalScroll(rememberScrollState()).padding(20.dp)){
                        TextButton(onClick=done){Text(t("Retour","Back"))}
                        OutlinedTextField(input,{input=it.trim().take(60)},Modifier.fillMaxWidth().keepFieldVisible(),singleLine=true,label={Text(t("Code du pass","Pass code"))})
                        Button(enabled=NativePublicPassContract.code("/pass/"+input)!=null,onClick={route="/pass/"+input}){Text(t("Consulter","View"))}
                    }
                }
                else->NativePublicPage(portal,done,Modifier.fillMaxSize(),t.english)
            }
            }
        }else if(shared)SharedDocument(t,initialLink=launch?.share.orEmpty()){shared=false;launch=null}
        else if(role.isBlank()){
            EntryLogin(session,t,lang,::chooseLanguage,access,error,{portal=it;error=""}){
                session.restoreLists(context)
                launch?.applyTo(session)
                role=session.role
                access=""
                error=""
            }
        }else if(LocalSelectedField.current!=null && (session.role!="talent" || session.institutionOnly)){
            val request=LocalSelectedField.current
            Column(Modifier.safeDrawingPadding().padding(20.dp)){
                Text(t("Cette action nécessite un compte talent.","This action requires a talent account."))
                TextButton(onClick={request?.cancel()}){Text(t("Retour","Back"))}
            }
        }else DeskWorkspace(session,t,{chooseLanguage(when(lang){"fr"->"en";"en"->"ar";else->"fr"})},launch?.jobs==true,launch?.alerts==true,launch?.posting.orEmpty(),launch?.gmailStatus==true){expired->
            JoblyPush.clearLocal(context)
            scope.launch {
                if(!expired)kotlinx.coroutines.withTimeoutOrNull(3000){JoblyPush.deactivate(context,session)}
                try{session.forgetLists()}finally{session.logout(context)}
                launch=null
                role=""
                error=if(expired)t("Session expirée.","Session expired.") else ""
            }
        }
    }
    }
}

@Composable private fun DeskNotice(value:String){
    Text(value,Modifier.semantics{liveRegion=LiveRegionMode.Polite},color=MaterialTheme.colorScheme.primary)
}

internal class JobFeedOptions(var term:String="",var alphabetical:Boolean=false){val choices=TalentChoices()}
internal val LocalJobFeed = compositionLocalOf { JobFeedOptions() }
private val LocalJobPosting = compositionLocalOf { "" }

@Composable private fun DeskWorkspace(session:JoblySession,t:DeskLanguage,language:()->Unit,startJobs:Boolean,startAlerts:Boolean=false,posting:String="",startGmail:Boolean=false,logout:(Boolean)->Unit){
    val settingsContext=androidx.compose.ui.platform.LocalContext.current
    if(session.institutionOnly){
        var selected by remember{mutableStateOf(Desk.INSTITUTE)}
        var leave by remember{mutableStateOf(false)}
        val back:()->Unit={if(selected==Desk.INST_MOB)selected=Desk.INSTITUTE else leave=true}
        BackHandler(enabled=selected==Desk.INSTITUTE){back()}
        if(leave)AlertDialog(onDismissRequest={leave=false},title={Text(t("Fermer cette session ?","End this session?"))},
            confirmButton={Button(onClick={logout(false)}){Text(t("Déconnexion","Sign out"))}},
            dismissButton={TextButton(onClick={leave=false}){Text(t("Annuler","Cancel"))}})
        Column(Modifier.safeDrawingPadding().fillMaxSize()){
            Row{
                TextButton(onClick=back){Text(t("Retour","Back"))}
                TextButton(onClick=language){Text(if(t.arabic)"Français" else if(t.english)"العربية" else "English")}
                ThemeChoice(t,true)
                TextButton(onClick={androidAccessibility(settingsContext)}){Text("TalkBack")}
            }
            Text(t.name(selected),Modifier.padding(horizontal=16.dp),style=MaterialTheme.typography.headlineSmall)
            val stack=if(selected==Desk.INSTITUTE) listOf(selected) else listOf(Desk.INSTITUTE,selected)
            WorkspaceNavigation(stack,back){destination->
                DeskContent(session,t,destination,{if(it==Desk.INST_MOB)selected=it},{logout(true)})
            }
        }
        return
    }
    val routes=remember(session.role){Desk.allowed(session.role).filter{it!=Desk.SETUP||session.canBootstrap}}
    val home=routes.first()
    val feed=remember(session,session.owner,session.role){JobFeedOptions()}
    val marketState=remember(session.owner){mutableStateOf(TalentRegion())}
    val selectedField=LocalSelectedField.current
    if(selectedField!=null){
        BackHandler{selectedField.cancel()}
        Column(Modifier.safeDrawingPadding().fillMaxSize().verticalScroll(rememberScrollState()).padding(18.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
            TextButton(onClick={selectedField.cancel()}){Text(t("Annuler et revenir","Cancel and return"))}
            Text(t("Un seul champ de ","One field in ")+selectedField.caller,style=MaterialTheme.typography.titleMedium)
            Text(t("Retirez les données privées avant de demander une suggestion. Aucune insertion sans votre confirmation.",
                "Remove private information before requesting a suggestion. Nothing is inserted without confirmation."))
            CareerCoach(Desk.HELPER,t,session){selectedField.cancel()}
        }
        return
    }
    var pendingPosting by remember(session.owner){ mutableStateOf(if(session.role=="talent")posting else "") }
    var history by remember{mutableStateOf(when{
        pendingPosting.isNotBlank() && Desk.SHARE_JOB in routes -> listOf(home,Desk.SHARE_JOB)
        startAlerts && Desk.ALERTS in routes && home!=Desk.ALERTS -> listOf(home,Desk.ALERTS)
        startJobs && session.role=="talent" && Desk.JOBS in routes -> listOf(home,Desk.JOBS)
        startGmail && session.role=="talent" && Desk.GMAIL in routes -> listOf(home,Desk.GMAIL)
        else -> listOf(home)
    })}
    val page=history.last()
    LaunchedEffect(page){if(page!=Desk.SHARE_JOB)pendingPosting=""}
    var dashboard by remember{mutableStateOf(home==Desk.HOME)}
    var switchSpace by remember{mutableStateOf(false)}
    var confirmExit by remember{mutableStateOf(false)}
    val open:(Desk)->Unit={next->
        if(next in routes && next!=page){
            val prior=history.indexOf(next)
            history=if(prior<0)history+next else history.take(prior+1)
        }
    }
    val back:()->Unit={if(history.size>1)history=history.dropLast(1) else confirmExit=true}
    BackHandler(enabled=history.size==1){back()}
    if(switchSpace)AlertDialog(onDismissRequest={switchSpace=false},title={Text(t("Fermer cette session et choisir un autre espace ?","End this session and choose another workspace?"))},
        confirmButton={Button(onClick={logout(false)}){Text(t("Changer de compte","Switch account"))}},
        dismissButton={TextButton(onClick={switchSpace=false}){Text(t("Annuler","Cancel"))}})
    if(confirmExit)AlertDialog(onDismissRequest={confirmExit=false}, title={Text(t("Fermer cette session ?","End this session?"))},
        confirmButton={TextButton(onClick={logout(false)}){Text(t("Déconnexion","Sign out"))}},
        dismissButton={TextButton(onClick={confirmExit=false}){Text(t("Annuler","Cancel"))}})
    WorkspaceNavigation(history,back){page->
        if(page==Desk.HOME && dashboard){
            CompositionLocalProvider(LocalJobFeed provides feed){
                DirectTalent(session,t,routes,open,{dashboard=false},{switchSpace=true},{logout(true)})
            }
            return@WorkspaceNavigation
        }
        var menu by remember{mutableStateOf(false)}
        val config=androidx.compose.ui.platform.LocalConfiguration.current
        val rail=config.screenWidthDp>=720 && config.screenHeightDp>=520 && config.fontScale<=1.35f
        val talent=session.role=="talent" && !session.institutionOnly
        TalentReader(talent,t.arabic){
        Scaffold(modifier=Modifier.safeDrawingPadding().imePadding(),contentWindowInsets=WindowInsets(0,0,0,0),
            topBar={
                Row(Modifier.fillMaxWidth().padding(horizontal=16.dp),verticalAlignment=Alignment.CenterVertically){
                    if(talent)TalentDeskHeader(page,t)
                    else Text(t.name(page),Modifier.weight(1f).semantics{heading()},style=MaterialTheme.typography.headlineSmall)
                    Box{
                        TextButton(onClick={menu=true}){
                            if(talent)TalentDeskMenuLabel(t) else Text(t("Menu","Menu"))
                        }
                        DropdownMenu(expanded=menu,onDismissRequest={menu=false}){
                            if(talent){
                                DropdownMenuItem(text={Text(t.talentText("Accueil Talent","Talent home","الصفحة الرئيسية للمواهب"))},onClick={menu=false;dashboard=true;open(home)})
                                val sections=remember(routes){routes.drop(5).groupBy(::talentGroup).toSortedMap()}
                                sections.forEach{(group,entries)->
                                    HorizontalDivider()
                                    Box(Modifier.padding(horizontal=14.dp)){TalentSectionLabel(talentSection(group,t))}
                                    entries.forEach{dest->
                                        DropdownMenuItem(modifier=Modifier.testTag("menu"+dest.route).semantics{selected=page==dest},
                                            text={Text(t.talentName(dest))},onClick={menu=false;open(dest)})
                                    }
                                }
                                DropdownMenuItem(text={Text(t.talentText("Changer d’espace","Switch workspace","تغيير الحساب"))},onClick={menu=false;switchSpace=true})
                            }else{
                            DropdownMenuItem(text={Text(t("Changer d’espace","Switch workspace"))},onClick={menu=false;switchSpace=true})
                            if(home==Desk.HOME)DropdownMenuItem(text={Text(t("Accueil Talent","Talent home"))},onClick={menu=false;dashboard=true;open(home)})
                            routes.drop(5).forEach{dest-> DropdownMenuItem(modifier=Modifier.testTag("menu"+dest.route),text={Text(t.name(dest))},onClick={menu=false;open(dest)})}
                            }
                            HorizontalDivider()
                            DropdownMenuItem(text={Text(if(t.arabic)"Français" else if(t.english)"العربية" else "English")},onClick={menu=false;language()})
                            DropdownMenuItem(text={Text("TalkBack · Android")},onClick={menu=false;androidAccessibility(settingsContext)})
                            ThemeChoice(t,true)
                            DropdownMenuItem(text={Text(t("Déconnexion","Sign out"))},onClick={menu=false;confirmExit=true})
                        }
                    }
                }
            },bottomBar={
                if(talent && !rail)TalentDock(routes,page,t,open,false)
                else if(!rail)NavigationBar(windowInsets=WindowInsets(0,0,0,0)){
                    routes.take(5).forEachIndexed{i,tab->
                        NavigationBarItem(selected=tab==page,onClick={open(tab)},label={JoblyTabLabel(t.name(tab))},
                            icon={AlphaTabIcon(when(tab){Desk.MATCH->"/jobs"; Desk.CASES->"/support";else->tab.route},i==2,page==tab)})
                    }
                }
            }){padding->
            Row(Modifier.fillMaxSize().padding(padding)){
                if(talent && rail)TalentDock(routes,page,t,open,true)
                else if(rail)NavigationRail(Modifier.width(124.dp).verticalScroll(rememberScrollState()),windowInsets=WindowInsets(0,0,0,0)){
                    routes.take(5).forEachIndexed{i,tab->
                        NavigationRailItem(selected=page==tab,onClick={open(tab)},
                            label={Text(t.name(tab),textAlign=androidx.compose.ui.text.style.TextAlign.Center)},
                            icon={AlphaTabIcon(tab.route,i==2,page==tab)})
                    }
                }
                Box(Modifier.weight(1f).fillMaxHeight().clipToBounds()){
                Column(Modifier.fillMaxSize()){
                    if(page==home && home==Desk.EMPLOYER && session.role=="recruiter" && !session.institutionOnly){
                        key(session.owner){
                            var adviser by remember{mutableStateOf(false)}
                            if(adviser)RecruiterJia(session,t,{adviser=false}){logout(true)}
                            else DeskHome(session,t,routes,open,showAdviser={adviser=true})
                        }
                    }else if(page==home)DeskHome(session,t,routes,open)
                    else CompositionLocalProvider(LocalJobPosting provides pendingPosting,LocalJobFeed provides feed,LocalTalentRegion provides marketState){
                        DeskContent(session,t,page,open){logout(true)}
                    }
                    }
                }
            }
        }
        }
    }
}

@Composable internal fun DeskHome(session:JoblySession,t:DeskLanguage,routes:List<Desk>,open:(Desk)->Unit,showAdviser:(()->Unit)?=null){
    LazyColumn(Modifier.testTag("ready"+routes.first().route),contentPadding=PaddingValues(20.dp),verticalArrangement=Arrangement.spacedBy(10.dp)){
        item{
            Text(session.name.ifBlank{"Jobly"},style=MaterialTheme.typography.displaySmall,modifier=Modifier.semantics{heading()})
            Text(when(session.role){
                "talent"->t("Emploi et parcours professionnel","Jobs and career")
                "recruiter"->t("Recrutement","Recruiting")
                "admin"->t("Administration","Administration")
                else->t("Espace partenaire","Partner workspace")
            },color=MaterialTheme.colorScheme.primary)
            Spacer(Modifier.height(12.dp))
            Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(4.dp)){
                Box(Modifier.width(46.dp).height(4.dp).background(AlphaDesign.BrandBlue))
                Box(Modifier.width(22.dp).height(4.dp).background(AlphaDesign.Canary))
            }
            Spacer(Modifier.height(14.dp))
            if(showAdviser!=null)OutlinedButton(onClick=showAdviser,modifier=Modifier.fillMaxWidth().heightIn(min=52.dp).testTag("recruiter-jia")){
                Text(t.talentText("J’IA · Conseillère recrutement","J’IA · Recruiting adviser","J’IA · مستشارة التوظيف"))
            }
            if(session.role=="admin")AdminCounts(session,t) else RoleIndicators(session,t,open)
            Spacer(Modifier.height(18.dp))
            Button(onClick={open(routes[2])},modifier=Modifier.fillMaxWidth().heightIn(min=52.dp)){Text(t.name(routes[2]))}
        }
        if(session.role=="talent" && !session.institutionOnly){
            routes.drop(1).filter{it!=routes[2]}.groupBy(::talentGroup).toSortedMap().forEach{(group,members)->
                item{TalentSectionLabel(talentSection(group,t))}
                items(members,key={it.route}){tab->TalentRouteAction(tab,t,open)}
            }
        }else items(routes.drop(1).filter{it!=routes[2]},key={it.route}){tab->
            Row(Modifier.fillMaxWidth().heightIn(min=56.dp).clickable(role=Role.Button){open(tab)}.padding(vertical=12.dp),
                verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(14.dp)){
                Text(t.name(tab),Modifier.weight(1f),style=MaterialTheme.typography.titleMedium)
            }
            HorizontalDivider()
        }
    }
}

private fun records(tab:Desk,data:JSONObject):List<JSONObject> = when(tab){
    Desk.EVENTS->data.rows("events")
    Desk.GROUPS->data.rows("communities")
    Desk.DEALS->data.rows("items")
    Desk.CAMPUS->data.rows("items")
    Desk.AMOB,Desk.PROGRAMS->data.rows("programs")
    Desk.RADAR->data.rows("topMatches")
    Desk.JOURNEY->data.rows("goals")
    Desk.LISTINGS->data.rows("recruitments")
    Desk.PROCESS->data.rows("applications")
    Desk.REPORTS->data.rows("reports")
    Desk.CODES->data.rows("promoCodes")
    Desk.MODERATION->data.rows("reports")
    Desk.MANUAL->data.rows("submissions")
    Desk.SMS->data.rows("configs").map{row->
        val active=(row.opt("active")?:row.opt("isActive")) as? Boolean
        if(active!=null)row.put("status",if(active)"ACTIVE" else "INACTIVE")
        row
    }
    Desk.JOBS,Desk.OFFERS->data.rows("jobs")
    Desk.MATCH->if(data.optJSONObject("matching")?.optBoolean("unavailable")==true) emptyList() else data.rows("opportunities")
    Desk.INBOX,Desk.ATS,Desk.FILES->data.rows("applications")
    Desk.PEOPLE->data.rows("talents")
    Desk.SUPPORT,Desk.CASES->data.rows("tickets")
    Desk.RSET,Desk.SECURITY->data.rows("devices")
    Desk.ALERTS->data.rows("notifications")
    Desk.ACCOUNTS->data.rows("accounts")
    Desk.SPACES->data.rows("workspaces")
    else->emptyList()
}
internal fun searchKey(value:String):String =
    java.text.Normalizer.normalize(value.trim().lowercase(java.util.Locale.ROOT),java.text.Normalizer.Form.NFD)
        .filterNot { it.category==CharCategory.NON_SPACING_MARK }

internal fun matchesDeskRow(page:Desk,r:JSONObject,needle:String,filter:String,t:DeskLanguage):Boolean{
    val status=r.field("status")
    if(filter.isNotEmpty() && filter!=status)return false
    if(needle.isEmpty())return true
    val fields=mutableListOf(entryTitle(page,r),status,statusLabel(status,t))
    for(key in listOf("companyName","jobTitle","location","headline","body","accountType"))fields.add(r.field(key))
    if(page==Desk.SMS)fields.add(r.field("merchantAccount"))
    if(page==Desk.SPACES)fields.add(r.field("code"))
    if(page==Desk.ACCOUNTS){
        fields.add(r.field("organizationName"))
        fields.add(r.optJSONObject("user")?.field("email").orEmpty())
    }
    if(page==Desk.FILES || page==Desk.LISTINGS || page==Desk.PROCESS){
        r.optJSONObject("job")?.let{job->
            for(key in listOf("title","companyName","location"))fields.add(job.field(key))
        }
    }
    return fields.any{searchKey(it).contains(needle)}
}

private fun entryTitle(tab:Desk,r:JSONObject):String=when(tab){
    Desk.EVENTS->r.field("title")
    Desk.GROUPS->r.field("name")
    Desk.DEALS->r.field("title")
    Desk.CAMPUS->r.field("title")
    Desk.AMOB,Desk.PROGRAMS->r.field("name")
    Desk.RADAR->r.field("title")
    Desk.JOURNEY->r.field("title")
    Desk.LISTINGS->r.optJSONObject("job")?.field("title").orEmpty().ifBlank{r.field("title")}
    Desk.PROCESS->r.field("id")
    Desk.REPORTS->r.field("title")
    Desk.CODES->r.field("label").ifBlank{r.field("code")}
    Desk.MODERATION->r.field("reason")
    Desk.MANUAL->r.field("id")
    Desk.SMS->r.field("provider")
    Desk.INBOX,Desk.ATS->r.field("candidateName")
    Desk.PEOPLE->r.field("name")
    Desk.FILES->r.optJSONObject("job")?.field("title").orEmpty()
    Desk.SUPPORT,Desk.CASES->r.field("subject")
    Desk.RSET,Desk.SECURITY,Desk.SPACES->r.field("label")
    Desk.ACCOUNTS->r.optJSONObject("user")?.field("displayName").orEmpty().ifBlank{r.field("organizationName")}
    else->r.field("title")
}

@OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)
@Composable internal fun DeskContent(session:JoblySession,t:DeskLanguage,page:Desk,open:(Desk)->Unit,expired:()->Unit){
    val talent=session.role=="talent" && !session.institutionOnly
    var jobLinkVisible by remember(page){mutableStateOf(false)}
    var pageTools by remember(page){mutableStateOf(false)}
    var revision by remember{mutableIntStateOf(0)}
    val sessionOwner=session.owner
    val saved=session.positions[page]
    var number by remember{mutableIntStateOf(saved?.first?:1)}
    val feed=LocalJobFeed.current
    val marketState=LocalTalentRegion.current?:remember(sessionOwner){mutableStateOf(TalentRegion())}
    val market=if(page==Desk.JOBS)marketState.value else TalentRegion()
    var talentSearch by remember{mutableStateOf(when(page){Desk.JOBS->feed.term;Desk.PEOPLE->session.appliedPeopleSearch;else->""})}
    var talentInput by remember{mutableStateOf(when(page){Desk.JOBS->feed.term;Desk.PEOPLE->session.appliedPeopleSearch;else->""})}
    var query by remember{mutableStateOf(saved?.second.orEmpty())}
    var filter by remember{mutableStateOf(saved?.third.orEmpty())}
    DisposableEffect(page,session,sessionOwner){
        onDispose{
            if(sessionOwner.isNotEmpty() && sessionOwner==session.owner){
                session.positions[page]=Triple(number,query,filter)
                if(page==Desk.PEOPLE)session.appliedPeopleSearch=talentSearch
            }
        }
    }
    var data by remember{mutableStateOf<JSONObject?>(null)}
    var rows by remember{mutableStateOf(emptyList<JSONObject>())}
    var selected by remember{mutableStateOf<JSONObject?>(if(page==Desk.JOBS)session.pendingOffer else if(page==Desk.PEOPLE)session.pendingTalent?.let{JSONObject().put("userId",it)} else null)}
    LaunchedEffect(page){if(page==Desk.JOBS)session.pendingOffer=null;if(page==Desk.PEOPLE)session.pendingTalent=null}
    var failure by remember(session,page){mutableStateOf<Int?>(null)}
    var notice by remember{mutableStateOf("")}
    var saving by remember{mutableStateOf(false)}
    var creating by remember{mutableStateOf(page==Desk.NEW)}
    val scope=rememberCoroutineScope()
    val offset=session.listOffsets[page]
    val state=rememberLazyListState(offset?.first ?: 0,offset?.second ?: 0)
    DisposableEffect(page,session,state){
        onDispose{
            if(sessionOwner.isNotEmpty() && sessionOwner==session.owner)
                session.listOffsets[page]=state.firstVisibleItemIndex to state.firstVisibleItemScrollOffset
        }
    }
    val write:(suspend ()->Unit)->Unit={task->
        if(!saving){
            saving=true
            notice=""
            scope.launch{
                try{
                    task()
                    creating=false
                    selected=null
                    notice=t("Enregistrement confirmé.","Saved.")
                    if(page==Desk.NEW)open(Desk.OFFERS) else revision++
                }catch(e:CancellationException){throw e}
                catch(e:Exception){
                    if(e is JoblyFailure && e.status==401)expired()
                    else notice=t("Opération non confirmée. Vérifiez avant de réessayer.","Unconfirmed. Check before retrying.")+" "+t.error(e)
                }finally{saving=false}
            }
        }
    }
    fun changeMarket(next:TalentRegion){
        if(page!=Desk.JOBS || market==next)return
        marketState.value=next
        number=1
        query=""
        filter=""
        failure=null
        rows=emptyList()
        data=null
        revision++
    }
    val jiaForm=remember(page,sessionOwner){if(page==Desk.JIA)JiaForm() else null}
    LaunchedEffect(session,page,revision,number,market){
        data=null
        failure=null
        try{
            val reply=if(page==Desk.JOBS)session.readDesk(page,number,talentSearch,market.scope,market.countries)
                else session.readDesk(page,number,talentSearch)
            if(page==Desk.JIA && (!talent || session.owner!=sessionOwner || !validJiaHistory(reply,"TALENT")))throw JoblyFailure(403)
            if(page==Desk.JOBS && number>1 && reply.optInt("totalAvailable",0)>0 &&
                reply.optJSONArray("jobs")?.length()==0 && query.isBlank() && filter.isBlank()){
                number=1
                return@LaunchedEffect
            }
            rows=records(page,reply)
            data=reply
        }catch(e:CancellationException){throw e}
        catch(e:Exception){
            if(e is JoblyFailure && e.status in listOf(401,403))jiaForm?.fields?.clear()
            when {
                e is JoblyFailure && e.status==401 -> expired()
                e is JoblyFailure -> failure=e.status
                e is java.net.UnknownHostException || e is java.net.ConnectException ||
                    e is java.net.NoRouteToHostException -> failure=DESK_NETWORK_UNREACHABLE
                e is java.net.SocketTimeoutException -> failure=DESK_READ_TIMEOUT
                else -> failure=DESK_UNKNOWN_FAILURE
            }
        }
    }
    val current=data
    val row=selected
    val close={selected=null;creating=false;notice=""}
    if((row!=null || creating)&&page!=Desk.NEW)BackHandler{if(!saving)close()}
    if(current==null){
        if(talent){
            if(page==Desk.JOBS && failure!=null && market.scope!="local"){
                TextButton(modifier=Modifier.padding(horizontal=alphaContentGutter()).testTag("market-return-local"),
                    onClick={changeMarket(TalentRegion())}){
                    Text(t.talentText("Revenir aux offres de mon pays","Return to jobs in my country","العودة إلى وظائف بلدي"))
                }
            }
            TalentReadState(page,t,failure,
                cached=Desk.OFFLINE in Desk.allowed(session.role) && session.recent.keys.any{it in Desk.allowed(session.role)},
                offline={open(Desk.OFFLINE)},retry={if(failure!=null){failure=null;revision++}})
        }else DeskReadStatus(page,t,failure,
            offerOffline= !session.institutionOnly && Desk.OFFLINE in Desk.allowed(session.role) &&
                session.recent.keys.any{it in Desk.allowed(session.role)},
            offline={open(Desk.OFFLINE)},
            retry={if(failure!=null){failure=null;revision++}})
        return
    }
    if(creating || row!=null){
        Column(Modifier.fillMaxSize().safeDrawingPadding().imePadding().clipToBounds().testTag("ready"+page.route).verticalScroll(rememberScrollState()).padding(18.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
            if(page!=Desk.NEW)TextButton(enabled=!saving,onClick=close){Text(if(talent)t.talentText("Retour à la liste","Back to list","العودة إلى القائمة") else t("Retour à la liste","Back to list"))}
            if(saving)LinearProgressIndicator(Modifier.fillMaxWidth())
            if(notice.isNotBlank())DeskNotice(notice)
            if(page==Desk.NEW||page==Desk.OFFERS)JobForm(session,t,row,saving,write)
            else if(page==Desk.SUPPORT)TicketForm(session,t,row,saving,write)
            else if(page==Desk.JOURNEY && creating)DeskGoalForm(session,t,saving,write)
            else if(page==Desk.CODES && creating)AdminPromo(session,t,saving,write)
            else if(row!=null)DeskDetail(session,t,page,row,saving,write,expired,open)
        }
        return
    }
    val searchable=page in listOf(Desk.AMOB,Desk.RSET,Desk.EVENTS,Desk.GROUPS,Desk.DEALS,Desk.CAMPUS,Desk.PROGRAMS,Desk.RADAR,Desk.JOURNEY,Desk.LISTINGS,Desk.PROCESS,Desk.REPORTS,Desk.CODES,Desk.MODERATION,Desk.MANUAL,Desk.SMS,Desk.JOBS,Desk.OFFERS,Desk.MATCH,Desk.INBOX,Desk.ATS,Desk.FILES,Desk.PEOPLE,Desk.SUPPORT,Desk.CASES,Desk.SECURITY,Desk.ALERTS,Desk.ACCOUNTS,Desk.SPACES)
    var alphabetical by remember{mutableStateOf(page==Desk.JOBS && feed.alphabetical)}
    SideEffect { if(page==Desk.JOBS){feed.term=talentSearch;feed.alphabetical=alphabetical} }
    val shown=remember(query,filter,rows,t,alphabetical){
        val needle=searchKey(query)
        val visible=rows.filter{r->
            if(page==Desk.DEALS){
                val category=r.field("category")
                val terms=listOf("title","city","country","category","description","location").map{r.field(it)}
                (filter.isBlank() || category==filter) && (needle.isBlank() || terms.any{searchKey(it).contains(needle)})
            } else matchesDeskRow(page,r,needle,filter,t)
        }
        if(page==Desk.JOBS && alphabetical)visible.sortedBy{searchKey(it.field("title"))} else visible
    }
    LazyColumn(Modifier.fillMaxSize().safeDrawingPadding().imePadding().clipToBounds().testTag("ready"+page.route),state=state,
        contentPadding=PaddingValues(horizontal=if(talent)alphaContentGutter() else 18.dp,vertical=8.dp),
        verticalArrangement=Arrangement.spacedBy(10.dp)){
        if(page!=Desk.JIA || notice.isNotBlank())item{
            if(notice.isNotBlank())DeskNotice(notice)
            if(page!=Desk.JIA)androidx.compose.foundation.layout.FlowRow(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.SpaceBetween){
                TextButton(onClick={revision++}){
                    Text(if(talent)t.talentText("Actualiser","Refresh","تحديث") else t("Actualiser","Refresh"))
                }
                if(talent && page==Desk.JOBS)TalentShelf(session,t,{selected=it},expired)
                if(talent && page==Desk.JOBS && !jobLinkVisible)TextButton(onClick={jobLinkVisible=true}){
                    Text(t.talentText("Lien d’une offre","Job link","رابط الوظيفة"))
                }
                if(page==Desk.CODES)Button(onClick={notice="";creating=true}){Text(t("Créer un code","Create code"))}
                if(page==Desk.SUPPORT)Button(onClick={notice="";creating=true}){Text(t("Nouvelle demande","New request"))}
                if(page==Desk.OFFERS)Button(onClick={open(Desk.NEW)}){Text(t("Créer une offre","Create job"))}
            }
        }
        if(page==Desk.SMS && session.role=="admin" && !session.institutionOnly)item{MerchantPairingPanel(session,t,expired){revision++}}
        if(page==Desk.REPORTS)item{SaveDeskReport(session,t,expired)}
        if(page==Desk.ALERTS)item{JoblyAlertPreferences(session,t)}
        if(page==Desk.MATCH && current.optJSONObject("matching")?.optBoolean("unavailable")==true)item{
            DeskNotice(t("Correspondances indisponibles.","Matches unavailable."))
        }
        if(talent && page==Desk.JOURNEY)item{CareerJournal(session,t,current,saving,write)}
        if(page==Desk.JOURNEY)item{Button(onClick={query="";filter="";notice="";creating=true}){Text(t("Nouvel objectif","New goal"))}}
        if(page==Desk.PEOPLE && current.has("pagination"))item{
            val term=talentInput.trim()
            val valid=term.all{it.isLetterOrDigit() || it in " ’'-" || it.category==CharCategory.NON_SPACING_MARK} &&
                term.split(" ").count{it.isNotBlank()}<=6
            OutlinedTextField(talentInput,{talentInput=it.take(100)},Modifier.fillMaxWidth().keepFieldVisible(),singleLine=true,isError=!valid,
                label={Text(t("Tous les talents visibles","All visible talent"))},
                supportingText={Text(if(valid)t("Nom, métier ou ville","Name, occupation or city") else t("Six mots au plus, sans ponctuation spéciale.","Up to six words, no special punctuation."))})
            Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
                Button(enabled=valid,onClick={talentSearch=term;query="";filter="";number=1;revision++}){Text(t("Rechercher","Search"))}
                if(talentSearch.isNotEmpty())TextButton(onClick={talentInput="";talentSearch="";query="";filter="";number=1;revision++}){Text(t("Tout afficher","Show all"))}
            }
            if(talentSearch.isNotEmpty())Text(t("Recherche active","Active search")+" · "+talentSearch)
        }
        if(page==Desk.JOBS && talent && number==1 && market.scope=="local" && talentSearch.isBlank() && query.isBlank() && filter.isBlank()){
            val partnerRows=current.optJSONArray("partnerOffers")
            if(partnerRows!=null && partnerRows.length() in 1..100){
                val country=current.optJSONObject("market")?.field("countryCode").orEmpty()
                item(key="partner-feed-"+country){PartnerFeed(session,t,country,partnerRows)}
            }
            current.optJSONObject("remoteCM")?.let{card->
                val local=current.optJSONObject("market")?.field("countryCode").orEmpty()
                if(remoteMarketMatches(local,card))item(key="remote-card"){RemoteOfferCard(session,t,card)}
            }
        }
        if(page==Desk.JOBS)item{
            TalentRegionPicker(t,market,::changeMarket)
            if(talent)TalentWatch(session,t,market,expired)
            if(!talent || jobLinkVisible)OfferLink(t){selected=it}
            OutlinedTextField(talentInput,{talentInput=it.take(100)},Modifier.fillMaxWidth().keepFieldVisible(),singleLine=true,
                label={Text(t.talentText("Poste ou entreprise sur toutes les pages","Job or company across all pages","الوظيفة أو الشركة في كل الصفحات"))})
            androidx.compose.foundation.layout.FlowRow(Modifier.fillMaxWidth().padding(top=6.dp),horizontalArrangement=Arrangement.spacedBy(8.dp),
                verticalArrangement=Arrangement.spacedBy(4.dp)){
                Button(enabled=talentInput.isNotBlank(),onClick={talentSearch=talentInput.trim();query="";filter="";number=1;revision++},
                    colors=ButtonDefaults.buttonColors(containerColor=AlphaDesign.Canary,contentColor=AlphaDesign.Ink)){
                    Text(t.talentText("Rechercher","Search","بحث"))
                }
                if(talentSearch.isNotEmpty())TextButton(onClick={talentInput="";talentSearch="";query="";filter="";number=1;revision++}){
                    Text(t.talentText("Tout afficher","Show all","عرض الكل"))
                }
                FilterChip(selected=alphabetical,onClick={alphabetical=!alphabetical},label={Text(t.talentText("Trier cette page de A à Z","Sort this page A to Z","ترتيب الصفحة أبجديًا"))})
            }
            if(talentSearch.isNotBlank())Text(t.talentText("Recherche active","Active search","البحث الحالي")+" · "+talentSearch)
        }
        if(page==Desk.RADAR)item{
            if(talent)TalentMetric(t.talentText("Offres observées","Observed jobs","الوظائف المرصودة"),current.field("observedOfferCount").ifBlank{"—"})
            else Text(t("Offres observées","Observed jobs")+" · "+current.field("observedOfferCount").ifBlank{"—"})
            if(current.optJSONObject("matching")?.optBoolean("unavailable")==true)DeskNotice(t("Correspondances indisponibles.","Matches unavailable."))
        }
        if(searchable){
            item{
                if(page==Desk.JOBS && !pageTools && query.isBlank() && filter.isBlank()){
                    TextButton(onClick={pageTools=true},modifier=Modifier.testTag("job-page-filter")){
                        Text(t.talentText("Filtrer cette page","Filter this page","تصفية الصفحة"))
                    }
                    return@item
                }
                OutlinedTextField(query,{query=it.take(160)},Modifier.fillMaxWidth().keepFieldVisible(),label={
                    Text(if(talent)t.talentText("Rechercher dans la liste","Search this list","البحث في القائمة") else t("Rechercher dans la liste","Search this list"))
                },singleLine=true)
                if(query.isNotEmpty() || filter.isNotEmpty()){
                    Text(t("Résultats sur cette page","Results on this page")+" · "+shown.size+" / "+rows.size,
                        Modifier.semantics{liveRegion=LiveRegionMode.Polite})
                    TextButton(onClick={query="";filter="";scope.launch{state.scrollToItem(0)}}){
                        Text(t("Effacer la recherche et les filtres","Clear search and filters"))
                    }
                }
                val statuses=(rows.map{it.field(if(page==Desk.DEALS)"category" else "status")}+filter).filter{it.isNotBlank()}.distinct()
                if(statuses.isNotEmpty()||filter.isNotBlank()) Row(Modifier.horizontalScroll(rememberScrollState()),horizontalArrangement=Arrangement.spacedBy(8.dp)){
                    (listOf("")+statuses).forEach{status->
                        FilterChip(selected=filter==status,onClick={filter=if(filter==status)"" else status},label={Text(if(status.isBlank())t("Tous","All") else if(page==Desk.DEALS)status else statusLabel(status,t))})
                    }
                }
            }
            if(shown.isEmpty() && !(page in listOf(Desk.MATCH, Desk.RADAR) && current.optJSONObject("matching")?.optBoolean("unavailable")==true))item{
                Column(Modifier.padding(vertical=12.dp).semantics(mergeDescendants=true){liveRegion=LiveRegionMode.Polite},verticalArrangement=Arrangement.spacedBy(6.dp)){
                    if(talent && query.isBlank() && filter.isBlank() && talentSearch.isBlank())TalentEmptyPhoto(page)
                    Text(if(talent)t.talentText("Aucun résultat.","No results.","لا نتائج.") else t("Aucun résultat.","No results."),style=MaterialTheme.typography.titleMedium)
                    val hint=when{
                        query.isNotBlank() || filter.isNotBlank() || talentSearch.isNotBlank()->t("Essayez une recherche plus courte ou retirez un filtre.","Try a shorter search or remove a filter.")
                        page==Desk.FILES->t("Retrouvez ici le suivi de vos candidatures après envoi.","Track applications here once you submit them.")
                        page==Desk.ATS || page==Desk.INBOX->t("Les candidatures reçues apparaîtront ici.","Incoming applications will appear here.")
                        page==Desk.ALERTS->t("Vos prochaines notifications apparaîtront ici.","New notifications will appear here.")
                        else->emptyDeskHint(page,t)
                    }
                    if(hint.isNotEmpty())Text(hint,color=MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
            if(page==Desk.ATS && shown.isNotEmpty())item{RecruiterBoard(shown,t){notice="";selected=it}} else items(shown){r->
                val title=entryTitle(page,r).ifBlank{if(talent)t.talentName(page) else t.name(page)}
                    val secondary=when(page){
                        Desk.FILES->r.optJSONObject("job")?.field("companyName").orEmpty()
                        Desk.RSET,Desk.SECURITY->if(r.optBoolean("current"))t("Cet appareil","This device") else deskLocalDate(r.field("lastSeenAt"),t,showTime=false)
                        Desk.SPACES->if(r.optBoolean("enabled"))t("Actif","Active") else t("Inactif","Inactive")
                        Desk.MATCH->r.field("location")
                        Desk.ALERTS->deskLocalDate(r.field("createdAt"),t,showTime=false)
                        else->listOf("companyName","jobTitle","location","headline","accountType").map{if(it=="accountType")partnerTypeLabel(r.field(it),t) else r.field(it)}.filter{it.isNotBlank()}.joinToString(" · ")
                    }
                if(talent){
                    val heading=if(page==Desk.JOBS)offerHeadline(r,r).ifBlank{t.talentName(page)} else title
                    TalentResultRow(page,r,heading,if(page==Desk.JOBS)offerText(secondary) else secondary,t){notice="";selected=r}
                }else if(page==Desk.OFFERS){
                    RecruiterOpening(r,t,secondary){notice="";selected=r}
                }else{
                Column(Modifier.fillMaxWidth().clickable(role=Role.Button){notice="";selected=r}.padding(vertical=12.dp),verticalArrangement=Arrangement.spacedBy(4.dp)){
                    if(page==Desk.ALERTS && r.isNull("readAt"))Text(t("Non lue","Unread"),color=MaterialTheme.colorScheme.primary)
                    Text(title,style=MaterialTheme.typography.titleMedium)
                    if(secondary.isNotBlank())Text(secondary,color=MaterialTheme.colorScheme.onSurfaceVariant)
                    if(page==Desk.MATCH) DeskMatchGauge(r,t)
                    if(r.field("status").isNotBlank())Text(statusLabel(r.field("status"),t),color=MaterialTheme.colorScheme.primary)
                    if(page==Desk.ATS)Text(t("Entretien","Interview")+" · "+deskLocalDate(r.field("interviewAt"),t).ifBlank{"—"})
                }
                HorizontalDivider()
                }
            }
            if(page==Desk.JOBS)item{
                Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.SpaceBetween){
                    TextButton(enabled=number>1,onClick={number--;query="";scope.launch{state.scrollToItem(0)}}){Text(t("Précédent","Previous"))}
                    TextButton(enabled=current.optBoolean("hasMore"),onClick={number++;query="";scope.launch{state.scrollToItem(0)}}){Text(t("Suivant","Next"))}
                }
            }
        }else item{
            CompositionLocalProvider(LocalJiaForm provides jiaForm){
                DeskSummary(page,current,t,open,session,saving,write,expired){revision++}
            }
        }
        if((page in providerPages || page==Desk.PROGRAMS || page==Desk.PEOPLE || page==Desk.ACCOUNTS || page==Desk.PAY) && current.optJSONObject("pagination")!=null)item{
            val paging=current.getJSONObject("pagination")
            Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.SpaceBetween){
                TextButton(enabled=number>1 && !saving,onClick={number--;query="";filter="";scope.launch{state.scrollToItem(0)}}){Text(t("Précédent","Previous"))}
                Text(number.toString())
                TextButton(enabled=paging.optBoolean("hasNext") && !saving,onClick={number++;query="";filter="";scope.launch{state.scrollToItem(0)}}){Text(t("Suivant","Next"))}
            }
        }
    }
}

internal fun partnerKycLabel(code:String,t:DeskLanguage)=when(code.trim().uppercase(java.util.Locale.ROOT)){
    "NOT_STARTED","NONE","NOT_SUBMITTED"->t("Dossier à constituer","Not submitted")
    "DRAFT"->t("Brouillon","Draft")
    "SUBMITTED"->t("Dossier transmis","Submitted")
    "PENDING","IN_REVIEW","UNDER_REVIEW"->t("Vérification en cours","Under review")
    "APPROVED"->t("Dossier approuvé","Approved")
    "VERIFIED"->t("Identité vérifiée","Verified")
    "REJECTED","DECLINED"->t("Dossier refusé","Declined")
    "EXPIRED"->t("Vérification expirée","Verification expired")
    "REQUIRES_CHANGES","NEEDS_CORRECTION"->t("Dossier à corriger","Changes required")
    else->t("État indisponible","Status unavailable")
}

private fun partnerTypeLabel(code:String,t:DeskLanguage)=when(code){
    "PARTNER"->t("Partenaire","Partner")
    "RECRUITER"->t("Recruteur","Recruiter")
    "TALENT"->"Talent"
    "ADMIN"->t("Administrateur","Administrator")
    "MOBILITY_PARTNER"->t("Prestataire mobilité","Mobility provider")
    "FINANCE"->t("Financement","Financing")
    "HOUSING"->t("Logement","Housing")
    "TRANSPORT"->"Transport"
    "BRAND_AMBASSADOR"->t("Ambassadeur de marque","Brand ambassador")
    "BUSINESS"->t("Entreprise","Business")
    "INSTITUTION"->t("Institution","Institution")
    else->code.replace('_',' ')
}

private fun payoutProviderLabel(code:String)=when(code){
    "MTN_MOMO"->"MTN MoMo"
    "ORANGE_MONEY"->"Orange Money"
    else->code.replace('_',' ')
}

internal fun statusLabel(code:String,t:DeskLanguage)=when(code.uppercase(java.util.Locale.ROOT)){
    "PAYABLE"->t("À verser","Payable")
    "ACTIVE"->t("Actif","Active")
    "PROPOSED"->t("Proposée","Proposed")
    "DEFERRED"->t("Reportée","Deferred")
    "ABANDONED"->t("Abandonnée","Abandoned")
    "SUSPENDED"->t("Suspendu","Suspended")
    "ASSIGNED"->t("Affecté","Assigned")
    "COMPLETED"->t("Terminé","Completed")
    "PAUSED"->t("En pause","Paused")
    "ARCHIVED"->t("Archivé","Archived")
    "VERIFIED"->t("Vérifié","Verified")
    "NOT_STARTED"->t("À démarrer","Not started")
    "VIEWED"->t("Consultée","Viewed")
    "SHORTLISTED"->t("Présélection","Shortlist")
    "SCREENING"->t("Examen","Screening")
    "INACTIVE"->t("Inactif","Inactive")
    "DRAFT","DISCOVERED"->t("Brouillon","Draft")
    "PUBLISHED"->t("Publiée","Published")
    "CLOSED"->t("Clôturé","Closed")
    "HIRED"->t("Embauche confirmée","Hired")
    "NEGOTIATION"->t("Négociation","Negotiation")
    "WITHDRAWN"->t("Candidature retirée","Application withdrawn")
    "OFFER_DECLINED"->t("Offre refusée","Offer declined")
    "OFFER_ACCEPTED"->t("Offre acceptée","Offer accepted")
    "COUNTERED"->t("Contre-proposition","Counteroffer made")
    "SENT"->t("Envoyée","Sent")
    "DECLINED"->t("Refusée","Declined")
    "APPROVED"->t("Approuvé","Approved")
    "PENDING"->t("En attente","Pending")
    "PENDING_PAYMENT"->t("En attente de paiement","Awaiting payment")
    "CREATED"->t("Créé","Created")
    "SUCCESSFUL"->t("Réussi","Successful")
    "PAID"->t("Payé","Paid")
    "FAILED"->t("Échec","Failed")
    "CANCELLED","CANCELED"->t("Annulé","Cancelled")
    "REFUNDED"->t("Remboursé","Refunded")
    "EXPIRED"->t("Expiré","Expired")
    "FREE"->t("Gratuit","Free")
    "TRIAL"->t("Période d’essai","Trial")
    "PROMO"->t("Offre promotionnelle","Promotion")
    "OPEN"->t("Ouvert","Open")
    "IN_PROGRESS"->t("En cours","In progress")
    "WAITING_USER"->t("Réponse attendue","Awaiting reply")
    "RESOLVED"->t("Résolu","Resolved")
    "SUBMITTED"->t("Envoyée","Submitted")
    "USER_REVIEW"->t("À vérifier","Review needed")
    "ACKNOWLEDGED"->t("Vue","Viewed")
    "INTERVIEW"->t("Entretien","Interview")
    "OFFER"->t("Proposition d’embauche","Job offer")
    "REJECTED"->t("Refusée","Declined")
    "ACCEPTED"->t("Acceptée","Accepted")
    else->code.replace('_',' ')
}

@Composable internal fun RecruiterOpening(row:JSONObject,t:DeskLanguage,secondary:String,select:()->Unit){
    Surface(shape=MaterialTheme.shapes.large,color=MaterialTheme.colorScheme.surface,
        modifier=Modifier.fillMaxWidth().padding(vertical=6.dp)){
        Column(Modifier.testTag("recruiter-opening").clickable(role=Role.Button,onClick=select)
            .padding(16.dp),verticalArrangement=Arrangement.spacedBy(10.dp)){
            val name=offerHeadline(row,row).ifBlank{t.talentText("Offre d’emploi","Job opening","فرصة عمل")}
            Text(name,style=MaterialTheme.typography.titleLarge,modifier=Modifier.semantics{heading()})
            if(secondary.isNotBlank())Text(offerText(secondary),color=MaterialTheme.colorScheme.onSurfaceVariant)
            if(row.field("status").isNotBlank())Text(statusLabel(row.field("status"),t),style=MaterialTheme.typography.labelLarge)
            OfferCounts(row,t)
        }
    }
}

@Composable internal fun OfferCounts(row:JSONObject,t:DeskLanguage){
    val unknown=t.talentText("Indisponible","Unavailable","غير متاح")
    val labels=listOf("views" to t.talentText("Vues","Views","المشاهدات"),
        "received" to t.talentText("Candidatures","Applications","طلبات التوظيف"),
        "openedCount" to t.talentText("Ouvertures enregistrées","Recorded opens","الطلبات المفتوحة"))
    Surface(color=AlphaDesign.Sapphire,contentColor=androidx.compose.ui.graphics.Color.White,shape=MaterialTheme.shapes.medium){
        Column(Modifier.fillMaxWidth()){
            Row(Modifier.fillMaxWidth().height(4.dp)){
                Spacer(Modifier.weight(4f).fillMaxHeight().background(AlphaDesign.BrandBlue))
                Spacer(Modifier.weight(1f).fillMaxHeight().background(AlphaDesign.Canary))
            }
            Column(Modifier.padding(14.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
                labels.forEach{(field,label)->
                    val count=row.field(field).toLongOrNull()?.takeIf{it>=0}?.toString()?:unknown
                    key(row.field("id"),field){
                        val caption=label+" · "+count
                        androidx.compose.runtime.CompositionLocalProvider(LocalContentColor provides
                            if(field=="received")AlphaDesign.Canary else androidx.compose.ui.graphics.Color.White){
                            Text(label+" · "+metricNumber(count),style=MaterialTheme.typography.titleMedium.copy(fontFeatureSettings="tnum"),
                                modifier=Modifier.testTag("offer-count-"+field).clearAndSetSemantics{
                                    text=androidx.compose.ui.text.AnnotatedString(caption)
                                })
                        }
                    }
                }
            }
        }
    }
}

internal fun acceptsJoblyPdf(job:JSONObject):Boolean{
    val profile=job.optJSONObject("applicationProfile")?:return false
    return job.opt("applicationReady")==true && profile.length()==2 &&
        profile.opt("channel")=="JOBLY" && profile.opt("adapterKey")=="JOBLY_ATS_CV_ONLY"
}

@Composable private fun JobForm(session:JoblySession,t:DeskLanguage,row:JSONObject?,busy:Boolean,write:(suspend ()->Unit)->Unit){
    var title by remember{mutableStateOf(row?.field("title").orEmpty())}
    var description by remember{mutableStateOf(row?.field("description").orEmpty())}
    var location by remember{mutableStateOf(row?.field("location").orEmpty())}
    var next by remember{mutableStateOf("")}
    var direct by remember(session,session.owner,row){mutableStateOf(false)}
    val canChoose=row==null && session.role=="recruiter" && !session.institutionOnly
    val scope=rememberCoroutineScope()
    var waiting by remember(session,session.owner){mutableStateOf(canChoose && session.recruiterDraft!=null)}
    var storing by remember{mutableStateOf(false)}
    var localNotice by remember{mutableStateOf("")}
    val editable=!busy && !storing && !waiting
    val hasText=title.isNotBlank() || description.isNotBlank() || location.isNotBlank()
    if(canChoose){
        if(waiting){
            Text(t("Brouillon local non publié. Vérifiez vos offres avant tout nouvel envoi.","Unpublished local draft. Check your jobs before submitting again."))
            OutlinedButton(enabled=!storing,onClick={
                session.recruiterDraft?.let{title=it.first;description=it.second;location=it.third}
                direct=false
                waiting=false
            }){Text(t("Reprendre le texte","Restore text"))}
        }
        if(!waiting && !busy && !storing){
            SideEffect{session.recruiterDraft=if(hasText)Triple(title,description,location) else null}
        }
        fun persist(value:Triple<String,String,String>?){
            storing=true
            scope.launch{
                try{
                    session.storeRecruiterDraft(value)
                    if(value==null){
                        title="";description="";location="";direct=false;waiting=false
                        localNotice=t("Brouillon local effacé.","Local draft cleared.")
                    }else localNotice=t("Copie chiffrée enregistrée sur cet appareil pendant sept jours.","Encrypted copy saved on this device for seven days.")
                }catch(e:CancellationException){throw e}
                catch(_:Exception){localNotice=t("Copie locale non modifiée. Vérifiez le stockage ou rouvrez votre session en cas de conflit.","Local copy unchanged. Check storage or reopen your session after a conflict.")}
                finally{storing=false}
            }
        }
        if(session.hasDraftStore()){
            OutlinedButton(enabled=editable && hasText,onClick={persist(Triple(title,description,location))}){
                Text(t("Conserver le texte sur cet appareil","Keep text on this device"))
            }
        }
        TextButton(enabled=!busy && !storing,onClick={persist(null)}){
            Text(t("Effacer le texte local","Clear local text"))
        }
        if(localNotice.isNotBlank())Text(localNotice)
    }
    val valid=title.isNotBlank() && description.isNotBlank() && editable
    fun save(status:String){
        val payload=JSONObject().put("title",title.trim()).put("description",description.trim()).put("location",location.trim())
        if(status.isNotBlank())payload.put("status",status)
        val requested=direct && canChoose
        if(requested)payload.put("joblyCvOnly",true)
        write{
            if(canChoose && session.hasDraftStore())session.storeRecruiterDraft(Triple(title,description,location))
            val url="/recruiter/jobs"+if(row!=null)"/"+localId(row.getString("id")) else ""
            val saved=session.call(url,if(row==null)"POST" else "PATCH",payload).getJSONObject("job")
            check(saved.field("id").isNotBlank() && (row==null || saved.field("id")==row.field("id")))
            check(saved.field("title")==title.trim() && (status.isBlank() || saved.field("status")==status))
            if(requested)check(acceptsJoblyPdf(saved))
            if(canChoose){
                // A confirmed server write must never be retried because a local purge failed.
                try{session.storeRecruiterDraft(null)}catch(e:CancellationException){throw e}
                catch(_:Exception){session.recruiterDraft=null}
            }
        }
    }
    if(row!=null){
        Text(statusLabel(row.field("status"),t),style=MaterialTheme.typography.titleMedium)
        OfferCounts(row,t)
    }
    OutlinedTextField(title,{title=it;localNotice=""},Modifier.fillMaxWidth().keepFieldVisible(),label={Text(t("Intitulé du poste","Job title"))},enabled=editable,singleLine=true)
    OutlinedTextField(location,{location=it;localNotice=""},Modifier.fillMaxWidth().keepFieldVisible(),label={Text(t("Lieu","Location"))},enabled=editable,singleLine=true)
    OutlinedTextField(description,{description=it;localNotice=""},Modifier.fillMaxWidth().keepFieldVisible(),label={Text("Description")},minLines=5,enabled=editable)
    if(canChoose){
        val choice=t("Accepter les candidatures en un clic avec le CV seul","Accept one-click applications with a CV only")
        Row(verticalAlignment=Alignment.CenterVertically){
            Checkbox(checked=direct,onCheckedChange={direct=it},enabled=editable,
                modifier=Modifier.testTag("jobly-cv-only").semantics{contentDescription=choice})
            Text(choice,modifier=Modifier.weight(1f))
        }
        if(direct)Text(t("Le candidat enverra son CV PDF à votre espace de recrutement Jobly. Aucune autre pièce ne sera demandée.",
            "Applicants will send their PDF CV to your Jobly recruitment workspace. No other documents will be requested."))
    }else if(row!=null && acceptsJoblyPdf(row)){
        Text(t("Candidature en un clic · CV PDF seul","One-click application · PDF CV only"))
    }
    Button(onClick={save(if(row==null)"draft" else "")},enabled=valid){
        Text(if(row==null)t("Enregistrer un brouillon","Save draft") else t("Enregistrer les modifications","Save changes"))
    }
    if(row!=null){
        val active=row.field("status")=="published"
        val label=if(active)t("Clôturer l’offre","Close job") else t("Publier l’offre","Publish job")
        OutlinedButton(onClick={next=if(active)"closed" else "published"},enabled=valid){Text(label)}
        if(next.isNotBlank())AlertDialog(onDismissRequest={next=""},title={Text(label+" ?")},text={Text(title)},
            confirmButton={TextButton(onClick={val status=next;next="";save(status)}){Text(label)}},
            dismissButton={TextButton(onClick={next=""}){Text(t("Annuler","Cancel"))}})
    }
}

@Composable private fun ThreadMessages(row:JSONObject,t:DeskLanguage){
    Text(row.field("subject"),style=MaterialTheme.typography.titleLarge)
    Text(statusLabel(row.field("status"),t))
    val messages=row.optJSONArray("messages")
    if(messages!=null)for(i in 0 until messages.length()){
        val m=messages.optJSONObject(i)?:continue
        if(m.optBoolean("isInternal"))continue
        HorizontalDivider()
        Text(m.field("authorRole")+" · "+deskLocalDate(m.field("createdAt"),t,showTime=false),style=MaterialTheme.typography.labelLarge)
        Text(m.field("body"))
    }
}

@Composable private fun TicketForm(session:JoblySession,t:DeskLanguage,row:JSONObject?,busy:Boolean,write:(suspend ()->Unit)->Unit){
    var subject by remember{mutableStateOf("")}
    var body by remember{mutableStateOf("")}
    var category by remember{mutableStateOf("GENERAL")}
    if(row==null){
        OutlinedTextField(subject,{subject=it.take(180)},Modifier.fillMaxWidth().keepFieldVisible(),singleLine=true,enabled=!busy,label={Text(t("Objet","Subject"))})
        val options=mapOf("GENERAL" to t("Général","General"),"ACCOUNT" to t("Compte","Account"),"PAYMENT" to t("Paiement","Payment"),
            "APPLICATION" to t("Candidature","Application"),"RECRUITER" to t("Recrutement","Recruiting"),"PARTNER" to t("Partenaire","Partner"),
            "MOBILITY" to t("Mobilité","Mobility"),"COMMUNITY" to t("Communauté","Community"),"TECHNICAL" to t("Technique","Technical"))
        Row(Modifier.horizontalScroll(rememberScrollState()),horizontalArrangement=Arrangement.spacedBy(8.dp)){
            options.forEach{(key,label)->FilterChip(category==key,{category=key},{Text(label)},enabled=!busy)}
        }
    }else ThreadMessages(row,t)
    OutlinedTextField(body,{body=it.take(5000)},Modifier.fillMaxWidth().keepFieldVisible(),label={Text("Message")},minLines=4,enabled=!busy)
    Button(enabled=!busy && (if(row==null)subject.trim().length>=4 && body.trim().length>=10 else body.trim().length>=2),
        onClick={write{
            if(row==null){
                val payload=JSONObject().put("subject",subject.trim()).put("category",category).put("description",body.trim())
                check(session.call("/support/tickets","POST",payload).getJSONObject("ticket").field("id").isNotBlank())
            }else{
                val id=localId(row.getString("id"))
                val response=session.call("/support/tickets/"+id+"/messages","POST",JSONObject().put("body",body.trim()))
                check(response.getJSONObject("message").field("ticketId")==id)
            }
        }}){Text(if(row==null)t("Envoyer au support","Send to support") else t("Répondre","Reply"))}
}

@Composable private fun DeskDetail(session:JoblySession,t:DeskLanguage,page:Desk,r:JSONObject,busy:Boolean,write:(suspend ()->Unit)->Unit,expired:()->Unit,open:(Desk)->Unit){
    if(page==Desk.CASES){ThreadMessages(r,t);AdminActions(session,t,page,r,busy,write);return}
    val title=entryTitle(page,r)
    if(session.role=="talent" && !session.institutionOnly){
        if(page!=Desk.JOBS && title.isNotBlank())TalentFeature(title)
    }else Text(title,style=MaterialTheme.typography.headlineSmall)
    when(page){
        Desk.EVENTS->{
            NamedValue(t("Lieu","Location"),r.field("location"))
            NamedValue(t("Début","Start"),deskLocalDate(r.field("startAt"),t))
            NamedValue(t("Fin","End"),deskLocalDate(r.field("endAt"),t))
            NamedValue(t("Description","Description"),r.field("description"))
            EventInfo(session,r,t,expired)
        }
        Desk.GROUPS->{
            NamedValue(t("Catégorie","Category"),r.field("category"))
            NamedValue(t("Ville","City"),r.field("city"))
            NamedValue(t("Pays","Country"),r.field("country"))
            NamedValue(t("Description","Description"),r.field("description"))
            CommunityInfo(session,r,t,busy,write)
        }
        Desk.DEALS->{
            val expires=r.field("expiresAt")
            val deadline=joblyDeadline(expires)
            val closed=session.deadlineClosed(deadline,t)
            NamedValue(t("Lieu","Location"),r.field("location").ifBlank{listOf(r.field("city"),r.field("country")).filter{it.isNotBlank()}.joinToString(", ")})
            NamedValue(t("Expiration","Expiry"),deskLocalDate(expires,t))
            val target=runCatching{java.net.URI(r.field("sourceUrl"))}.getOrNull()
            val handler=androidx.compose.ui.platform.LocalUriHandler.current
            var failed by remember(r){mutableStateOf(false)}
            if(closed){if(session.serverTime.bounds()!=null)DeskNotice(t("Ce bon plan a expiré.","This deal has expired."))}
            else if(target!=null && target.scheme.equals("https",true) && !target.host.isNullOrBlank() && target.rawUserInfo==null && (expires.isBlank() || deadline!=null)){
                OutlinedButton(onClick={failed=runCatching{
                    check(session.serverTime.before(deadline))
                    handler.openUri(target.toASCIIString())
                }.isFailure}){Text(t("Consulter sur ","View on ")+target.host)}
                if(failed)DeskNotice(t("Lien indisponible.","Link unavailable."))
            }
            NamedValue(t("Catégorie","Category"),r.field("category"))
            NamedValue(t("Description","Description"),r.field("description"))

        }
        Desk.CAMPUS->{
            NamedValue(t("Établissement","Institution"),r.field("institutionName").ifBlank{r.field("companyName")})
            NamedValue(t("Contrat","Contract"),r.field("contractType"))
            NamedValue(t("Catégorie","Category"),r.field("category"))
            val offer=runCatching{parseJobLink(BuildConfig.JOBLY_BASE_URL+r.field("href"),BuildConfig.JOBLY_BASE_URL)}.getOrNull()
            if(offer!=null && offer.first==r.field("id") && offer.second==r.field("source")){
                Button(onClick={
                    session.pendingOffer=JSONObject().put("id",offer.first).put("source",offer.second)
                    open(Desk.JOBS)
                }){Text(t("Voir l’offre et candidater","View job and apply"))}
            }
            NamedValue(t("Lieu","Location"),r.field("location"))
            NamedValue(t("Échéance","Deadline"),deskLocalDate(r.field("deadline"),t))
            NamedValue(t("Description","Description"),r.field("description"))

        }
        Desk.AMOB->{
            NamedValue("Code",r.field("code"))
            NamedValue("Budget",r.field("budgetTotal")+" "+r.field("currency"))
            NamedValue(t("Engagement","Commitment"),r.field("commitmentReference"))
            NamedValue(t("Vérifié le","Verified on"),deskLocalDate(r.field("commitmentVerifiedAt"),t))
        }
        Desk.PROGRAMS->{
            NamedValue(t("Code","Code"),r.field("code"))
            NamedValue(t("Début","Start"),deskLocalDate(r.field("startsAt"),t))
            NamedValue(t("Fin","End"),deskLocalDate(r.field("endsAt"),t))
            NamedValue(t("Description","Description"),r.field("description"))
            MobilityApplication(session,t,r,open,expired)
        }
        Desk.RADAR->{
            NamedValue(t("Lieu","Location"),r.field("location"))
            NamedValue(t("Contrat","Contract"),r.field("contractType"))
            NamedValue(t("Compatibilité (%)","Match (%)"),r.field("matchPercent"))

        }
        Desk.JOURNEY->{
            NamedValue(t("Description","Description"),r.field("description"))
            NamedValue(t("Poste visé","Target role"),r.field("targetRole"))
            NamedValue(t("Échéance en mois","Months to goal"),r.field("horizonMonths"))
            var editing by remember(r){mutableStateOf(false)}
            OutlinedButton(enabled=!busy,onClick={editing=!editing}){
                Text(if(editing)t("Annuler la modification","Cancel changes") else t("Modifier l’objectif","Edit goal"))
            }
            if(editing)DeskGoalForm(session,t,busy,write,r)
            NamedValue(t("Mise à jour","Updated"),deskLocalDate(r.field("updatedAt"),t))

        }
        Desk.LISTINGS->{
            NamedValue(t("Création","Created"),deskLocalDate(r.field("createdAt"),t))
            NamedValue(t("Mise à jour","Updated"),deskLocalDate(r.field("updatedAt"),t))
            NamedValue("Versions",r.optJSONArray("versions")?.length()?.toString().orEmpty())
            ListingExport(session,t,r,expired)
        }
        Desk.PROCESS->{
            NamedValue(t("Création","Created"),deskLocalDate(r.field("createdAt"),t))
            NamedValue(t("Mise à jour","Updated"),deskLocalDate(r.field("updatedAt"),t))
            NamedValue(t("Lettre","Letter"),r.field("letterText"))
            RecruitmentSelection(session,t,r,busy,write)
        }
        Desk.REPORTS->{
            NamedValue(t("Rapport","Report"),r.field("reportType"))
            NamedValue(t("Format","Format"),r.field("fileFormat"))
            NamedValue(t("Création","Created"),deskLocalDate(r.field("createdAt"),t))
            NamedValue(t("Fin du partage","Sharing expires"),deskLocalDate(r.field("shareExpiresAt"),t))

        }
        Desk.CODES->{
            NamedValue(t("Code","Code"),r.field("code"))
            NamedValue(t("Formule","Plan"),r.field("planCode"))
            NamedValue(t("Début","Start"),r.field("validFrom"))
            NamedValue(t("Expiration","Expiry"),deskLocalDate(r.field("expiresAt"),t))
            NamedValue(t("Utilisations","Uses"),r.field("redemptionsCount"))
            NamedValue(t("Limite","Limit"),r.field("maxRedemptions"))
            AdminActions(session,t,page,r,busy,write)

        }
        Desk.MODERATION->{
            NamedValue(t("Création","Created"),deskLocalDate(r.field("createdAt"),t))
            NamedValue(t("Description","Description"),r.field("description"))
            NamedValue(t("Communauté","Community"),r.optJSONObject("community")?.field("name").orEmpty())
            AdminActions(session,t,page,r,busy,write)
        }
        Desk.MANUAL->{
            EventReview(session,t,r,busy,write)
            NamedValue(t("Dépôt","Submitted"),deskLocalDate(r.field("submittedAt"),t))
            NamedValue(t("Montant","Amount"),r.field("amount"))
            NamedValue(t("Devise","Currency"),r.field("currency"))
            NamedValue(t("Opérateur","Provider"),r.field("provider"))

        }
        Desk.SMS->{
            NamedValue(t("Compte marchand","Merchant account"),r.field("merchantAccount"))
            NamedValue(t("État","Status"),statusLabel(r.field("status"),t))
            NamedValue(t("Code masqué","Masked code"),r.field("merchantCodeHint"))
            NamedValue(t("Mise à jour","Updated"),deskLocalDate(r.field("updatedAt"),t))

        }
        Desk.JOBS->DetailOffer(session,t,r,expired)
        Desk.MATCH->{
            Text(r.field("location"))
            DeskMatchGauge(r,t)
            val reasons=r.strings("why").map{deskReason(it,t)}.filter{it.isNotBlank()}.distinct()
            if(reasons.isNotEmpty())Text(reasons.joinToString(" · "))
            Text(r.field("description"))
            listOf("INTERESTED" to t("Ce poste m’intéresse","Interested"),"NOT_RELEVANT" to t("Ce poste ne me convient pas","Not relevant"),"APPLIED" to t("J’ai déjà postulé","Already applied")).forEach{(value,label)->
                OutlinedButton(enabled=!busy,onClick={write{
                    val payload=JSONObject().put("feedback",value).put("jobId",localId(r.getString("id"))).put("source","discovery")
                    val accepted=session.call("/opportunities","POST",payload)
                    check(accepted.getBoolean("ok") && accepted.field("jobId")==payload.getString("jobId")
                        && accepted.field("feedback")==value)
                }}){Text(label)}
            }
        }
        Desk.ALERTS->{
            Text(r.field("body"))
            Text(deskLocalDate(r.field("createdAt"),t))
            val link=r.field("link")
            val destination=when {
                link.startsWith("/jobs/") && session.role=="talent" -> Desk.JOBS
                link=="/recruiter/talents" || link.startsWith("/recruiter/talents/profile?userId=") -> Desk.PEOPLE
                link in setOf("/recruiter/candidatures","/recruiter/applications") -> Desk.INBOX
                link in setOf("/candidatures","/applications") -> Desk.FILES
                link=="/events" || link.startsWith("/events/") -> Desk.EVENTS
                link=="/communities" || link.startsWith("/communities/") -> Desk.GROUPS
                link=="/campus" || link.startsWith("/campus/") -> Desk.CAMPUS
                link.startsWith("/career") -> Desk.CAREER
                link.startsWith("/ai/") -> Desk.JIA
                link=="/abonnement" -> Desk.PLAN
                link=="/support" -> Desk.SUPPORT
                link=="/settings" -> Desk.SECURITY
                else -> null
            }
            if(destination!=null && destination in Desk.allowed(session.role))Button(enabled=!busy,onClick={write{
                val reply=session.call("/notifications","PATCH",JSONObject().put("id",localId(r.getString("id"))).put("open",true))
                if(reply.optBoolean("stale")||reply.field("destination").isBlank())throw JoblyFailure(410)
                val verified=reply.field("destination")
                check(verified==link)
                if(destination==Desk.JOBS)parseJobLink(BuildConfig.JOBLY_BASE_URL+verified,BuildConfig.JOBLY_BASE_URL).let{session.pendingOffer=JSONObject().put("id",it.first).put("source",it.second)}
                if(destination==Desk.PEOPLE && verified.startsWith("/recruiter/talents/profile?userId="))session.pendingTalent=localId(verified.substringAfter("?userId="))
                open(destination)
            }}){Text(t("Ouvrir","Open"))}
            if(r.isNull("readAt") && session.canDeferRead()){
                val id=r.field("id")
                if(runCatching{java.util.UUID.fromString(id).toString()==id}.getOrDefault(false))
                    DeferredReadPanel(session,t,expired,id)
            }
            if(r.isNull("readAt"))Button(enabled=!busy,onClick={write{
                val id=localId(r.getString("id"))
                val result=session.call("/notifications","PATCH",JSONObject().put("id",id)).getJSONObject("notification")
                check(result.field("id")==id && result.field("readAt").isNotBlank())
            }}){Text(t("Marquer comme lue","Mark as read"))}
        }
        Desk.RSET,Desk.SECURITY->{
            var confirm by remember{mutableStateOf(false)}
            Text(t("Dernière activité","Last activity")+" · "+deskLocalDate(r.field("lastSeenAt"),t))
            Text(r.field("userAgent"))
            if(!r.optBoolean("current",true) && r.optBoolean("active")){
                Button(enabled=!busy,onClick={confirm=true}){Text(t("Déconnecter cet appareil","Sign out this device"))}
                if(confirm)AlertDialog(onDismissRequest={confirm=false},title={Text(t("Révoquer cet accès ?","Revoke this session?"))},
                    text={Text(r.field("label"))},dismissButton={TextButton(onClick={confirm=false}){Text(t("Annuler","Cancel"))}},
                    confirmButton={TextButton(onClick={confirm=false;write{
                        val id=localId(r.getString("deviceId"))
                        val reply=session.call("/device-sessions/"+id,"DELETE")
                        check(reply.getBoolean("ok") && reply.field("revokedDeviceId")==id)
                    }}){Text(t("Déconnecter","Sign out"))}})
            }
        }
        Desk.FILES,Desk.INBOX,Desk.ATS->{
            Text(r.optJSONObject("job")?.field("companyName")?:r.field("jobTitle"))
            Text(statusLabel(r.field("status"),t),style=MaterialTheme.typography.titleLarge)
            if(page==Desk.FILES && session.role=="talent")TalentApplicationTrail(r,t)
            else mapOf("createdAt" to t("Création","Created"),"submittedAt" to t("Envoi","Submitted"),"viewedAt" to t("Consultation","Viewed"),"interviewAt" to t("Entretien","Interview")).forEach{(k,label)->
                if(r.field(k).isNotBlank())Text(label+" · "+deskLocalDate(r.field(k),t))
            }
            SelectionContainer{Text(t("Référence","Reference")+" · "+r.field("id"))}
            if(r.field("letterText").isNotBlank())Text(r.field("letterText"))
            if(page==Desk.FILES && r.field("status") in setOf("USER_REVIEW","PREPARED"))ReviewFile(t,session,r.field("id"),expired)
            if(page==Desk.FILES && r.field("recruiterJobId").isNotBlank())RecruitmentFile(t,session,r,expired)
            if(page==Desk.ATS || page==Desk.INBOX){
                DeskRecruiterPdf(session,t,r,busy,expired)
                for(next in listOf("INTERVIEW","OFFER","REJECTED").filter{it!=r.field("status")}){
                    ConfirmAction(t,statusLabel(next,t),entryTitle(page,r)+" · "+r.field("jobTitle")+"\n"+statusLabel(r.field("status"),t)+" → "+statusLabel(next,t),busy){
                        write{session.changeApplication(r.getString("id"),next)}
                    }
                }
            }
        }
        Desk.PEOPLE->ProfileDetails(session,t,r,expired)
        Desk.SPACES->{
            val enabled=r.opt("enabled") as? Boolean
            Text(r.field("code"))
            val updated=deskLocalDate(r.field("updatedAt"),t).ifBlank{t("Date indisponible","Date unavailable")}
            Text(t("Mise à jour","Last update")+" · "+updated)
            if(enabled!=null)ConfirmAction(t,if(enabled)t("Désactiver","Disable") else t("Activer","Enable"),r.field("label"),busy){
                write{
                    check(session.role=="admin")
                    val code=localId(r.getString("code"))
                    val res=session.call("/admin/workspaces",if(enabled)"DELETE" else "POST",JSONObject().put("code",code)).getJSONObject("workspace")
                    check(res.field("code")==code && res.getBoolean("enabled")!=enabled)
                }
            }
        }
        Desk.ACCOUNTS->ManagedAccount(t,session,r,expired)
        else->Unit
    }
}

@Composable private fun DetailOffer(session:JoblySession,t:DeskLanguage,row:JSONObject,expired:()->Unit){
    val id=row.field("id")
    val source=row.field("source")
    var job by remember(row){mutableStateOf<JSONObject?>(null)}
    var decision by remember(row){mutableStateOf<JSONObject?>(null)}
    var issue by remember(row){mutableStateOf("")}
    var sending by remember(row){mutableStateOf(false)}
    var reload by remember(row){mutableIntStateOf(0)}
    val scope=rememberCoroutineScope()
    fun fail(e:Exception){
        if(e is JoblyFailure && e.status==401)expired() else issue=t.error(e)
    }
    LaunchedEffect(row,reload){
        issue=""
        decision=null
        job=null
        try{
            require(source in setOf("recruiter","discovery"))
            val result=session.call("/jobs/"+localId(id)+"?source="+source)
            val detail=result.getJSONObject("job")
            require(result.field("source")==source && detail.field("id")==id)
            job=detail
        }catch(e:CancellationException){throw e}
        catch(e:Exception){fail(e)}
    }
    val info=job
    if(info!=null){
        val end=listOfNotNull(joblyDeadline(info.field("deadline")),joblyDeadline(info.field("expirationAt"))).minOrNull()
        val clockClosed=session.deadlineClosed(end,t)
        val archived=info.optBoolean("platformExpired") || info.optBoolean("deadlineExpired") || info.field("offerStatus")=="EXPIRED"
        val definite=archived || (end!=null && end>0L && (session.serverTime.bounds()?.earliest?:0L)>=end)
        TalentOfferContent(info,row,t,source,definite,archived || clockClosed){
            session.role=="talent" && !archived && session.serverTime.before(end)
        }
        if(session.role=="talent" && !session.institutionOnly)OfferActions(session,t,source,id,info,end,archived || clockClosed,expired)
        if(!definite && clockClosed)TextButton(onClick={reload++}){Text(t.talentText("Vérifier la date","Check date","التحقق من التاريخ"))}
        if(!definite)TalentSectionLabel(t.talentText("Candidature","Application","طلب التوظيف"))
        if(source=="recruiter"){
            LaunchedEffect(info){
                try{
                    withFrameNanos{}
                    withFrameNanos{}
                    val result=session.internalOffer(id,"prepare")
                    decision=result
                    if(result.field("revision").isNotBlank())session.internalOffer(id,"render",result)
                }catch(e:CancellationException){throw e}
                catch(e:Exception){if(decision==null || (e as? JoblyFailure)?.status==401)fail(e)}
            }
            val status=decision
            if(status!=null)when(status.field("state")){
                "READY"->{
                    Text("CV · "+status.field("file")+" · "+deskCvVersion(status.field("version"),t))
                    Text(t("Ce PDF sera envoyé au recruteur de cette offre.","This PDF will be sent to the recruiter for this job."))
                    Text(t("Une copie privée reste attachée à cette candidature même si vous remplacez votre CV.",
                        "A private copy stays with this application even if you replace your CV."))
                    Button(enabled=!sending && !archived && !clockClosed && status.field("file").isNotBlank() && issue.isBlank(),
                        colors=ButtonDefaults.buttonColors(containerColor=AlphaDesign.Canary,contentColor=AlphaDesign.Ink),onClick={
                        if(!sending && !archived && session.serverTime.before(end)){
                            sending=true
                            scope.launch{
                                try{decision=session.internalOffer(id,"apply",status)}
                                catch(e:CancellationException){throw e}
                                catch(e:Exception){
                                    if((e as? JoblyFailure)?.status==401)expired()
                                    else issue=t("Envoi non confirmé. Vérifiez vos candidatures avant de réessayer.","No confirmation. Check your applications before retrying.")
                                }finally{sending=false}
                            }
                        }
                    },modifier=Modifier.fillMaxWidth().testTag("desk-apply")){Text(t("Postuler en un clic","Apply in one click"))}
                    if(sending)LinearProgressIndicator(Modifier.fillMaxWidth())
                }
                "RECEIVED"->SelectionContainer{
                    Text(t.talentText("Candidature reçue","Application received","تم استلام الطلب")+" · "+status.field("reference")+" · "+deskLocalDate(status.field("submittedAt"),t),
                        Modifier.semantics{liveRegion=LiveRegionMode.Polite},style=MaterialTheme.typography.titleMedium)
                }
                "EXISTING"->Text(t("Un dossier existe déjà. Consultez vos candidatures.","An application exists. Check your applications."))
                "CV_REQUIRED"->Text(t("Ajoutez votre PDF dans Mes CV.","Add your PDF in My CVs."))
                "CLOSED"->Text(t("Offre clôturée.","Job closed."))
                "QUOTA"->Text(t("Quota hebdomadaire atteint.","Weekly quota reached."))
                "STALE"->TextButton(onClick={reload++}){Text(t("Actualiser le dossier","Refresh application"))}
                else->Text(t("Candidature directe indisponible pour cette offre.","Direct application not available for this job."))
            }
        }else if(!definite)Text(t.talentText("Offre externe. Consultez les modalités de candidature de l’annonce.","External job. Check the application instructions in the listing.","راجع طريقة التقديم في الإعلان الخارجي."))
    }else if(issue.isBlank())LinearProgressIndicator(Modifier.fillMaxWidth())
    if(issue.isNotBlank()){
        DeskNotice(issue)
        TextButton(onClick={reload++}){Text(t("Vérifier à nouveau","Check again"))}
    }
}

@Composable private fun DeskSummary(page:Desk,data:JSONObject,t:DeskLanguage,open:(Desk)->Unit,session:JoblySession,busy:Boolean,write:(suspend ()->Unit)->Unit,expired:()->Unit,refresh:()->Unit){
    val missing=t("Indisponible","Unavailable")
    Column(verticalArrangement=Arrangement.spacedBy(if(page==Desk.JIA)8.dp else 14.dp)){
        when(page){
            Desk.SETUP,Desk.INDEX,Desk.EXTENSION,Desk.PASS,Desk.REQUEST,Desk.PUBLISH,Desk.INSTITUTE,Desk.INST_MOB,Desk.PROVIDER,Desk.DEMAND,Desk.FOLDERS,Desk.FUND,Desk.HOUSING,Desk.TRIPS,Desk.CHECKS,Desk.STATS->DirectTools(page,data,t,session,open,expired)
            Desk.HELPER->{
                Text(t("Collez la question du formulaire. Relisez la suggestion avant de la copier dans le champ voulu.","Paste the form question. Review the suggestion before copying it into the intended field."))
                CareerCoach(page,t,session,expired)
            }
            Desk.START_COMPANY->{
                Text(t("Renseignez les coordonnées de l’entreprise qui publie vos offres.","Enter the contact details of the company posting jobs."))
                val profile=data.optJSONObject("profile")
                if(profile==null)Text(missing) else EditProfile(true,profile,t,session,busy,write,true)
            }
            Desk.SHARE_JOB->{
                Text(t("Collez le texte de l’annonce et les questions du recruteur. Retirez les informations privées avant validation.","Paste the job posting and questions. Remove private details before confirming."))
                CareerCoach(page,t,session,expired)
            }
            Desk.OFFLINE->{
                DeferredReadPanel(session,t,expired)
                Text(t("Listes en lecture seule. Restauration sur cet appareil après connexion au même compte, pendant sept jours. Effacement à la déconnexion.","Read only. Lists can be restored on this device for seven days after signing in to the same account. Cleared on sign-out."))
                if(session.recent.isEmpty())Text(t("Aucune liste consultée.","No lists viewed."))
                session.recent.forEach{(dest,snapshot)->
                    Text(t.name(dest),style=MaterialTheme.typography.titleLarge)
                    Text(deskDateTime(snapshot.first,t.english))
                    snapshot.second.forEach{line->Text(line)}
                    OutlinedButton(onClick={open(dest)}){Text(t("Recharger en ligne","Reload online"))}
                }
            }
            Desk.TRANSVERSAL->{
                NamedValue(t("Généré le","Generated"),deskLocalDate(data.field("generatedAt"),t))
                if(data.optJSONArray("layers")==null)Text(missing)
                else if(data.rows("layers").isEmpty())Text(t("Aucune analyse disponible pour le moment.","No insights are available yet."))
                else data.rows("layers").forEach{row->
                    NamedValue(row.field("layer"),row.field("summary"))
                    Text(t("Confiance","Confidence")+" · "+row.field("confidence"))
                }
            }
            Desk.PARTNER_START->{
                NamedValue(t("Convention","Agreement"),data.field("termsVersion"))
                NamedValue("KYC",partnerKycLabel(data.optJSONObject("kyc")?.field("status").orEmpty(),t))
                NamedValue(t("Type de partenaire","Partner type"),partnerTypeLabel(data.optJSONObject("partner")?.field("partnerType").orEmpty(),t))
                Button(onClick={open(Desk.KYC)}){Text(t.name(Desk.KYC))}
                PartnerKycForm(session,t,data,busy,write)
            }
            Desk.CREATE_PARTNER->NewPartner(t,session,busy,write)
            Desk.INTERVIEW,Desk.LEARN,Desk.WRITER->CareerCoach(page,t,session,expired)
            Desk.ORIGINAL->OriginalCv(session,t,data,busy,write)
            Desk.CVS->{
                val user=data.optJSONObject("user")
                TalentFeature(user?.field("cvOriginalFileName").orEmpty().ifBlank{t.talentText("Aucun CV original","No original résumé","لا توجد سيرة ذاتية أصلية")})
                NamedValue(t("Dernier dépôt","Last upload"),deskLocalDate(user?.field("cvOriginalUploadedAt").orEmpty(),t,showTime=false))
                TalentRouteAction(Desk.ORIGINAL,t,open)
                TalentRouteAction(Desk.CV,t,open)
                if(user!=null)DeskCvStudio(session,t,data,expired)
            }
            Desk.CV->{
                val profile=data.optJSONObject("profile")
                data.optJSONObject("user")?.field("displayName")?.takeIf{it.isNotBlank()}?.let{Text(it,style=MaterialTheme.typography.titleLarge)}
                profile?.field("headline")?.takeIf{it.isNotBlank()}?.let{Text(it)}
                profile?.field("summary")?.takeIf{it.isNotBlank()}?.let{Text(it)}
                for((key,label) in mapOf("experiences" to t("Expériences","Experience"),"education" to t("Formation","Education"),"skills" to t("Compétences","Skills"))){
                    TalentSectionLabel(label)
                    val entries=data.optJSONArray(key)
                    if(entries==null)Text(missing)
                    else if(entries.length()==0)Text(t("Aucun élément","No entries"))
                    else for(i in 0 until entries.length()){
                        val row=entries.optJSONObject(i)?:continue
                        Text(listOf("title","company","school","degree","name","level","description").map{row.field(it)}.filter{it.isNotBlank()}.joinToString(" · "))
                    }
                }
                OutlinedButton(onClick={open(Desk.PROFILE)}){Text(t.name(Desk.PROFILE))}
            }
            Desk.MOBILITY->{
                Text(t("Rechercher un programme ou suivre le dernier dossier déposé.","Find a program or track the latest application."))
                for(dest in listOf(Desk.REQUEST,Desk.STATUS,Desk.PROGRAMS,Desk.PASS))TalentRouteAction(dest,t,open)
            }
            Desk.STATUS->{
                val request=data.optJSONObject("request")
                if(request==null)Text(if(data.optBoolean("empty"))t("Aucun dossier déposé.","No request yet.") else missing)
                else{
                    NamedValue(t("Dossier","Request"),request.field("id"))
                    NamedValue(t("Statut","Status"),statusLabel(request.field("status"),t))
                    NamedValue(t("Date","Date"),deskLocalDate(request.field("createdAt"),t,showTime=false))
                    val decision=data.optJSONObject("decision")
                    NamedValue(t("Décision","Decision"),statusLabel(decision?.field("status").orEmpty(),t))
                    Text(decision?.field("reason").orEmpty())
                    MobilityFunding(data,t,open)
                    val costs=data.optJSONArray("costs")
                    if(costs!=null)for(i in 0 until costs.length()){
                        val cost=costs.optJSONObject(i)?:continue
                        NamedValue(cost.field("category"),cost.field("amount")+" "+cost.field("currency"))
                    }
                }
            }
            Desk.MARKET->{
                TalentMarketMetrics(data,t,missing)
                if(data.optJSONArray("jobs")!=null)Button(onClick={open(Desk.JOBS)}){Text(t.talentName(Desk.JOBS))}
            }
            Desk.GPS->{
                val current=data.field("currentLevelLabel")
                val target=data.field("targetLevelLabel")
                if(current.isNotBlank())NamedValue(t("Niveau actuel","Current level"),current)
                if(target.isNotBlank())NamedValue(t("Objectif","Goal"),target)
                data.field("nextBestAction").takeIf{it.isNotBlank()}?.let{Text(it)}
                if(data.optJSONArray("roadmap")==null)Text(missing)
                else if(data.rows("roadmap").isEmpty()){
                    Text(t("Aucune étape calculée. Vérifiez vos expériences et votre objectif professionnel.","No steps yet. Check your experience and career goal."))
                    OutlinedButton(onClick={open(Desk.PROFILE)}){Text(t.name(Desk.PROFILE))}
                } else data.rows("roadmap").forEachIndexed{i,row->
                    NamedValue((i+1).toString()+" · "+row.field("title"),row.field("action").ifBlank{"—"})
                }
                Button(onClick={open(Desk.GAP)}){Text(t.name(Desk.GAP))}
            }
            Desk.GAP->{
                if(data.optJSONArray("gap")==null)Text(missing)
                else if(data.strings("gap").isEmpty())Text(t("Aucun écart calculé.","No gaps identified."))
                else data.strings("gap").forEachIndexed{i,reason->Text((i+1).toString()+" · "+reason)}
                Button(onClick={open(Desk.READY)}){Text(t.name(Desk.READY))}
            }
            Desk.READY->{
                ReadinessDial(data,t,missing)
                val dims=data.optJSONObject("dimensions")
                if(dims!=null)for(key in dims.keys()){
                    val d=dims.optJSONObject(key)?:continue
                    var show by remember(key){mutableStateOf(false)}
                    OutlinedButton(onClick={show=!show}){Text(key+" · "+d.field("score").ifBlank{missing})}
                    d.field("score").toFloatOrNull()?.takeIf{it in 0f..100f}?.let{score->
                        TalentMetricBar(score)
                    }
                    if(show)d.strings("evidence").forEach{Text(it)}
                }
            }
            Desk.JIA,Desk.AJIA->{
                if(page==Desk.JIA)CareerCoach(page,t,session,expired)
                else DeskAdminChat(session,t,expired)
                val messages=data.optJSONArray("messages")
                val title=data.optJSONObject("conversation")?.field("title").orEmpty()
                if(page==Desk.JIA){
                    Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically){
                        Text(title.ifBlank{t.talentText("Historique","History","المحادثات السابقة")},style=MaterialTheme.typography.titleMedium,
                            modifier=Modifier.weight(1f).semantics{heading()})
                        TextButton(onClick=refresh,enabled=LocalJiaForm.current?.busy!=true,modifier=Modifier.testTag("jia-refresh")){Text(t.talentText("Actualiser","Refresh","تحديث"))}
                    }
                }else Text(title.ifBlank{t("Historique","History")},style=MaterialTheme.typography.titleLarge)
                if(messages==null)Text(missing)
                else if(messages.length()==0)Text(t.talentText("Aucun échange.","No messages.","لا توجد رسائل بعد."))
                else {
                    if(data.optBoolean("hasMore"))Text(t("Les messages les plus récents sont affichés.","Showing recent messages."))
                    for(i in 0 until messages.length()){
                        val message=messages.optJSONObject(i)?:continue
                        HorizontalDivider()
                        NamedValue(if(message.field("role").equals("user",true))t("Vous","You") else "J’IA",message.field("content"))
                    }
                }
            }
            Desk.AGREEMENT->{
                NamedValue("Version",data.field("termsVersion"))
                val a=data.optJSONObject("agreement")
                if(a==null)Text(t("Aucune convention enregistrée.","No agreement on file."))
                else{
                    NamedValue(t("Entreprise","Company"),a.field("companyName"))
                    NamedValue(t("Acceptée le","Accepted on"),deskLocalDate(a.field("acceptedAt"),t))
                    NamedValue(t("Durée en mois","Months"),a.field("payrollDeductionMonths"))
                }
                NamedValue(t("Conditions","Terms"),data.field("terms"))
                AgreementConsent(session,t,data,busy,write)
            }
            Desk.VISIBILITY->{
                val visible=data.opt("publicDiscoverable") as? Boolean
                if(visible==null)Text(missing) else{
                    Text(if(visible)t("Profil visible des recruteurs","Visible to recruiters") else t("Profil masqué","Profile hidden"))
                    ConfirmAction(t,if(visible)t("Masquer mon profil","Hide my profile") else t("Rendre mon profil visible","Show my profile"),
                        if(visible)t("Retirer votre profil des recherches ?","Remove your profile from search?") else t("Les recruteurs pourront consulter votre profil et vos expériences.","Recruiters will be able to view your profile and experience."),busy){
                        write{session.changeVisibility(!visible)}
                    }
                }
            }
            Desk.CAREER->{
                ReadinessDial(data,t,missing)
                if(data.optJSONArray("roadmap")!=null){
                    val steps=data.rows("roadmap")
                    steps.forEachIndexed{index,step->
                        Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min),horizontalArrangement=Arrangement.spacedBy(14.dp)){
                            Column(Modifier.fillMaxHeight(),horizontalAlignment=Alignment.CenterHorizontally){
                                Surface(shape=androidx.compose.foundation.shape.CircleShape,color=MaterialTheme.colorScheme.primaryContainer){
                                    Text((index+1).toString(),Modifier.padding(10.dp),style=MaterialTheme.typography.titleSmall)
                                }
                                if(index<steps.lastIndex)Box(Modifier.width(3.dp).weight(1f).background(MaterialTheme.colorScheme.primary))
                            }
                            Column(Modifier.weight(1f).padding(bottom=16.dp)){
                                Text(step.field("title"),Modifier.semantics{heading()},style=MaterialTheme.typography.titleMedium)
                                Text(step.field("action"),color=MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                    }
                }
                data.strings("gap").forEach{Text(it)}
                listOf(Desk.BRAIN,Desk.GAP,Desk.GPS,Desk.JOURNEY,Desk.READY).forEach{dest->
                    TalentRouteAction(dest,t,open)
                }
            }
            Desk.BRAIN->{
                MissionList(session,t,busy,write,expired)
                OutlinedButton(onClick={open(Desk.JOURNEY)}){Text(t.name(Desk.JOURNEY))}
                val context=data.optJSONObject("context")
                for((key,title) in listOf("goals" to t("Objectifs","Goals"),"missions" to "Missions","reviews" to t("Bilans","Reviews"))){
                    Text(title,style=MaterialTheme.typography.titleLarge)
                    val entries=context?.optJSONArray(key)
                    if(entries==null)Text(missing)
                    else if(entries.length()==0)Text(t("Aucun élément.","No entries."))
                    else for(i in 0 until entries.length()){
                        val entry=entries.optJSONObject(i)?:continue
                        Text(listOf("title","label","name","description","status").map{if(it=="status")statusLabel(entry.field(it),t) else entry.field(it)}.filter{it.isNotBlank()}.distinct().joinToString(" · ").ifBlank{missing})
                    }
                }
            }
            Desk.PROFILE->{
                val profile=data.optJSONObject("profile")
                val display=data.optJSONObject("user")?.field("displayName").orEmpty()
                val headline=profile?.field("headline").orEmpty()
                if(display.isNotBlank())TalentFeature(display,headline)
                else if(headline.isNotBlank())Text(headline,style=MaterialTheme.typography.titleLarge)
                listOf("location","summary").mapNotNull{key->profile?.field(key)?.takeIf{it.isNotBlank()}}.forEach{Text(it)}
                DeskProfilePhoto(session,t,busy,expired)
                if(profile!=null)EditProfile(false,profile,t,session,busy,write)
                Text(profile?.strings("targetRoles")?.joinToString(" · ").orEmpty())
                if(data.optJSONArray("experiences")!=null)data.rows("experiences").forEach{Text(it.field("title")+" · "+it.field("company"))}
            }
            Desk.COMPANY->data.optJSONObject("profile")?.let{EditProfile(true,it,t,session,busy,write)}?:Text(missing)
            Desk.GMAIL->{
                val linked=data.opt("connected") as? Boolean
                val browserReturn=rememberGmailReturn(session,refresh)
                val context=androidx.compose.ui.platform.LocalContext.current
                val scope=rememberCoroutineScope()
                var waiting by remember{mutableStateOf(false)}
                var feedback by remember{mutableStateOf("")}
                when(linked){
                    null->Text(t("État de la connexion indisponible.","Connection status unavailable."))
                    true->{
                        Text(t("Compte connecté","Account connected"))
                        NamedValue("E-mail",data.field("email"))
                        NamedValue(t("Connexion","Connected"),deskLocalDate(data.field("connectedAt"),t))
                        ConfirmAction(t,t("Dissocier Gmail","Disconnect Gmail"),
                            t("Jobly supprimera la liaison avec ce compte. Vos messages resteront dans Gmail.","Jobly will unlink this account. Your messages will stay in Gmail."),busy){
                            write{session.disconnectGmail()}
                        }
                    }
                    false->{
                        Text(t("Aucun compte connecté","No connected account"))
                        Text(t("Autorisez l’envoi depuis votre adresse Gmail dans le navigateur. Au retour, Jobly vérifiera la connexion. Si besoin, appuyez sur Actualiser.",
                            "Allow sending from your Gmail address in the browser. Jobly checks the connection when you return. Tap Refresh if needed."))
                        Button(enabled=!busy && !waiting,onClick={
                            if(!waiting){
                                waiting=true
                                feedback=""
                                scope.launch{
                                    try{
                                        val consent=session.gmailConsent()
                                        val intent=android.content.Intent(android.content.Intent.ACTION_VIEW,android.net.Uri.parse(consent))
                                        intent.addCategory(android.content.Intent.CATEGORY_BROWSABLE)
                                        intent.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)
                                        browserReturn?.start()
                                        try{context.startActivity(intent)}
                                        catch(e:Exception){browserReturn?.cancel();throw e}
                                    }catch(e:CancellationException){throw e}
                                    catch(e:android.content.ActivityNotFoundException){feedback=t("Navigateur indisponible.","Browser unavailable.")}
                                    catch(e:Exception){if(e is JoblyFailure && e.status==401)expired() else feedback=t.error(e)}
                                    finally{waiting=false}
                                }
                            }
                        }){Text(t("Connecter Gmail","Connect Gmail"))}
                        if(waiting)LinearProgressIndicator()
                        if(feedback.isNotBlank())DeskNotice(feedback)
                    }
                }
            }
            Desk.PSET,Desk.KYC->{
                NamedValue("KYC",partnerKycLabel(data.field("kyc"),t))
                NamedValue(t("Paiement","Payment"),payoutProviderLabel(data.field("payout")))
                NamedValue(t("Conditions","Terms"),data.field("termsVersion"))
                if(page==Desk.PSET){
                    OutlinedButton(onClick={open(Desk.BUSINESS)}){Text(t("Modifier les coordonnées de versement","Edit payout details"))}
                    OutlinedButton(onClick={open(Desk.SECURITY)}){Text(t.name(Desk.SECURITY))}
                    OutlinedButton(onClick={open(Desk.ALERTS)}){Text(t.name(Desk.ALERTS))}
                }else OutlinedButton(onClick={open(Desk.PARTNER_START)}){Text(t.name(Desk.PARTNER_START))}
            }
            Desk.ID->{
                val username=data.optJSONObject("user")?.field("username").orEmpty()
                Surface(Modifier.fillMaxWidth(),color=AlphaDesign.Sapphire,contentColor=androidx.compose.ui.graphics.Color.White,shape=MaterialTheme.shapes.large){
                    Column(Modifier.padding(20.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
                        Text(t("Mon identifiant Jobly","My Jobly ID"),Modifier.semantics{heading()},style=MaterialTheme.typography.titleMedium,color=AlphaDesign.Canary)
                        SelectionContainer{Text(username.ifBlank{missing},style=MaterialTheme.typography.headlineMedium)}
                    }
                }
                if(username.isNotBlank())Text(t("Utilisez cet identifiant pour vous connecter. Gardez votre mot de passe privé.","Use this ID to sign in. Keep your password private."))
            }
            Desk.PLAN->{
                val sub=data.optJSONObject("subscription")
                Text(sub?.field("planCode").orEmpty().ifBlank{missing},style=MaterialTheme.typography.headlineMedium)
                sub?.field("status")?.takeIf{it.isNotBlank()}?.let{Text(statusLabel(it,t))}
                deskLocalDate(sub?.field("currentPeriodEnd").orEmpty(),t,showTime=false).takeIf{it.isNotBlank()}?.let{Text(it)}
                PlanDetails(data,t,open)
                TalentRenewal(session,t,expired)
            }
            Desk.PAY->{
                val totals=data.optJSONObject("totals")
                for((key,label) in mapOf("payable" to t("À payer","Payable"),"paid" to t("Déjà payé","Paid"),"pending" to t("En attente","Pending"))){
                    Text(label)
                    Text(totals?.field(key).orEmpty().let{if(it.isBlank())missing else "$it XAF"},style=MaterialTheme.typography.headlineMedium)
                }
                val payout=data.optJSONObject("payoutDetails")
                val phone=payout?.field("phone").orEmpty()
                if(phone.length>=4)Text(payout?.field("provider").orEmpty()+" · •••• "+phone.takeLast(4))
                OutlinedButton(onClick={open(Desk.BUSINESS)}){Text(t("Coordonnées de versement","Payout details"))}
                Text(t("Historique des commissions","Commission history"),style=MaterialTheme.typography.titleLarge)
                val payments=data.rows("history")
                if(payments.isEmpty())Text(t("Aucune commission enregistrée.","No commissions recorded."))
                for(payment in payments){
                    Text(payment.field("event")+" · "+deskLocalDate(payment.field("createdAt"),t,showTime=false))
                    Text(payment.field("amount")+" XAF · "+statusLabel(payment.field("status"),t))
                    HorizontalDivider()
                }
            }
            Desk.REFERRAL->{
                data.field("code").takeIf{it.isNotBlank()}?.let{code->SelectionContainer{Text(code,style=MaterialTheme.typography.headlineMedium)}}
                if(data.field("link").isBlank())Text(t("Votre lien de parrainage n’est pas encore disponible.","Your referral link is not yet available."))
                else SelectionContainer{Text(data.field("link"))}
                val context=androidx.compose.ui.platform.LocalContext.current
                val referral=data.field("link")
                if(referral.startsWith("https://"))OutlinedButton(onClick={
                    val send=android.content.Intent(android.content.Intent.ACTION_SEND).apply{
                        type="text/plain"
                        putExtra(android.content.Intent.EXTRA_TEXT,referral)
                    }
                    context.startActivity(android.content.Intent.createChooser(send,t("Partager mon lien","Share my link")))
                }){Text(t("Partager mon lien","Share my link"))}
                Text("KYC · "+partnerKycLabel(data.field("referralKyc"),t))
            }
            Desk.BUSINESS->{
                val partner=data.optJSONObject("partner")
                Text(partnerTypeLabel(partner?.field("partnerType").orEmpty(),t).ifBlank{missing})
                Text("KYC · "+partnerKycLabel(partner?.field("kycStatus").orEmpty(),t))
                partner?.field("payoutProvider")?.takeIf{it.isNotBlank()}?.let{
                    Text(t("Versement actuel","Current payout method")+" · "+payoutProviderLabel(it))
                }
                if(partner!=null && session.role=="partner"){
                    var provider by remember(partner){mutableStateOf(partner.field("payoutProvider"))}
                    var phone by remember(partner){mutableStateOf("")}
                    val normalized=phone.replace("-","").replace(" ","")
                    val carriers=mapOf("MTN_MOMO" to "MTN MoMo","ORANGE_MONEY" to "Orange Money")
                    val savedPhone=partner.field("payoutPhone")
                    if(savedPhone.length>=4)NamedValue(t("Numéro enregistré","Saved number"),"•••• "+savedPhone.takeLast(4))
                    Text(t("Coordonnées de versement","Payout details"))
                    carriers.forEach{(key,label)->
                        FilterChip(selected=provider==key,onClick={provider=key},enabled=!busy,label={Text(label)})
                    }
                    OutlinedTextField(phone,{phone=it.take(30)},Modifier.fillMaxWidth().keepFieldVisible(),enabled=!busy,singleLine=true,
                        keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Phone),label={Text(t("Nouveau numéro","New phone number"))})
                    if(provider in carriers && normalized.matches(Regex("[+]?[0-9]{7,15}"))){
                        ConfirmAction(t,t("Modifier le versement","Update payout details"),
                            t("Confirmer les prochaines coordonnées de versement","Confirm future payout details")+" · "+carriers[provider]+" · "+normalized,busy){
                            val chosen=provider
                            write{
                                val reply=session.call(Desk.BUSINESS.api,"PUT",JSONObject().put("payoutProvider",chosen).put("payoutPhone",normalized))
                                check(reply.getBoolean("ok") && reply.field("payoutProvider")==chosen)
                            }
                        }
                    }else if(phone.isNotEmpty())Text(t("Sélectionnez un opérateur et saisissez 7 à 15 chiffres.","Select a provider and enter 7 to 15 digits."))
                }
            }
            Desk.FINANCE->{
                Text(deskLocalDate(data.field("snapshotAt"),t))
                val sources=data.optJSONObject("sources")
                for((key,label) in mapOf("payments" to t("Paiements","Payments"),"manualProofs" to t("Justificatifs","Receipts"),"subscriptions" to t("Abonnements","Subscriptions"),"commissions" to "Commissions","mobilityTransactions" to t("Mobilité","Mobility"),"smsReceipts" to "SMS")){
                    val source=sources?.optJSONObject(key)
                    Text(label,style=MaterialTheme.typography.titleMedium)
                    Text(if(source?.optBoolean("available")==true)source.field("total").ifBlank{missing} else missing)
                }
            }
            else->Unit
        }
    }
}

@Composable private fun NamedValue(label:String,value:String){
    if(value.isNotBlank()){
        Text(label,style=MaterialTheme.typography.labelLarge,color=MaterialTheme.colorScheme.primary)
        SelectionContainer{Text(value)}
    }
}

@Composable private fun EventInfo(session:JoblySession,row:JSONObject,t:DeskLanguage,expired:()->Unit){
    var event by remember(row){mutableStateOf<JSONObject?>(null)}
    var error by remember(row){mutableStateOf("")}
    var attempt by remember(row){mutableStateOf(0)}
    LaunchedEffect(row,attempt){
        try{event=session.call("/events/"+localId(row.getString("id"))).getJSONObject("event")}
        catch(e:CancellationException){throw e}
        catch(e:Exception){error=t.error(e)}
    }
    if(error.isNotBlank()){
        DeskNotice(error)
        OutlinedButton(onClick={error="";attempt++}){Text(t("Réessayer","Retry"))}
    }else if(event==null)LinearProgressIndicator(Modifier.fillMaxWidth())
    event?.let{e->
        NamedValue(t("Lieu","Venue"),e.field("venue"))
        NamedValue("Mode",when(val mode=e.field("mode")){
            "PHYSICAL","IN_PERSON"->t("En présentiel","In person")
            "ONLINE","VIRTUAL"->t("En ligne","Online")
            "HYBRID"->t("Hybride","Hybrid")
            else->mode.replace('_',' ')
        })
        NamedValue(t("Organisateur","Organizer"),e.field("organizerName"))
        NamedValue(t("Inscription","Registration"),e.field("registrationUrl"))
        DeskEventRegistration(e,t,session,expired)
        NamedValue(t("Clôture des inscriptions","Registration deadline"),deskLocalDate(e.field("registrationDeadline"),t))
    }
}

@Composable private fun CommunityInfo(session:JoblySession,row:JSONObject,t:DeskLanguage,busy:Boolean,write:(suspend ()->Unit)->Unit){
    NamedValue(t("Membres","Members"),row.field("memberCount"))
    if(row.field("membershipRole")=="BANNED"){DeskNotice(t("Accès suspendu.","Access suspended."));return}
    if(!row.optBoolean("isMember")){
        Button(enabled=!busy,onClick={write{
            val result=session.call("/community/"+localId(row.getString("id"))+"/membership","POST",JSONObject())
            check(result.getJSONObject("membership").field("id").isNotBlank())
        }}){Text(t("Rejoindre la communauté","Join community"))}
        return
    }
    var posts by remember(row){mutableStateOf<List<JSONObject>?>(null)}
    var error by remember(row){mutableStateOf("")}
    var attempt by remember(row){mutableStateOf(0)}
    LaunchedEffect(row,attempt){
        try{posts=session.call("/community/"+localId(row.getString("id"))+"/posts").rows("posts")}
        catch(e:CancellationException){throw e}
        catch(e:Exception){error=t.error(e)}
    }
    if(error.isNotBlank()){
        DeskNotice(error)
        OutlinedButton(onClick={error="";attempt++}){Text(t("Réessayer","Retry"))}
    }else if(posts==null)LinearProgressIndicator(Modifier.fillMaxWidth())
    posts?.let{entries->
        var draft by remember(row){mutableStateOf("")}
        OutlinedTextField(draft,{draft=it.take(4000)},Modifier.fillMaxWidth().keepFieldVisible(),enabled=!busy,
            label={Text(t("Votre publication","Your post"))},supportingText={Text(draft.length.toString()+" / 4000")})
        ConfirmAction(t,t("Publier dans le groupe","Post in group"),
            t("Ce texte sera visible dans la communauté ","This text will be visible in ")+row.field("name"),
            busy || draft.isBlank()){
            val content=draft.trim()
            write{
                val group=localId(row.getString("id"))
                val post=session.call("/community/"+group+"/posts","POST",JSONObject().put("content",content)).getJSONObject("post")
                check(post.field("id").isNotBlank() && post.field("communityId")==group && post.field("status")=="PUBLISHED")
            }
        }
        Text(t("Publications","Posts"),style=MaterialTheme.typography.titleMedium)
        if(entries.isEmpty())Text(t("Aucune publication.","No posts."))
        entries.forEach{post->
            HorizontalDivider()
            Text(deskLocalDate(post.field("createdAt"),t,showTime=false),style=MaterialTheme.typography.labelSmall)
            Text(post.field("content"))
        }
    }
}

@Composable private fun EditProfile(company:Boolean,profile:JSONObject,t:DeskLanguage,session:JoblySession,busy:Boolean,write:(suspend ()->Unit)->Unit,startEditing:Boolean=false){
    val labels=if(company)mapOf("companyName" to t("Entreprise","Company"),"sector" to t("Secteur","Sector"),"website" to t("Site internet","Website"),"location" to t("Lieu","Location"),"phone" to t("Téléphone","Phone"))
        else mapOf("headline" to t("Titre professionnel","Headline"),"summary" to t("Présentation","Summary"),"location" to t("Lieu","Location"),"phone" to t("Téléphone","Phone"))
    var editing by remember(profile){mutableStateOf(startEditing)}
    val values=remember(profile){mutableStateMapOf<String,String>().apply{labels.keys.forEach{put(it,profile.field(it))}}}
    if(!editing){
        if(company)labels.forEach{(key,label)->NamedValue(label,profile.field(key))}
        OutlinedButton(onClick={editing=true}){Text(t("Modifier le profil","Edit profile"))}
    }else{
        labels.forEach{(key,label)->
            OutlinedTextField(values[key].orEmpty(),{values[key]=it},Modifier.fillMaxWidth().keepFieldVisible(),enabled=!busy,label={Text(label)},singleLine=key!="summary")
        }
        Button(enabled=!busy && (!company || !values["companyName"].isNullOrBlank()),onClick={write{
            val payload=JSONObject()
            values.forEach{(key,value)->if(company || value!=profile.field(key))payload.put(key,value.trim())}
            if(!company)payload.put("section","profil")
            val result=session.call(if(company)"/recruiter/profile" else "/profile","PUT",payload)
            if(company)check(result.getJSONObject("profile").field("companyName")==values["companyName"]?.trim())
            else check(result.getBoolean("ok"))
        }}){Text(t("Enregistrer","Save"))}
        TextButton(enabled=!busy,onClick={labels.keys.forEach{values[it]=profile.field(it)};editing=false}){Text(t("Annuler","Cancel"))}
    }
}


@Composable private fun PartnerKycForm(session:JoblySession,t:DeskLanguage,data:JSONObject,busy:Boolean,write:(suspend ()->Unit)->Unit){
    if(session.role!="partner")return
    val partner=data.optJSONObject("partner")?:return
    val status=data.optJSONObject("kyc")?.field("status")
    val agreement=data.optJSONObject("agreement")?.field("documentContent").orEmpty()
    if(agreement.isNotBlank())SelectionContainer{Text(agreement)}
    if(status in setOf("SUBMITTED","APPROVED","VERIFIED") || partner.field("kycStatus")=="VERIFIED")return
    if(partner.field("partnerType") !in setOf("","BRAND_AMBASSADOR") || data.field("termsVersion")!="BA-2026.09")return
    val context=androidx.compose.ui.platform.LocalContext.current
    val focus=androidx.compose.ui.platform.LocalFocusManager.current
    val formats=arrayOf("image/jpeg","image/png","application/pdf")
    var front by remember(data){mutableStateOf<android.net.Uri?>(null)}
    var back by remember(data){mutableStateOf<android.net.Uri?>(null)}
    val pickFront=androidx.activity.compose.rememberLauncherForActivityResult(androidx.activity.result.contract.ActivityResultContracts.OpenDocument()){if(it!=null)front=it}
    val pickBack=androidx.activity.compose.rememberLauncherForActivityResult(androidx.activity.result.contract.ActivityResultContracts.OpenDocument()){if(it!=null)back=it}
    var place by remember(data){mutableStateOf("")}
    var lat by remember(data){mutableStateOf("")}
    var lon by remember(data){mutableStateOf("")}
    val consents=remember(data){mutableStateMapOf<String,Boolean>()}
    val labels=mapOf(
        "locationConsent" to t("J’autorise l’utilisation de ces coordonnées pour le programme.","I allow this location to be used for the programme."),
        "consentProgramme" to t("J’accepte le programme Brand Ambassador et ses règles de rémunération.","I accept the Brand Ambassador programme and compensation rules."),
        "consentPrivacy" to t("J’accepte les règles de confidentialité et de protection des données.","I accept the privacy and data protection rules."),
        "consentSecurity" to t("Je m’engage à protéger mes identifiants et mes accès.","I agree to protect my credentials and access."),
        "consentAntiFraud" to t("Je refuse les faux comptes, l’auto-parrainage et les conversions frauduleuses.","I will not create fake accounts, refer myself or manipulate conversions.")
    )
    Text(t("Pièce d’identité privée · JPEG, PNG ou PDF, 2 Mio par face","Private ID · JPEG, PNG or PDF, 2 MiB per side"))
    OutlinedButton(enabled=!busy,onClick={pickFront.launch(formats)}){Text(if(front==null)t("Choisir le recto","Choose front") else t("Remplacer le recto","Replace front"))}
    OutlinedButton(enabled=!busy,onClick={pickBack.launch(formats)}){Text(if(back==null)t("Choisir le verso","Choose back") else t("Remplacer le verso","Replace back"))}
    if(front!=null && front==back)Text(t("Choisissez deux fichiers différents.","Choose two different files."))
    OutlinedTextField(place,{place=it.take(180)},Modifier.fillMaxWidth().keepFieldVisible(),enabled=!busy,singleLine=true,label={Text(t("Lieu d’activité","Work location"))})
    OutlinedTextField(lat,{lat=it.take(20)},Modifier.fillMaxWidth().keepFieldVisible(),enabled=!busy,singleLine=true,label={Text("Latitude (−90 … 90)")})
    OutlinedTextField(lon,{lon=it.take(20)},Modifier.fillMaxWidth().keepFieldVisible(),enabled=!busy,singleLine=true,label={Text("Longitude (−180 … 180)")})
    val x=lat.trim().replace(',','.').toDoubleOrNull()
    val y=lon.trim().replace(',','.').toDoubleOrNull()
    labels.forEach{(key,label)->
        val checked=consents[key]==true
        Row(Modifier.fillMaxWidth().toggleable(value=checked,enabled=!busy,role=Role.Checkbox){focus.clearFocus(force=true);consents[key]=it},verticalAlignment=Alignment.CenterVertically){
            Checkbox(checked,null,enabled=!busy)
            Text(label,Modifier.padding(12.dp))
        }
    }
    val a=front
    val b=back
    if(a!=null && b!=null && a!=b && place.isNotBlank() && x!=null && x in -90.0..90.0 && y!=null && y in -180.0..180.0 && labels.keys.all{consents[it]==true}){
        val fields=labels.keys.associateWith{"true"}+mapOf("locationText" to place.trim(),"locationLat" to x.toString(),"locationLng" to y.toString())
        ConfirmAction(t,t("Soumettre le dossier","Submit file"),t("Transmettre vos deux pièces et votre localisation et accepter électroniquement l’accord BA-2026.09 ?","Send both ID sides and location and electronically accept agreement BA-2026.09?"),busy){
            write{session.submitKyc(context.contentResolver,a,b,fields)}
        }
    }
}

@Composable internal fun ConfirmAction(t:DeskLanguage,label:String,explanation:String,busy:Boolean,perform:()->Unit){
    var show by remember{mutableStateOf(false)}
    OutlinedButton(enabled=!busy,onClick={show=true}){Text(label)}
    if(show)AlertDialog(onDismissRequest={show=false},title={Text(label)},text={Text(explanation)},
        confirmButton={TextButton(onClick={show=false;perform()},enabled=!busy){Text(t("Confirmer","Confirm"))}},
        dismissButton={TextButton(onClick={show=false}){Text(t("Annuler","Cancel"))}})
}

@Composable private fun ProfileDetails(session:JoblySession,t:DeskLanguage,r:JSONObject,expired:()->Unit){
    var result by remember(r){mutableStateOf<JSONObject?>(null)}
    var error by remember(r){mutableStateOf("")}
    LaunchedEffect(r){
        try{
            check(session.role=="recruiter")
            val id=localId(r.getString("userId"))
            val res=session.call("/recruiter/talents/profile?userId="+id)
            val profile=res.getJSONObject("profile")
            check(profile.field("userId")==id && profile.getBoolean("publicDiscoverable"))
            res.rows("skills")
            res.rows("experiences")
            result=res
        }catch(e:CancellationException){throw e}
        catch(e:Exception){if(e is JoblyFailure && e.status==401)expired() else error=t.error(e)}
    }
    val details=result
    if(details==null){
        if(error.isEmpty())LinearProgressIndicator() else DeskNotice(error)
        return
    }
    val profile=details.getJSONObject("profile")
    NamedValue(t("Profession","Occupation"),profile.field("headline"))
    NamedValue(t("Présentation","About"),profile.field("summary"))
    NamedValue(t("Lieu","Location"),profile.field("location"))
    NamedValue(t("Compétences","Skills"),details.rows("skills").joinToString(" · "){it.field("name")})
    details.rows("experiences").forEach{job->
        HorizontalDivider()
        Text(job.field("title")+" · "+job.field("company"),style=MaterialTheme.typography.titleMedium)
        Text(deskLocalDate(job.field("startDate"),t,showTime=false)+" – "+deskLocalDate(job.field("endDate"),t,showTime=false).ifBlank{t("En poste","Present")})
        Text(job.field("description"))
    }
}

@Composable private fun OriginalCv(session:JoblySession,t:DeskLanguage,data:JSONObject,busy:Boolean,write:(suspend ()->Unit)->Unit){
    val resolver=androidx.compose.ui.platform.LocalContext.current.contentResolver
    val scope=rememberCoroutineScope()
    var selected by remember(data){mutableStateOf<ByteArray?>(null)}
    var reading by remember{mutableStateOf(false)}
    var failure by remember{mutableStateOf(false)}
    val selector=androidx.activity.compose.rememberLauncherForActivityResult(androidx.activity.result.contract.ActivityResultContracts.OpenDocument()){uri->
        if(uri!=null){
            reading=true
            selected=null
            failure=false
            scope.launch{
                try{
                    selected=kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO){
                        require(uri.scheme=="content")
                        requireNotNull(resolver.openInputStream(uri)).use{input->
                            val out=java.io.ByteArrayOutputStream()
                            val buf=ByteArray(16384)
                            while(true){
                                val n=input.read(buf)
                                if(n<0)break
                                require(out.size()+n<=PDF_LIMIT)
                                out.write(buf,0,n)
                            }
                            out.toByteArray().also{checkCv(it)}
                        }
                    }
                }catch(e:CancellationException){throw e}
                catch(e:Exception){failure=true}finally{reading=false}
            }
        }
    }
    val user=data.optJSONObject("user")
    Text(user?.field("cvOriginalFileName").orEmpty().ifBlank{t("Aucun CV enregistré","No résumé saved")})
    NamedValue(t("Mis à jour","Updated"),deskLocalDate(user?.field("cvOriginalUploadedAt").orEmpty(),t,showTime=false))
    OutlinedButton(enabled=!busy && !reading && user!=null,onClick={selector.launch(arrayOf("application/pdf"))}){Text(t("Choisir un PDF • 3 Mo maximum","Select PDF • up to 3 MB"))}
    if(reading)LinearProgressIndicator()
    if(failure)DeskNotice(t("Fichier illisible, trop volumineux ou différent d’un PDF.","Unreadable file, too large or not a PDF."))
    selected?.let{pdf->
        Text("PDF · "+((pdf.size+1023)/1024)+" KiB")
        ConfirmAction(t,t("Enregistrer ce CV","Save résumé"),t("Ce PDF remplacera votre CV original pour vos prochaines candidatures.","This PDF replaces your original résumé for future applications."),busy){
            write{session.uploadCv(pdf);selected=null}
        }
        TextButton(enabled=!busy,onClick={selected=null}){Text(t("Annuler","Cancel"))}
    }
}

internal fun readableOutput(value:Any?,depth:Int=0):String {
    if(depth>5 || value==null || value===JSONObject.NULL)return ""
    return when(value){
        is JSONObject->value.keys().asSequence().take(30).joinToString("\n\n"){key->key.replace('_',' ')+"\n"+readableOutput(value.opt(key),depth+1)}
        is org.json.JSONArray->(0 until minOf(value.length(),40)).joinToString("\n"){"• "+readableOutput(value.opt(it),depth+1)}
        else->value.toString()
    }.take(24000)
}

@Composable private fun CareerCoach(page:Desk,t:DeskLanguage,session:JoblySession,expired:()->Unit){
    val operation=when(page){Desk.INTERVIEW->"INTERVIEW";Desk.LEARN->"LEARNING";Desk.HELPER,Desk.SHARE_JOB,Desk.WRITER->"APPLICATION_COPILOT";else->"CAREER_COMPANION"}
    val fields=when(page){
        Desk.INTERVIEW->listOf("role" to t("Poste visé","Target role"),"answer" to t("Votre réponse","Your answer"))
        Desk.LEARN->listOf("goal" to t("Objectif","Goal"),"timePerWeek" to t("Disponibilité par semaine","Time per week"))
        Desk.HELPER->listOf("jobDescription" to t("Question du formulaire","Form question"),"jobTitle" to t("Poste visé","Target role"))
        Desk.SHARE_JOB,Desk.WRITER->listOf("jobTitle" to t("Poste","Job title"),"jobDescription" to t("Description de l’offre","Job description"))
        else->listOf("goal" to t("Objectif","Goal"),"blocker" to t("Difficulté rencontrée","Current challenge"))
    }
    val selectedField=if(page==Desk.HELPER)LocalSelectedField.current else null
    var suggestion by remember(selectedField){mutableStateOf("")}
    val sharedPosting=if(page==Desk.SHARE_JOB)LocalJobPosting.current else ""
    val resumable=page==Desk.LEARN || page==Desk.INTERVIEW
    val saved=remember(page,session.owner){if(resumable)session.coachNotes[page] else null}
    val form=if(page==Desk.JIA)LocalJiaForm.current else null
    val values=form?.fields?:remember(page,session.owner){mutableStateMapOf<String,String>().apply{
        saved?.fields?.let{putAll(it)}
        if(sharedPosting.isNotBlank())put("jobDescription",sharedPosting)
        if(selectedField!=null)put("jobDescription",selectedField.question)
    }}
    if(sharedPosting.isNotBlank()){
        Text(t("Relisez cette annonce avant tout envoi. Les liens ne sont pas ouverts. Ajoutez le texte de l’offre si nécessaire.",
            "Review before sending. Links are not opened. Add the job description if needed."))
        TextButton(onClick={values.clear()}){Text(t("Effacer le partage","Clear shared text"))}
    }
    val badPosting=page==Desk.SHARE_JOB && values.values.any{it.isNotBlank() && checkedPosting(it)==null}
    if(badPosting)Text(t("Retirez les liens privés ou non HTTPS et les paramètres de suivi.","Remove private links, non-HTTPS links and tracking parameters."),color=MaterialTheme.colorScheme.error)
    var busy by remember{mutableStateOf(false)}
    if(form!=null){
        SideEffect{form.busy=busy}
        DisposableEffect(form){onDispose{form.busy=false}}
    }
    var answer by remember(page,session.owner){mutableStateOf(saved?.response.orEmpty())}
    var followUp by remember(page,session.owner){mutableStateOf(saved?.context.orEmpty())}
    var difficulty by remember(page,session.owner){mutableStateOf(saved?.difficulty?:"MEDIUM")}
    var credits by remember(page,session.owner){mutableStateOf(saved?.credits)}
    var focused by remember(page,session.owner){mutableStateOf("")}
    if(page==Desk.JIA)key(session.owner){
        CompositionLocalProvider(LocalJiaAttention provides focused.isNotEmpty()){
            JiaPresence(session,t,busy,if(credits==null) "" else answer,expired)
        }
        if(answer.isBlank() || credits==null)Text(t.talentText("Quel est votre prochain objectif ?","What’s your next goal?","ما هدفك القادم؟"),
            style=MaterialTheme.typography.titleMedium,modifier=Modifier.semantics{heading()})
    }
    if(resumable){
        SideEffect{if(session.role=="talent")session.coachNotes[page]=JoblySession.CoachNote(values.toMap(),answer,followUp,difficulty,credits)}
        Text(t("Reprise possible dans cette session uniquement.","Available again during this session only."))
        TextButton(enabled=!busy,onClick={answer="";values.clear();followUp="";credits=null;difficulty="MEDIUM"}){Text(t("Recommencer","Start over"))}
    }

    val scope=rememberCoroutineScope()
    fields.forEach{(key,label)->
        if(page==Desk.JIA){
            JiaQuestion(values[key].orEmpty(),{values[key]=it.take(6000);suggestion=""},
                if(key=="goal")t.talentText("Objectif","Goal","الهدف") else t.talentText("Difficulté rencontrée","Current challenge","الصعوبة التي تواجهها"),
                busy,"jia-"+key){if(it)focused=key else if(focused==key)focused=""}
        }else OutlinedTextField(values[key].orEmpty(),{if(key=="role" && values[key]!=it){followUp="";answer="";credits=null}
            values[key]=it.take(if(resumable)4000 else 6000);suggestion=""},enabled=!busy,label={Text(label)},modifier=Modifier.fillMaxWidth())
    }
    if(page==Desk.INTERVIEW)Row(Modifier.horizontalScroll(rememberScrollState()),horizontalArrangement=Arrangement.spacedBy(8.dp)){
        mapOf("EASY" to t("Facile","Easy"),"MEDIUM" to t("Moyen","Medium"),"HARD" to t("Difficile","Hard")).forEach{(key,label)->
            FilterChip(difficulty==key,{difficulty=key},{Text(label)},enabled=!busy)
        }
    }
    JiaSend(t,t.talentText("Demander à J’IA","Ask J’IA","اسأل J’IA"),t.talentText("Les champs seront transmis à J’IA et des crédits pourront être décomptés.","Your input will be sent to J’IA and may use credits.","ستُرسل البيانات إلى J’IA وقد يُخصم من رصيدك."),busy || badPosting || values[fields.first().first].isNullOrBlank() || (page==Desk.SHARE_JOB && values["jobDescription"].isNullOrBlank()),coach=page==Desk.JIA){
        if(!busy){
            busy=true
            credits=null
            answer=""
            suggestion=""
            val body=JSONObject()
            values.forEach{(k,v)->body.put(k,v.trim())}
            if(page==Desk.HELPER){
                body.put("jobDescription",t("Proposez une réponse à cette question de candidature en vous appuyant sur le profil. N’inventez aucun fait.","Draft a reply to this application question based on the profile. Do not invent facts.")+"\n"+body.getString("jobDescription").take(5600))
                if(body.field("jobTitle").isBlank())body.put("jobTitle",t("Candidature","Application"))
            }
            if(page==Desk.INTERVIEW){
                body.put("difficulty",difficulty)
                if(followUp.isNotBlank())body.put("jobDescription",followUp)
            }
            scope.launch{
                try{
                    check(session.role=="talent")
                    val res=session.call("/ai/"+operation,"POST",body)
                    check(res.getBoolean("ok") && res.field("operation")==operation)
                    val output=readableOutput(res.opt("output"))
                    check(output.isNotBlank())
                    if(selectedField!=null)suggestion=output.take(6000)
                    if(page==Desk.INTERVIEW)followUp=""
                    answer=output
                    credits=res.field("remaining")
                }catch(e:CancellationException){throw e}
                catch(e:Exception){if(e is JoblyFailure && e.status==401)expired() else answer=t.error(e)}
                finally{busy=false}
            }
        }
    }
    if(busy)LinearProgressIndicator()
    if(answer.isNotBlank())SelectionContainer{
        if(page==Desk.JIA)JiaReply(answer,t,credits==null,credits)
        else Text(answer+(credits?.let{"\n\n"+t("Crédits restants","Remaining credits")+" · "+it}.orEmpty()))
    }
    if(page==Desk.INTERVIEW && !busy){
        if(followUp.isNotBlank()){
            Text(t("Contexte joint au prochain tour","Context for the next turn"))
            OutlinedTextField(followUp,{followUp=it.take(4000)},Modifier.fillMaxWidth().keepFieldVisible(),label={Text(t("Échange à reprendre","Previous exchange"))})
            TextButton(onClick={followUp=""}){Text(t("Retirer le contexte","Remove context"))}
        }else if(answer.isNotBlank() && credits!=null){
            OutlinedButton(onClick={
                followUp=(t("Réponse précédente","Previous answer")+" · "+values["answer"].orEmpty().take(1200)+"\n"+
                    t("Retour précédent","Previous feedback")+" · "+answer.take(2600)).take(4000)
                values["answer"]=""
                credits=null
                answer=""
            }){Text(t("Préparer le tour suivant","Prepare next turn"))}
        }
    }
    if(selectedField!=null && answer.isNotBlank() && !busy){
        OutlinedTextField(suggestion,{suggestion=it.take(6000)},modifier=Modifier.fillMaxWidth().keepFieldVisible(),
            label={Text(t("Réponse à insérer","Text to insert"))})
        ConfirmAction(t,t("Remplacer le texte sélectionné","Replace selected text"),
            t("Seule la réponse relue sera transmise à ","Only the reviewed response will be returned to ")+selectedField.caller,
            suggestion.isBlank()){selectedField.complete(suggestion)}
    }
}

@Composable internal fun RecruitmentFile(t:DeskLanguage,session:JoblySession,r:JSONObject,expired:()->Unit){
    var loading by remember{mutableStateOf(false)}
    var message by remember{mutableStateOf("")}
    var workspace by remember{mutableStateOf<JSONObject?>(null)}
    var reviews by remember{mutableStateOf<List<JSONObject>?>(null)}
    val scope=rememberCoroutineScope()
    OutlinedButton(enabled=!loading,onClick={
        loading=true
        message=""
        workspace=null
        reviews=null
        scope.launch{
            try{
                check(session.role=="talent")
                val id=localId(r.getString("id"))
                val w=session.call("/recruitment360/decisions?applicationId="+id).getJSONObject("workspace")
                val app=w.getJSONObject("application")
                check(app.field("id")==id)
                val recruitment=localId(w.getJSONObject("recruitment").getString("id"))
                workspace=w
                if(app.field("recruitment360Status") in setOf("REJECTED","WITHDRAWN","HIRED","OFFER_DECLINED")){
                    reviews=session.call("/recruitment360/reports?recruitmentId="+recruitment+"&applicationId="+id+"&candidate=1").rows("reviews")
                }
            }catch(e:CancellationException){throw e}
            catch(e:Exception){if(e is JoblyFailure && e.status==401)expired() else message=t("Dossier ou avis 360 indisponible.","360 file or review unavailable.")}
            finally{loading=false}
        }
    }){Text(t("Consulter le dossier 360","View 360 file"))}
    if(loading)LinearProgressIndicator()
    if(message.isNotBlank())DeskNotice(message)
    workspace?.let{w->
        NamedValue(t("Étape","Stage"),statusLabel(w.getJSONObject("recruitment").field("currentState"),t))
        NamedValue(t("Statut","Status"),statusLabel(w.getJSONObject("application").field("recruitment360Status"),t))
        w.optJSONObject("offer")?.let{offer->
            NamedValue(t("Proposition","Offer"),offer.field("salaryProposed")+" "+offer.field("salaryCurrency"))
            NamedValue(t("Réponse avant le","Reply by"),deskLocalDate(offer.field("responseDeadline"),t))
            NamedValue(t("État de l’offre","Offer status"),statusLabel(offer.field("status"),t))
            if(offer.field("status") in setOf("SENT","COUNTERED")){
                key(offer){
                    var salary by remember{mutableStateOf("")}
                    var date by remember{mutableStateOf("")}
                    var note by remember{mutableStateOf("")}
                    val amount=salary.replace(',','.').toDoubleOrNull()
                    val minimum=offer.field("salaryMin").toDoubleOrNull()?:0.0
                    val maximum=offer.field("salaryMax").toDoubleOrNull()?:Double.MAX_VALUE
                    val validAmount=amount!=null && amount.isFinite() && amount>0.0 && amount in minimum..maximum
                    val validDate=date.isBlank() || runCatching{java.time.LocalDate.parse(date)}.isSuccess
                    val due=joblyDeadline(offer.field("responseDeadline"))
                    val overdue=session.deadlineClosed(due,t)
                    if(overdue && session.serverTime.bounds()!=null)Text(t("Délai de réponse dépassé.","Response deadline passed."))
                    OutlinedTextField(salary,{salary=it.take(14)},Modifier.fillMaxWidth().keepFieldVisible(),enabled=!loading && !overdue,
                        singleLine=true,isError=salary.isNotBlank()&&!validAmount,
                        label={Text(t("Contre-proposition","Counteroffer")+" · "+offer.field("salaryCurrency"))})
                    OutlinedTextField(date,{date=it.take(10)},Modifier.fillMaxWidth().keepFieldVisible(),enabled=!loading && !overdue,
                        singleLine=true,isError=!validDate,label={Text(t("Début facultatif (AAAA-MM-JJ)","Optional start (YYYY-MM-DD)"))})
                    OutlinedTextField(note,{note=it.take(1500)},Modifier.fillMaxWidth().keepFieldVisible(),enabled=!loading && !overdue,
                        label={Text(t("Message sur Jobly","Jobly message"))})
                    for((action,label) in listOf("COUNTER" to t("Négocier","Negotiate"),"ACCEPT" to t("Accepter","Accept"),"DECLINE" to t("Refuser","Decline"))){
                        val invalid=if(action=="COUNTER")!validAmount else salary.isNotBlank()
                        val summary=listOf(label,if(action=="COUNTER")salary else offer.field("salaryProposed"),offer.field("salaryCurrency"),date,note,
                            t("Cette réponse modifie définitivement votre candidature.","This response permanently changes your application.")).filter{it.isNotBlank()}.joinToString(" · ")
                        ConfirmAction(t,label,summary,loading||overdue||invalid||!validDate||(action=="DECLINE" && date.isNotBlank())){
                            if(!loading){
                                loading=true
                                message=""
                                scope.launch{
                                    try{
                                        val id=localId(r.getString("id"))
                                        val offerId=localId(offer.getString("id"))
                                        check(session.role=="talent" && w.getJSONObject("application").field("id")==id)
                                        check(session.serverTime.before(due))
                                        val body=JSONObject().put("action",action).put("channel","JOBLY")
                                        if(action=="COUNTER")body.put("salary",requireNotNull(amount))
                                        if(date.isNotBlank())body.put("serviceDate",date)
                                        if(note.isNotBlank())body.put("message",note.trim())
                                        val endpoint="/recruitment360/decisions?applicationId="+id
                                        val live=session.call(endpoint).getJSONObject("workspace")
                                        check(live.getJSONObject("application").field("id")==id)
                                        val original=live.getJSONObject("offer")
                                        check(listOf("id","status","salaryProposed","salaryCurrency","responseDeadline","updatedAt").all{original.field(it)==offer.field(it)})
                                        check(session.serverTime.before(due))
                                        session.call("/recruitment360/offers/"+offerId+"/respond","POST",body)
                                        val fresh=session.call(endpoint).getJSONObject("workspace")
                                        check(fresh.getJSONObject("application").field("id")==id && fresh.getJSONObject("offer").field("id")==offerId)
                                        workspace=fresh
                                        message=t("Dossier actualisé. Consultez le statut et l’historique.","File refreshed. Check the status and history.")
                                    }catch(e:CancellationException){throw e}
                                    catch(e:Exception){
                                        workspace=null
                                        if(e is JoblyFailure && e.status==401)expired()
                                        else message=t("Réponse non confirmée. Relisez le dossier avant toute nouvelle action.","Response unconfirmed. Reload the file before acting again.")
                                    }finally{loading=false}
                                }
                            }
                        }
                    }
                }
            }
        }
        val entries=if(w.optJSONArray("negotiations")!=null)w.rows("negotiations") else emptyList()
        if(entries.isNotEmpty())Text(t("Historique de négociation","Negotiation history"),style=MaterialTheme.typography.titleMedium)
        for(item in entries){
            Text(listOf("actorRole","action","channel","message","proposedSalary").map{item.field(it)}.filter{it.isNotBlank()}.joinToString(" · "))
        }
    }
    reviews?.let{entries->
        Text(t("Avis de clôture","Closing feedback"),style=MaterialTheme.typography.titleMedium)
        if(entries.isEmpty())Text(t("Aucun avis.","No reviews."))
        for(item in entries){
            Text(statusLabel(item.field("status"),t))
            Text(item.field("reviewText").ifBlank{item.field("comment")})
        }
        val id=localId(r.getString("id"))
        val rid=localId(requireNotNull(workspace).getJSONObject("recruitment").getString("id"))
        val previous=entries.firstOrNull()
        var editing by remember(entries){mutableStateOf(previous==null)}
        if(!editing){
            OutlinedButton(enabled=!loading,onClick={editing=true}){Text(t("Modifier mon avis","Edit my review"))}
        }else key(id,entries){
            val keys=listOf("processRating","experienceRating","joblyRating")
            val labels=listOf(t("Processus","Process"),t("Expérience","Experience"),"Jobly")
            var scores by remember{mutableStateOf(keys.map{previous?.optInt(it)?:0})}
            var note by remember{mutableStateOf(previous?.field("comment").orEmpty())}
            var recommend by remember{mutableStateOf(previous?.field("recommendation")?.toBooleanStrictOrNull())}
            for(i in keys.indices){
                Text(labels[i]+" · "+scores[i]+"/5")
                Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState())){
                    for(n in 1..5){
                        val description=labels[i]+" "+n+"/5"
                        FilterChip(selected=scores[i]==n,enabled=!loading,
                            onClick={scores=scores.toMutableList().also{it[i]=n}},
                            modifier=Modifier.sizeIn(minWidth=48.dp,minHeight=48.dp).semantics{contentDescription=description},
                            label={Text(n.toString())})
                    }
                }
            }
            Text(t("Recommanderiez-vous ce recrutement ?","Would you recommend this recruitment process?"))
            Row(Modifier.horizontalScroll(rememberScrollState())){
                for(choice in listOf(true,false,null)){
                    FilterChip(selected=choice==recommend,enabled=!loading,onClick={recommend=choice},
                        label={Text(when(choice){true->t("Oui","Yes");false->t("Non","No");null->t("Sans avis","No opinion")})})
                }
            }
            OutlinedTextField(note,{note=it.take(2000)},Modifier.fillMaxWidth().keepFieldVisible(),enabled=!loading,
                label={Text(t("Commentaire facultatif","Optional comment"))},supportingText={Text(note.length.toString()+"/2000")})
            ConfirmAction(t,t("Envoyer mon avis","Submit my review"),
                t("Cet avis sera soumis à modération et remplacera votre avis précédent.","This review will go to moderation and replace your previous feedback."),
                loading || scores.any{it !in 1..5}){
                if(!loading){
                    loading=true
                    message=""
                    val payload=JSONObject().put("action","candidateReview").put("applicationId",id)
                        .put("recommendation",recommend?:JSONObject.NULL).put("comment",note.trim())
                    keys.forEachIndexed{i,k->payload.put(k,scores[i])}
                    scope.launch{
                        try{
                            check(session.role=="talent")
                            val ack=session.call("/recruitment360/reports","POST",payload)
                            val reviewId=localId(ack.getString("id"))
                            check(ack.field("status")=="PENDING")
                            val saved=session.call("/recruitment360/reports?recruitmentId="+rid+"&applicationId="+id+"&candidate=1").rows("reviews")
                            val item=saved.single()
                            check(item.field("id")==reviewId && item.field("applicationId")==id &&
                                keys.all{item.getInt(it)==payload.getInt(it)} && item.field("comment")==note.trim() &&
                                item.field("recommendation")==payload.field("recommendation"))
                            reviews=saved
                            message=t("Avis enregistré. Modération en attente.","Review saved. Awaiting moderation.")
                        }catch(e:CancellationException){throw e}
                        catch(e:Exception){
                            if(e is JoblyFailure && e.status==401)expired()
                            else message=t("Enregistrement non confirmé. Relisez le dossier avant de réessayer.","Save not confirmed. Reload your file before retrying.")
                        }finally{loading=false}
                    }
                }
            }
        }
    }
}

@Composable private fun ManagedAccount(t:DeskLanguage,session:JoblySession,r:JSONObject,expired:()->Unit){
    var account by remember(r){mutableStateOf<JSONObject?>(null)}
    var error by remember(r){mutableStateOf("")}
    LaunchedEffect(r){
        try{
            check(session.role=="admin")
            val id=localId(r.getString("id"))
            val data=session.call("/admin/accounts/"+id)
            val context=data.getJSONObject("context")
            check(context.field("principal")=="ADMIN_MASTER" && context.field("selectedAccountId")==id && !context.getBoolean("writeAsPartner"))
            val a=data.getJSONObject("account")
            check(a.field("id")==id)
            account=a
        }catch(e:CancellationException){throw e}
        catch(e:Exception){if(e is JoblyFailure && e.status==401)expired() else error=t.error(e)}
    }
    if(error.isNotBlank())DeskNotice(error)
    else if(account==null)LinearProgressIndicator()
    account?.let{a->
        NamedValue(t("Organisation","Organization"),a.field("organizationName"))
        NamedValue(t("Compte","Account"),partnerTypeLabel(a.field("accountType"),t))
        NamedValue(t("État","Status"),statusLabel(a.field("status"),t))
        NamedValue(t("Ville","City"),a.field("city"))
        NamedValue(t("Pays","Country"),a.field("country"))
        NamedValue(t("Créé le","Created"),deskLocalDate(a.field("createdAt"),t,showTime=false))
        NamedValue(t("Site","Website"),a.field("website"))
    }
}

@Composable private fun NewPartner(t:DeskLanguage,session:JoblySession,busy:Boolean,write:(suspend ()->Unit)->Unit){
    var kind by remember{mutableStateOf("FINANCE")}
    var city by remember{mutableStateOf("")}
    var target by remember{mutableStateOf("")}
    var code by remember{mutableStateOf("")}
    for((key,name) in mapOf("FINANCE" to "Finance","HOUSING" to t("Logement","Housing"),"TRANSPORT" to "Transport")){
        FilterChip(kind==key,{kind=key},{Text(name)},enabled=!busy)
    }
    OutlinedTextField(city,{city=it.uppercase(java.util.Locale.ROOT).filter{c->c in 'A'..'Z'}.take(12)},label={Text(t("Code ville","City code"))},enabled=!busy)
    OutlinedTextField(target,{target=it.trim().take(160)},label={Text(t("Identifiant utilisateur","User ID"))},enabled=!busy)
    if(busy)LinearProgressIndicator(Modifier.fillMaxWidth())
    if(code.isNotBlank())NamedValue(t("Code attribué","Assigned code"),code)
    ConfirmAction(t,t("Créer le partenaire","Create partner"),kind+" · "+city+" · "+target,busy || city.isBlank() || !target.matches(Regex("[A-Za-z0-9_-]{1,160}"))){
        write{
            check(session.role=="admin")
            val response=session.call("/admin/partners/create","POST",JSONObject().put("userId",target).put("type",kind).put("city",city))
            val partner=response.getJSONObject("partner")
            check(partner.field("partnerUserId")==target && partner.field("code")==response.getString("code") && partner.field("type")==kind)
            code=response.getString("code")
            target=""
        }
    }
}

@Composable private fun OfferLink(t:DeskLanguage,select:(JSONObject)->Unit){
    var input by remember{mutableStateOf("")}
    var issue by remember{mutableStateOf(false)}
    OutlinedTextField(input,{input=it.take(512);issue=false},Modifier.fillMaxWidth().keepFieldVisible(),singleLine=true,label={Text(t("Lien d’une offre Jobly","Jobly job link"))})
    if(input.isNotBlank())OutlinedButton(onClick={
        val parsed=runCatching{parseJobLink(input,BuildConfig.JOBLY_BASE_URL)}.getOrNull()
        if(parsed==null)issue=true else select(JSONObject().put("id",parsed.first).put("source",parsed.second))
    }){Text(t("Ouvrir l’offre","View job"))}
    if(issue)DeskNotice(t("Vérifiez le lien et sa source.","Check the link and its source."))
}

@Composable private fun ReadinessDial(data:JSONObject,t:DeskLanguage,missing:String) {
    val raw=data.field("readiness")
    val score=raw.toFloatOrNull()?.takeIf{it in 0f..100f}
    Surface(Modifier.fillMaxWidth(),shape=MaterialTheme.shapes.large,color=AlphaDesign.Sapphire,contentColor=androidx.compose.ui.graphics.Color.White){
        Column(Modifier.padding(18.dp),verticalArrangement=Arrangement.spacedBy(10.dp)){
            Text(t("Préparation","Readiness"),Modifier.semantics{heading()},style=MaterialTheme.typography.titleMedium)
            if(score==null)Text(missing) else Row(verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(16.dp)){
                CircularProgressIndicator(progress={score/100f},modifier=Modifier.size(68.dp),color=AlphaDesign.Canary,
                    trackColor=AlphaDesign.Glacier.copy(alpha=0.2f),strokeWidth=7.dp)
                Text(raw,style=MaterialTheme.typography.displaySmall)
                Text("/ 100",style=MaterialTheme.typography.titleSmall)
            }
            data.field("nextBestAction").takeIf{it.isNotBlank()}?.let{Text(it,style=MaterialTheme.typography.bodyLarge)}
        }
    }
}
