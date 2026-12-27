package com.jobly.android

import android.view.View
import android.view.ViewGroup
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.Alignment
import androidx.compose.animation.*
import androidx.compose.animation.core.tween
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.SecureFlagPolicy
import kotlinx.coroutines.launch
import androidx.navigation3.runtime.NavEntry
import androidx.navigation3.ui.NavDisplay

/** Persistent WebView + adaptive native navigation; never instantiate a second WebView. */
@Composable
internal fun AlphaNativeShell(content: View, navigation: AlphaNativeNavigation, themeMode: String,
    opening: Boolean, motion: Boolean, onOpeningComplete: () -> Unit, onNavigate: (String) -> Unit,
    onBack: () -> Unit, nativePublicRoute: String? = null, onPublicHome: () -> Unit = {},
    nativeLoginState: NativeLoginState? = null, onNativeLogin: (String, String, Boolean) -> Unit = { _, _, _ -> },
    onNativeLoginClose: () -> Unit = {}, nativeRecovery: NativeRecoveryGateway? = null,
    onRecoveryClose: () -> Unit = {}, onRecoveryLogin: () -> Unit = {},
    nativeActivation: NativeActivationGateway? = null, onActivationClose: () -> Unit = {}, onActivationLogin: () -> Unit = {},
    nativeSignupOtp: NativeSignupOtpState? = null, onSignupVerify: (String) -> Unit = {}, onSignupResend: () -> Unit = {},
    onSignupContinue: () -> Unit = {}, onSignupClose: () -> Unit = {},
    nativeSignupDetails: NativeSignupDetailsState? = null, onSignupDetails: (NativeSignupDetailsInput) -> Unit = {}, onSignupDetailsClose: () -> Unit = {}, onDetailsVerify: (String) -> Unit = {}, onDetailsResend: () -> Unit = {}, onDetailsContinue: () -> Unit = {}, onDetailsDraftClose: (NativeSignupDetailsInput) -> Unit = { onSignupDetailsClose() }, onIdentitySubmit: (NativeSignupIdentityInput) -> Unit = {}, nativeJiaWelcome: String? = null, onJiaContinue: () -> Unit = {}, onJiaBack: () -> Unit = {}, nativeEcosystem: Boolean? = null, onEcosystemAction: (String) -> Unit = {}, nativeTalentHome: NativeTalentHomeData? = null, nativeTalentLang: String = "fr", onTalentNavigate: (String) -> Unit = {}, onTalentSearch: (String) -> Unit = {}, onTalentDismissBonus: () -> Unit = {}, onTalentClose: () -> Unit = {}, onTalentAdmin: () -> Unit = {}, nativeJobs:NativeJobsData?=null,nativeJobsLang:String="fr",onJobsOpen:(String)->Unit={},onJobsMore:()->Unit={},onJobsFull:()->Unit={},onJobsAction:(String,String)->Unit={_,_->},nativeJobDetail:NativeJobDetailData?=null,onDetailFull:()->Unit={},onDetailBack:()->Unit={},nativeReview:NativeApplicationReviewData?=null,onReviewFull:()->Unit={},nativeTimeline:NativeApplicationTimelineData?=null,onTimelineFull:()->Unit={},nativeEditor:NativeApplicationEditorData?=null,onEditorAction:(String,String)->Unit={_,_->},onTimelineReview:()->Unit={},onTimelineAction:(String,String)->Unit={_,_->},nativeCvHub:Boolean=false,onCvAction:(String)->Unit={},nativeCareerJourney:NativeCareerJourneyData?=null,onCareerJourneyAction:(String)->Unit={},nativeCareerProjection:NativeCareerProjection?=null,onCareerProjectionAction:(String)->Unit={},onRadarOffer:(String)->Unit={},onJourneyMutation:(String)->Unit={},nativeB6Catalog:NativeB6Catalog?=null,onB6Action:(String,String)->Unit={_,_->},onScopedLoginAction:(String)->Unit={},identityPresentation:NativeIdentityPresentation=NativeIdentityPresentation(),onIdentityLanguage:(String)->Unit={},onLegacyRecovery:()->Unit={},onDetailAction:(String)->Unit={},nativeCvDraft:Map<String,String>?=null,onCvEdit:(String,String)->Unit={_,_->},ecosystemLang:String="fr",onCareerSystemBack:()->Unit={}, recruiterOffers:List<RecruiterOffer>?=null, onRecruiterAction:(String)->Unit={}) {
    AlphaDesignTheme(themeMode, motion = motion) {
        BoxWithConstraints(Modifier.fillMaxSize()) {
            val wide = maxWidth >= 600.dp
            val state = if (nativePublicRoute == null && nativeLoginState == null && nativeRecovery == null && nativeActivation == null && nativeSignupOtp == null && nativeSignupDetails == null && nativeJiaWelcome == null && nativeEcosystem == null && nativeTalentHome == null && nativeJobs == null && nativeJobDetail == null && nativeReview == null && nativeTimeline == null && !nativeCvHub && nativeCareerJourney == null && nativeCareerProjection == null && nativeB6Catalog == null) navigation.state else null
            val fontScale = LocalDensity.current.fontScale
            val navHeight = if (fontScale > 1.3f) 104.dp else 84.dp
            val haptic = LocalHapticFeedback.current
            val keyboardVisible = WindowInsets.ime.getBottom(LocalDensity.current) > 0
            val select: (String) -> Unit = { root ->
                navigation.target(root)?.takeIf { it != state?.route }?.let {
                    if (motion) haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                    onNavigate(it)
                }
            }
            val drawer = rememberDrawerState(DrawerValue.Closed)
            val scope = rememberCoroutineScope()
            val drawerAvailable = state != null && !keyboardVisible && AlphaRoutes.secondaryTabs(state.role).isNotEmpty()
            LaunchedEffect(state?.role, drawerAvailable) { drawer.snapTo(DrawerValue.Closed) }
            ModalNavigationDrawer(drawerState = drawer, gesturesEnabled = drawerAvailable && drawer.isOpen,
                drawerContent = {
                    if (drawerAvailable && state != null) ModalDrawerSheet {
                        Column(Modifier.fillMaxHeight().widthIn(max = 320.dp).verticalScroll(rememberScrollState()).padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text(if (state.lang == "en") "More" else "Autres espaces", style = MaterialTheme.typography.titleLarge)
                            AlphaRoutes.secondaryTabs(state.role).forEach { tab ->
                                NavigationDrawerItem(label = { Text(if (state.lang == "en") tab.en else tab.fr) },
                                    selected = state.tab == tab.root, icon = { AlphaTabIcon(tab.root) },
                                    onClick = { scope.launch { drawer.close(); select(tab.root) } })
                            }
                        }
                    }
                }) {
            Column(Modifier.fillMaxSize().safeDrawingPadding()) {
                if (drawerAvailable && state != null) {
                    key(state.role) { AlphaSecondaryMenu(state) { scope.launch { drawer.open() } } }
                }
                Row(Modifier.weight(1f).fillMaxWidth()) {
                    if (wide && state != null && !keyboardVisible) {
                        AlphaNavDisplay(state, Modifier.width(if(fontScale > 1.3f) 112.dp else 96.dp).fillMaxHeight(), true, motion, select, onBack)
                    }
                    if (nativePublicRoute != null) {
                        if(NativePublicPassContract.code(nativePublicRoute)!=null) NativePublicPassScreen(nativePublicRoute,onPublicHome,Modifier.weight(1f).fillMaxHeight())
                        else NativePublicPage(nativePublicRoute, onPublicHome, Modifier.weight(1f).fillMaxHeight())
                    } else Box(Modifier.weight(1f).fillMaxHeight()) { AndroidView(factory = {
                        (content.parent as? ViewGroup)?.removeView(content)
                        content
                    }, modifier = Modifier.fillMaxSize())
                        if(recruiterOffers!=null && state?.role=="recruiter" && state.route=="/recruiter/jobs") RecruiterOffersScreen(recruiterOffers,state.lang,onRecruiterAction)
                    }
                }
                if (!wide && state != null && !keyboardVisible) {
                    Surface(Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 4.dp),
                        shape = RoundedCornerShape(28.dp), color = MaterialTheme.colorScheme.surface,
                        tonalElevation = 3.dp) {
                        AlphaNavDisplay(state, Modifier.fillMaxWidth().height(navHeight), false, motion, select, onBack)
                    }
                }
            }
            }
            if (nativeLoginState != null) NativeLoginScreen(nativeLoginState, motion, onNativeLogin, onNativeLoginClose,onScopedLoginAction)
            if (nativeRecovery != null) NativeRecoveryScreen(nativeRecovery, motion, onRecoveryClose, onRecoveryLogin,identityPresentation,onIdentityLanguage,onLegacyRecovery)
            if (nativeActivation != null) NativeActivationScreen(nativeActivation, motion, onActivationClose, onActivationLogin,identityPresentation,onIdentityLanguage)
            if (nativeSignupOtp != null) NativeSignupOtpScreen(nativeSignupOtp, motion, onSignupVerify, onSignupResend, onSignupContinue, onSignupClose)
            if (nativeSignupDetails != null) NativeSignupDetailsScreen(nativeSignupDetails, motion, onSignupDetails, onSignupDetailsClose, onDetailsVerify, onDetailsResend, onDetailsContinue, onDetailsDraftClose, onIdentitySubmit)
            if (nativeJiaWelcome != null) NativeJiaWelcomeScreen(nativeJiaWelcome,motion,onJiaContinue,onJiaBack)
            if (nativeEcosystem != null) NativeEcosystemScreen(nativeEcosystem,onEcosystemAction,ecosystemLang)
            if (nativeTalentHome != null) Surface(Modifier.fillMaxSize(),color=MaterialTheme.colorScheme.background){
                NativeTalentHomeScreen(nativeTalentHome,nativeTalentLang,onTalentNavigate,onTalentSearch,onTalentDismissBonus,
                    Modifier.safeDrawingPadding(),onClose=onTalentClose,motion=motion,onAdmin=onTalentAdmin)
            }
            if(nativeJobs!=null)Surface(Modifier.fillMaxSize(),color=MaterialTheme.colorScheme.background){NativeJobsScreen(nativeJobs,nativeJobsLang,onJobsOpen,onJobsMore,onJobsFull,Modifier.safeDrawingPadding(),onJobsAction)}
            if(nativeJobDetail!=null)Surface(Modifier.fillMaxSize(),color=MaterialTheme.colorScheme.background){NativeJobDetailScreen(nativeJobDetail,nativeJobsLang,onDetailFull,onDetailBack,Modifier.safeDrawingPadding(),onDetailAction)}
            if(nativeReview!=null&&nativeEditor==null)Surface(Modifier.fillMaxSize(),color=MaterialTheme.colorScheme.background){NativeApplicationReviewScreen(nativeReview,nativeJobsLang,onReviewFull,Modifier.safeDrawingPadding())}
            if(nativeEditor!=null)NativeApplicationEditorScreen(nativeEditor,nativeJobsLang,onEditorAction)
            if(nativeTimeline!=null)Dialog(onDismissRequest=onTimelineFull,properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn,usePlatformDefaultWidth=false,dismissOnClickOutside=false)){Surface(Modifier.fillMaxSize(),color=MaterialTheme.colorScheme.background){NativeApplicationTimelineScreen(nativeTimeline,nativeJobsLang,onTimelineFull,Modifier.safeDrawingPadding(),onTimelineReview,onTimelineAction)}}
            if(nativeCvHub)Dialog(onDismissRequest={onCvAction("web")},properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn,usePlatformDefaultWidth=false,dismissOnClickOutside=false)){Surface(Modifier.fillMaxSize(),color=MaterialTheme.colorScheme.background){NativeCvHubScreen(nativeJobsLang,onCvAction,Modifier.safeDrawingPadding().imePadding(),nativeCvDraft,onCvEdit)}}
            if(nativeB6Catalog!=null)NativeB6CatalogScreen(nativeB6Catalog,nativeJobsLang,onB6Action)
            if(nativeCareerProjection!=null)NativeCareerProjectionScreen(nativeCareerProjection,nativeJobsLang,onCareerProjectionAction,onRadarOffer,onCareerSystemBack,motion)
            if(nativeCareerJourney!=null)NativeCareerJourneyScreen(nativeCareerJourney,nativeJobsLang,onCareerJourneyAction,onJourneyMutation,onCareerSystemBack,motion)
            AnimatedVisibility(visible = opening && motion, exit = fadeOut(tween(350))) {
                AlphaOpening(alphaDark(themeMode), onOpeningComplete)
            }
        }
    }
}

