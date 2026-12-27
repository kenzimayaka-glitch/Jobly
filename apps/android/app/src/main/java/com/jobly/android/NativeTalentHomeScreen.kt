package com.jobly.android

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.expandVertically
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.core.Animatable
import androidx.compose.ui.platform.LocalContext
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp

// Presentation-only contract. The future authenticated adapter must supply owner-bound
// data and a memory-only bitmap whose RGB comes from the source photo. No network,
// local storage, role grant or segmentation is performed by this screen.
internal data class NativeTalentOffer(val id:String,val source:String,val title:String,val company:String?,val location:String?,val match:Int?)
internal data class NativeTalentHomeData(
    val firstName:String="",val offers:Int?=null,val applications:Int?=null,val completion:Int?=null,
    val recommendations:List<NativeTalentOffer>?=null,val portrait:ImageBitmap?=null,
    val cutout:Boolean=false,val welcomeBonus:String?=null,val loading:Boolean=false,val allowMotion:Boolean=true,val canSwitchAdmin:Boolean=false
)
internal object NativeTalentHomeContract {
    val routes=setOf("/jobs","/candidatures","/career-os","/ai/companion","/talent/cvs","/ai/learning",
        "/career-gps","/career-gap","/opportunity-radar","/jobly-id","/market-intelligence","/communities",
        "/campus","/events","/talent/profile","/talent/settings","/settings","/notifications","/support","/jobs?focus=match","/ecosystem?mode=switcher","/bons-plans","/abonnement","/offline")
    fun accepts(route:String):Boolean = route in routes
    fun offerRoute(offer:NativeTalentOffer):String? =
        if(offer.id.matches(Regex("[A-Za-z0-9_-]{1,160}")) && offer.source in setOf("discovery","recruiter"))
            "/jobs/"+offer.id+"?source="+offer.source else null
    fun count(value:Int?):String = value?.takeIf{it>=0}?.toString() ?: "—"
    fun percent(value:Int?):String = value?.takeIf{it in 0..100}?.let{"$it%"} ?: "—"
}
@Composable internal fun NativeTalentHomeScreen(data:NativeTalentHomeData,lang:String,
    onNavigate:(String)->Unit,onSearch:(String)->Unit,onDismissBonus:()->Unit,modifier:Modifier=Modifier,onClose:(()->Unit)?=null,motion:Boolean=true,onRetry:(()->Unit)?=null,
    onExplore:()->Unit={onNavigate("/jobs")},onAdmin:()->Unit={}){
    fun copy(fr:String,english:String)=if(lang=="en")english else NativeTalentCopy.text(fr,lang)
    val navigate:(String)->Unit={if(NativeTalentHomeContract.accepts(it))onNavigate(it)}
    var menu by remember { mutableStateOf(false) }
    var drawer by remember { mutableStateOf(false) }
    var query by remember { mutableStateOf("") }
    val account=listOf(copy("Mon profil","My profile") to "/talent/profile",copy("Visibilité du profil","Profile visibility") to "/talent/settings",
        copy("Appareils connectés","Connected devices") to "/settings",copy("Notifications","Notifications") to "/notifications",copy("Aide et support","Help and support") to "/support","JOBLY ID" to "/jobly-id",copy("Changer d’espace","Switch workspace") to "/ecosystem?mode=switcher")
    val scrollState=rememberScrollState()
    val context=LocalContext.current
    val accessibility=context.getSystemService(android.view.accessibility.AccessibilityManager::class.java)
    var accessible by remember(accessibility){mutableStateOf(accessibility?.isTouchExplorationEnabled==true)}
    DisposableEffect(accessibility){val listener=android.view.accessibility.AccessibilityManager.TouchExplorationStateChangeListener{accessible=it};accessibility?.addTouchExplorationStateChangeListener(listener);onDispose{accessibility?.removeTouchExplorationStateChangeListener(listener)}}
    var tabsVisible by remember{mutableStateOf(true)}
    val threshold=with(LocalDensity.current){24.dp.toPx()}.toInt().coerceAtLeast(1)
    val motionEnabled=motion && data.allowMotion && LocalAlphaMotion.current && !accessible
    LaunchedEffect(scrollState,motionEnabled,threshold){
        tabsVisible=true
        if(motionEnabled){var anchor=scrollState.value
            snapshotFlow{scrollState.value to scrollState.canScrollForward}.collect{(offset,canForward)->
                if(offset==0||!canForward){tabsVisible=true;anchor=offset}
                else if(offset-anchor>=threshold){tabsVisible=false;anchor=offset}
                else if(anchor-offset>=threshold){tabsVisible=true;anchor=offset}
            }
        }
    }
    val limit=with(LocalDensity.current){32.dp.toPx()}
    val canMove=motion&&data.allowMotion&&data.cutout&&motionEnabled
    val travel by remember(scrollState,limit,canMove){derivedStateOf{if(canMove)(scrollState.value*.10f).coerceIn(0f,limit) else 0f}}
    val reveal=remember(data.portrait){Animatable(if(canMove&&data.portrait!=null)0f else 1f)}
    LaunchedEffect(data.portrait,canMove){if(canMove&&data.portrait!=null&&reveal.value<1f)reveal.animateTo(1f,tween(950))else reveal.snapTo(1f)}
    val density=LocalDensity.current
    CompositionLocalProvider(LocalLayoutDirection provides if(lang=="ar") LayoutDirection.Rtl else LayoutDirection.Ltr){
    BoxWithConstraints(modifier.fillMaxSize()){
    val wide=maxWidth>=720.dp
    val compact=maxWidth<380.dp || density.fontScale>=1.5f
    val stackPortrait=maxWidth<340.dp || density.fontScale>=1.35f
    Column(Modifier.fillMaxSize()){
    Row(Modifier.weight(1f).fillMaxWidth()){
    if(wide)NativeTalentTabs(lang,true,navigate,Modifier.width(96.dp).fillMaxHeight())
    Column(Modifier.weight(1f).fillMaxHeight().verticalScroll(scrollState).padding(if(compact) 12.dp else 16.dp),verticalArrangement=Arrangement.spacedBy(16.dp)){
        Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically){
            Box{
                IconButton(onClick={drawer=true},modifier=Modifier.size(48.dp)
                    .semantics{contentDescription=copy("Ouvrir la navigation","Open navigation")}){
                    val ink=LocalContentColor.current
                    Canvas(Modifier.size(24.dp)){
                        val start=if(layoutDirection==LayoutDirection.Rtl) size.width-2.dp.toPx() else 2.dp.toPx()
                        val direction=if(layoutDirection==LayoutDirection.Rtl) -1f else 1f
                        for(i in 0..1){
                            val y=(8+8*i).dp.toPx()
                            drawLine(ink,androidx.compose.ui.geometry.Offset(start,y),
                                androidx.compose.ui.geometry.Offset(start+direction*(20-7*i).dp.toPx(),y),
                                strokeWidth=2.dp.toPx(),cap=androidx.compose.ui.graphics.StrokeCap.Round)
                        }
                    }
                }
                DropdownMenu(expanded=drawer,onDismissRequest={drawer=false}){
                    val destinations=listOf(copy("Bons plans","Good deals") to "/bons-plans",copy("Communauté","Community") to "/communities",
                        "Campus" to "/campus",copy("Événements","Events") to "/events",copy("Marché de l’emploi","Labour market") to "/market-intelligence",
                        copy("Mon abonnement","Subscription") to "/abonnement",copy("Notifications","Notifications") to "/notifications",
                        copy("Aide et assistance","Help and support") to "/support",copy("Hors connexion","Offline") to "/offline")
                    destinations.forEach{(label,route)->DropdownMenuItem(text={Text(label)},onClick={drawer=false;navigate(route)})}
                }
            }
            Image(androidx.compose.ui.res.painterResource(R.drawable.jobly_official_wordmark),"JOBLY",
                Modifier.widthIn(max=112.dp).weight(1f,fill=false).height(40.dp)
                    .background(Color.White,RoundedCornerShape(10.dp)).padding(horizontal=6.dp,vertical=3.dp))
            Spacer(Modifier.weight(.1f))
            Box{
                TextButton(onClick={menu=true},modifier=Modifier.sizeIn(minWidth=48.dp,minHeight=48.dp)
                    .semantics { contentDescription=copy("Autres options","More options") }) {
                    Text("Menu")
                    Spacer(Modifier.width(4.dp))
                    val ink=LocalContentColor.current
                    Canvas(Modifier.size(12.dp,22.dp)) {
                        for(i in 0..2) drawCircle(ink,2.dp.toPx(),androidx.compose.ui.geometry.Offset(center.x,(3+8*i).dp.toPx()))
                    }
                }
                DropdownMenu(expanded=menu,onDismissRequest={menu=false}){
                    account.forEach{(label,route)->DropdownMenuItem(modifier=Modifier.testTag("menu"+route),text={Text(label)},onClick={menu=false;navigate(route)})}
                    if(data.canSwitchAdmin)DropdownMenuItem(text={Text("ADMIN")},onClick={menu=false;onAdmin()})
                }
            }
        }
        if(onClose!=null) TextButton(onClick=onClose,modifier=Modifier.heightIn(min=48.dp)){Text(copy("Retour à l’accueil complet","Back to full home"))}
        if(data.loading){
            if(motionEnabled) LinearProgressIndicator(Modifier.fillMaxWidth())
            Text(copy("Chargement…","Loading…"),Modifier.semantics{liveRegion=LiveRegionMode.Polite})
            return@Column
        }
        // Physical right even in RTL. Bounded differential scroll translation only;
        // portrait RGB and proportions are unchanged, no sensor or idle animation.
        Surface(shape=RoundedCornerShape(24.dp),color=Color(0xFF081B33),contentColor=Color.White){
            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr){
                val heroText: @Composable (Modifier)->Unit = { slot ->
                    CompositionLocalProvider(LocalLayoutDirection provides if(lang=="ar") LayoutDirection.Rtl else LayoutDirection.Ltr){
                    Column(slot,verticalArrangement=Arrangement.spacedBy(8.dp)){
                        Text(copy("Bonjour","Welcome")+if(data.firstName.isBlank()) " !" else ", "+data.firstName+" !",
                            style=MaterialTheme.typography.labelLarge,color=Color(0xFFFFD600))
                        Text(copy("Bienvenue sur JOBLY Talent","Welcome to JOBLY Talent"),
                            Modifier.semantics{heading()},style=MaterialTheme.typography.titleLarge)
                        if(data.portrait==null) Text(copy("Je cherche, j’analyse, je prépare et je vous accompagne vers les meilleures opportunités.","Find opportunities, grow your skills and move forward with confidence."),style=MaterialTheme.typography.bodyMedium)
                        Button(onClick=onExplore,modifier=Modifier.heightIn(min=48.dp).testTag("talent-explore"),
                            contentPadding=PaddingValues(horizontal=12.dp,vertical=8.dp),
                            colors=ButtonDefaults.buttonColors(containerColor=Color(0xFFFFD600),contentColor=Color(0xFF111827))){
                            Text(copy("Explorer les offres","Explore jobs"))
                        }
                        TextButton(onClick={navigate("/ai/companion")},modifier=Modifier.heightIn(min=48.dp),
                            colors=ButtonDefaults.textButtonColors(contentColor=Color.White)){
                            Text(copy("Parler à J’IA","Talk to J’IA"))
                        }
                    }
                    }
                }
                val heroPortrait: @Composable (Modifier)->Unit = { slot ->
                    Box(slot.heightIn(min=210.dp).clipToBounds(),contentAlignment=Alignment.BottomEnd){
                        Box(Modifier.align(Alignment.Center).fillMaxWidth().height(168.dp).graphicsLayer{translationY=-travel*.12f;alpha=if(canMove)(reveal.value*4.75f).coerceIn(0f,1f) else 1f}
                            .background(Brush.radialGradient(listOf(Color(0xFF173B70),Color(0xFF081B33))),RoundedCornerShape(28.dp)))
                        // Keep both arcs behind the photograph. Never tint or duplicate the subject.
                        Canvas(Modifier.matchParentSize().graphicsLayer {
                            translationY=-travel*.27f
                            alpha=if(canMove)((reveal.value-.20f)/.27f).coerceIn(0f,1f) else 1f
                        }){
                            val pen=Stroke(width=1.dp.toPx())
                            drawArc(Color(0x9900C2FF),190f,120f,false,style=pen)
                            drawArc(Color(0xAAFFD600),22f,88f,false,style=pen)
                        }
                        data.portrait?.let { bitmap ->
                            val portraitAlpha=if(canMove)((reveal.value-.47f)/.32f).coerceIn(0f,1f) else 1f
                            val layer=Modifier.fillMaxWidth().height(210.dp)
                            Image(bitmap,copy("Votre portrait de profil","Your profile portrait"),
                                layer.graphicsLayer{translationY=-travel*.46f;alpha=portraitAlpha},contentScale=ContentScale.Fit,alignment=Alignment.BottomEnd)
                        }
                    }
                }
                if(data.portrait==null){
                    heroText(Modifier.fillMaxWidth().padding(16.dp))
                }else if(stackPortrait)Column(Modifier.fillMaxWidth().padding(12.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
                    heroText(Modifier.fillMaxWidth())
                    heroPortrait(Modifier.align(Alignment.End).fillMaxWidth(.76f))
                }else Row(Modifier.fillMaxWidth().padding(16.dp),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(8.dp)){
                    heroText(Modifier.weight(.48f));heroPortrait(Modifier.weight(.52f))
                }
            }
        }
        val searchOptions=KeyboardOptions(imeAction=ImeAction.Search)
        val submitSearch:()->Unit={onSearch(query.trim())}
        val searchActions=KeyboardActions(onSearch={submitSearch()})
        if(compact)Column(Modifier.fillMaxWidth(),verticalArrangement=Arrangement.spacedBy(8.dp)){
            OutlinedTextField(query,{query=it.take(200)},Modifier.fillMaxWidth(),singleLine=true,keyboardOptions=searchOptions,keyboardActions=searchActions,label={Text(copy("Rechercher une offre","Search jobs"))})
            Button(onClick=submitSearch,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(copy("Chercher","Search"))}
        }else Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(8.dp)){
            OutlinedTextField(query,{query=it.take(200)},Modifier.weight(1f),singleLine=true,keyboardOptions=searchOptions,keyboardActions=searchActions,
                label={Text(copy("Rechercher une offre","Search jobs"))})
            Button(onClick=submitSearch,modifier=Modifier.heightIn(min=48.dp)){Text(copy("Chercher","Search"))}
        }
        data.welcomeBonus?.let{message->
            Card{Column(Modifier.padding(16.dp)){
                Text(message)
                TextButton(onClick={navigate("/talent/settings")}){Text(copy("Voir mes crédits","See my credits"))}
                TextButton(onClick=onDismissBonus){Text(copy("Fermer","Dismiss"))}
            }}
        }
        val stats=listOf(Triple(copy("Offres disponibles","Available jobs"),NativeTalentHomeContract.count(data.offers),"/jobs"),
            Triple(copy("Candidatures envoyées","Applications sent"),NativeTalentHomeContract.count(data.applications),"/candidatures"),
            Triple(copy("Profil professionnel","Professional profile"),NativeTalentHomeContract.percent(data.completion),"/talent/profile"))
        // Bento adapts to available width and font scale; real metrics and routes are unchanged.
        val statTile: @Composable (Triple<String,String,String>,Modifier,Boolean)->Unit = { stat,slot,featured ->
            val (label,value,route)=stat
            AlphaImmersiveCard(onClick={navigate(route)},modifier=slot.heightIn(min=96.dp),featured=featured){
                Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
                    Text(label,style=MaterialTheme.typography.labelLarge)
                    if(value!="—") Text(value,style=MaterialTheme.typography.headlineMedium.copy(fontFeatureSettings="tnum"))
                    if(route=="/talent/profile") data.completion?.takeIf{it in 0..100}?.let{score->
                        CompositionLocalProvider(LocalAlphaMotion provides motionEnabled){
                            AlphaMetricProgress(score/100f,Modifier.testTag("talent-profile-progress"))
                        }
                    }
                    if(value=="—")Text(copy("Indisponible","Unavailable"),style=MaterialTheme.typography.bodySmall)
                }
            }
        }
        if(compact){
            stats.forEach{statTile(it,Modifier.fillMaxWidth(),it.third=="/talent/profile")}
        }else{
            Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(12.dp)){
                statTile(stats[0],Modifier.weight(1f),false)
                statTile(stats[1],Modifier.weight(1f),false)
            }
            statTile(stats[2],Modifier.fillMaxWidth(),true)
        }
        Text(copy("Offres recommandées","Recommended jobs"),Modifier.semantics{heading()},style=MaterialTheme.typography.titleLarge)
        when{
            data.recommendations==null -> {
                Text(copy("Recommandations indisponibles","Recommendations unavailable"))
                if(onRetry!=null) TextButton(onClick=onRetry,modifier=Modifier.heightIn(min=48.dp)){
                    Text(copy("Réessayer","Try again"))
                }
            }
            data.recommendations.isEmpty() -> Text(copy("Aucune recommandation disponible","No recommendations available"))
            else -> data.recommendations.take(3).forEach{offer->
                val route=NativeTalentHomeContract.offerRoute(offer)
                AlphaImmersiveCard(onClick={route?.let(onNavigate)},enabled=route!=null,modifier=Modifier.fillMaxWidth()){
                    Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(4.dp)){
                        Text(offer.title,style=MaterialTheme.typography.titleMedium)
                        Text(listOfNotNull(offer.company,offer.location).filter{it.isNotBlank()}.joinToString(" · ").ifBlank{copy("Détails dans l’offre","Details in listing")})
                        Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(8.dp)){
                            Text(copy("Compatibilité","Match"),Modifier.weight(1f),style=MaterialTheme.typography.labelLarge)
                            Text(NativeTalentHomeContract.percent(offer.match),style=MaterialTheme.typography.titleMedium)
                        }
                    }
                }
            }
        }
        OutlinedButton(onClick={navigate("/jobs?focus=match")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(copy("Voir les offres","See jobs"))}
        // Keep direct access to each destination without stacking eleven outlined buttons.
        val groups=listOf(
            copy("Mon parcours","My career") to listOf(
                copy("Mon CV","My CV") to "/talent/cvs",
                copy("Formations","Learning") to "/ai/learning",
                copy("Bilan de carrière","Career overview") to "/career-os",
                copy("Étapes de carrière","Career roadmap") to "/career-gps",
                copy("Axes de progression","Development areas") to "/career-gap",
                "JOBLY ID" to "/jobly-id"),
            copy("Explorer","Explore") to listOf(
                copy("Radar des offres","Opportunity radar") to "/opportunity-radar",
                copy("Marché de l’emploi","Labour market") to "/market-intelligence",
                copy("Communautés","Communities") to "/communities",
                "Campus" to "/campus",copy("Événements","Events") to "/events"))
        groups.forEach { (title,links) ->
            Column(Modifier.fillMaxWidth()){
                Text(title,Modifier.semantics{heading()}.padding(vertical=8.dp),style=MaterialTheme.typography.titleMedium)
                HorizontalDivider()
                links.chunked(if(wide && !compact) 2 else 1).forEach { line->
                    Row(Modifier.fillMaxWidth()){
                        line.forEach { (label,route) ->
                            TextButton(onClick={navigate(route)},modifier=Modifier.weight(1f).heightIn(min=48.dp)){
                                Text(label,Modifier.fillMaxWidth())
                            }
                        }
                    }
                }
            }
        }
    }
    }
    if(!wide)AnimatedVisibility(visible=tabsVisible||!motionEnabled,
        enter=if(motionEnabled) expandVertically()+fadeIn() else EnterTransition.None,
        exit=if(motionEnabled) shrinkVertically()+fadeOut() else ExitTransition.None){
        Surface(Modifier.fillMaxWidth().padding(horizontal=12.dp,vertical=4.dp),
            shape=RoundedCornerShape(28.dp),color=MaterialTheme.colorScheme.surface,tonalElevation=3.dp){
            NativeTalentTabs(lang,false,navigate,Modifier.fillMaxWidth())
        }
    }
    }
    }
    }
}
@Composable private fun TalentTabLabel(name:String,lang:String){
    val full=NativeTalentCopy.text(name,lang)
    // Preserve the full destination for screen readers while keeping the tab on one line.
    val width=androidx.compose.ui.platform.LocalConfiguration.current.screenWidthDp
    val scale=LocalDensity.current.fontScale
    val fits=(if(width>=720) 88f else (width-24f)/5f-8f)>=84f*scale
    val visible=if(scale>=1.5f && !fits)when(name){
        "Accueil"->when(lang){"fr"->"Début";"en"->"Home";else->full}
        "Emplois"->when(lang){"fr","en"->"Jobs";else->full}
        "Candidatures"->when(lang){"fr"->"Suivi";"en"->"Track";else->"Estado"}
        "Carrière"->"Pro"
        else->full
    }else if(name=="Candidatures" && !fits)when(lang){
        "fr"->"Suivi"
        "en"->"Track"
        "es"->"Estado"
        "pt"->"Estado"
        else->full
    }else full
    Text(visible,modifier=Modifier.clearAndSetSemantics{contentDescription=full},
        style=MaterialTheme.typography.labelSmall,maxLines=if(visible!=full || scale>=1.5f)1 else 2,overflow=androidx.compose.ui.text.style.TextOverflow.Ellipsis)
}
@Composable private fun NativeTalentTabs(lang:String,wide:Boolean,onNavigate:(String)->Unit,modifier:Modifier=Modifier){
    val destinations=listOf(Triple("Accueil","/dashboard",R.drawable.alpha_ic_home),Triple("Emplois","/jobs",R.drawable.alpha_ic_work),
        Triple("J’IA","/ai/companion",R.drawable.alpha_ic_jia),
        Triple("Candidatures","/candidatures",R.drawable.alpha_ic_check),Triple("Carrière","/career-os",R.drawable.alpha_ic_person))
    if(wide)NavigationRail(modifier=modifier,windowInsets=WindowInsets(0,0,0,0)){
        destinations.forEach{(name,route,icon)->NavigationRailItem(selected=route=="/dashboard",onClick={if(route!="/dashboard")onNavigate(route)},
            icon={if(route=="/ai/companion") AlphaTabIcon(route,true,false) else Icon(androidx.compose.ui.res.painterResource(icon),null)},label={TalentTabLabel(name,lang)},alwaysShowLabel=true)}
    }else NavigationBar(modifier=modifier,containerColor=Color.Transparent,windowInsets=WindowInsets(0,0,0,0)){
        destinations.forEach{(name,route,icon)->NavigationBarItem(selected=route=="/dashboard",onClick={if(route!="/dashboard")onNavigate(route)},
            icon={if(route=="/ai/companion") AlphaTabIcon(route,true,false) else Icon(androidx.compose.ui.res.painterResource(icon),null,modifier=Modifier.size(24.dp))},label={TalentTabLabel(name,lang)},alwaysShowLabel=true)}
    }
}