@Composable private fun AlphaNavDisplay(state: AlphaNavSnapshot,
    modifier: Modifier, wide: Boolean, motion: Boolean, onSelect: (String) -> Unit, onBack: () -> Unit) {
    NavDisplay(backStack = state.stack, modifier = modifier, onBack = onBack,
        transitionSpec = { if(motion) fadeIn(tween(180)) togetherWith fadeOut(tween(120)) else EnterTransition.None togetherWith ExitTransition.None },
        popTransitionSpec = { if(motion) fadeIn(tween(180)) togetherWith fadeOut(tween(120)) else EnterTransition.None togetherWith ExitTransition.None },
        predictivePopTransitionSpec = { if(motion) fadeIn(tween(180)) togetherWith fadeOut(tween(120)) else EnterTransition.None togetherWith ExitTransition.None },
        entryProvider = { key -> NavEntry(key) {
            val tabs = AlphaRoutes.primaryTabs(state.role)
            if (wide) NavigationRail(containerColor = MaterialTheme.colorScheme.surface, windowInsets = WindowInsets(0,0,0,0)) {
                tabs.forEach { tab ->
                    NavigationRailItem(selected = state.tab == tab.root, onClick = { onSelect(tab.root) },
                        icon = { AlphaTabIcon(tab.root, tabs.size == 5 && tab == tabs[2], state.tab == tab.root) }, label = { AlphaTabLabel(tab,state.lang) }, alwaysShowLabel = true)
                }
            } else NavigationBar(containerColor = MaterialTheme.colorScheme.surface, tonalElevation = 3.dp,
                windowInsets = WindowInsets(0, 0, 0, 0)) {
                tabs.forEach { tab ->
                    NavigationBarItem(selected = state.tab == tab.root, onClick = { onSelect(tab.root) },
                        icon = { AlphaTabIcon(tab.root, tabs.size == 5 && tab == tabs[2], state.tab == tab.root) }, label = { AlphaTabLabel(tab,state.lang) }, alwaysShowLabel = true)
                }
            }
        } })
}
@Composable private fun AlphaSecondaryMenu(state: AlphaNavSnapshot, onOpen: () -> Unit) {
    val selected = AlphaRoutes.secondaryTabs(state.role).firstOrNull { it.root == state.tab }
    Box(Modifier.fillMaxWidth().padding(horizontal = 12.dp)) {
        TextButton(onClick = onOpen, modifier = Modifier.heightIn(min = 48.dp)) {
            Text("☰")
            Spacer(Modifier.width(8.dp))
            Text(selected?.let { if (state.lang == "en") it.en else it.fr }
                ?: if (state.lang == "en") "More" else "Autres espaces")
        }
    }
}
@Composable private fun AlphaTabLabel(tab: AlphaTab, lang: String) {
    JoblyTabLabel(if (lang == "en") tab.en else tab.fr)
}
// Keep the full string in the semantics tree. A long press reveals it at the user's font size.
@OptIn(ExperimentalMaterial3Api::class)
@Composable internal fun JoblyTabLabel(name: String) {
    val lines = if (LocalDensity.current.fontScale > 1.3f) 1 else 2
    TooltipBox(
        positionProvider = TooltipDefaults.rememberPlainTooltipPositionProvider(),
        tooltip = { PlainTooltip { Text(name) } },
        state = rememberTooltipState()
    ) {
        Text(
            name,
            maxLines = lines,
            overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis,
            textAlign = TextAlign.Center,
            style = MaterialTheme.typography.labelSmall
        )
    }
}

@Composable internal fun AlphaTabIcon(route: String, central: Boolean = false, selected: Boolean = false) {
    if (central) {
        Surface(shape = RoundedCornerShape(10.dp), color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.primaryContainer) {
            Box(Modifier.size(36.dp), contentAlignment = Alignment.Center) {
                Icon(painterResource(alphaTabIcon(route)), contentDescription = null, modifier = Modifier.size(26.dp))
            }
        }
        return
    }
    Icon(painterResource(alphaTabIcon(route)), contentDescription = null, modifier = Modifier.size(24.dp))
}
private fun alphaTabIcon(route: String): Int = when {
    route.endsWith("/jobs") -> R.drawable.alpha_ic_work
    route.endsWith("/companion") || route.endsWith("/jia") -> R.drawable.alpha_ic_jia
    route.endsWith("/candidatures") || route.endsWith("/validations") -> R.drawable.alpha_ic_check
    route.endsWith("/career-os") || route.endsWith("/talents") || route.endsWith("/accounts") || route.endsWith("/demandes") -> R.drawable.alpha_ic_person
    route.endsWith("/ats") || route.endsWith("/workspaces") || route.endsWith("/dossiers") || route.endsWith("/analytics") || route.endsWith("/rapports") -> R.drawable.alpha_ic_grid
    route.endsWith("/referral") || route.endsWith("/trajets") || route.endsWith("/mobility") -> R.drawable.alpha_ic_link
    route.endsWith("/payment") || route.endsWith("/finance") || route.endsWith("/financements") -> R.drawable.alpha_ic_wallet
    else -> R.drawable.alpha_ic_home
}
