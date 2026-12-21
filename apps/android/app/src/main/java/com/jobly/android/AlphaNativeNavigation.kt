package com.jobly.android

import android.net.Uri
import androidx.lifecycle.ViewModel
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue

internal data class AlphaTab(val root: String, val fr: String, val en: String, val glyph: String)
internal data class AlphaNavSnapshot(val role: String, val tab: String?, val route: String, val lang: String, val stack: List<String>)

internal object AlphaRoutes {
    val tabs = mapOf(
        "talent" to listOf(AlphaTab("/dashboard", "Accueil", "Home", "⌂"), AlphaTab("/jobs", "Offres", "Jobs", "▣"), AlphaTab("/ai/companion", "J’IA", "J’IA", "✦"), AlphaTab("/candidatures", "Candidatures", "Applications", "✓"), AlphaTab("/career-os", "Carrière", "Career", "◉")),
        "recruiter" to listOf(AlphaTab("/recruiter", "Accueil", "Home", "⌂"), AlphaTab("/recruiter/jobs", "Offres", "Jobs", "▣"), AlphaTab("/recruiter/talents", "Talents", "Talent", "♧"), AlphaTab("/recruiter/candidatures", "Candidatures", "Applications", "✓"), AlphaTab("/recruiter/ats", "ATS", "ATS", "▦")),
        "partner" to listOf(AlphaTab("/partner", "Accueil", "Home", "⌂"), AlphaTab("/partner/referral", "Parrainage", "Referrals", "↗"), AlphaTab("/partner/payment", "Paiements", "Payments", "▤")),
        "admin" to listOf(AlphaTab("/admin", "Accueil", "Home", "•"), AlphaTab("/admin/accounts", "Comptes", "Accounts", "•"), AlphaTab("/admin/workspaces", "Opérations", "Operations", "•"), AlphaTab("/admin/finance", "Finances", "Finance", "•"), AlphaTab("/admin/analytics", "Pilotage", "Analytics", "•")),
        "institution" to listOf(AlphaTab("/institution", "Accueil", "Home", "•"), AlphaTab("/institution/mobility", "Mobilité", "Mobility", "•")),
        "mobility-onboarding" to listOf(AlphaTab("/bons-plans/mobility/partner/dashboard", "Inscription", "Registration", "•")),
        "mobility-FINANCE" to listOf(AlphaTab("/bons-plans/mobility/partner/dashboard", "Accueil", "Home", "•"), AlphaTab("/bons-plans/mobility/partner/dossiers", "Dossiers", "Cases", "•"), AlphaTab("/bons-plans/mobility/partner/financements", "Financements", "Funding", "•"), AlphaTab("/bons-plans/mobility/partner/rapports", "Rapports", "Reports", "•")),
        "mobility-HOUSING" to listOf(AlphaTab("/bons-plans/mobility/partner/dashboard", "Accueil", "Home", "•"), AlphaTab("/bons-plans/mobility/partner/demandes", "Demandes", "Requests", "•"), AlphaTab("/bons-plans/mobility/partner/logements", "Logements", "Housing", "•"), AlphaTab("/bons-plans/mobility/partner/rapports", "Rapports", "Reports", "•")),
        "mobility-TRANSPORT" to listOf(AlphaTab("/bons-plans/mobility/partner/dashboard", "Accueil", "Home", "•"), AlphaTab("/bons-plans/mobility/partner/trajets", "Trajets", "Trips", "•"), AlphaTab("/bons-plans/mobility/partner/validations", "Validations", "Approvals", "•"), AlphaTab("/bons-plans/mobility/partner/rapports", "Rapports", "Reports", "•"))
    )
    // Four primary destinations at most. The unchanged server-authorized registry
    // remains complete; overflow is presentation only and never grants access.
    fun primaryTabs(role: String): List<AlphaTab> {
        val all = tabs[role].orEmpty()
        val secondary = when (role) {
            "talent" -> "/ai/companion"
            "recruiter" -> "/recruiter/ats"
            "admin" -> "/admin/analytics"
            else -> null
        }
        return all.filterNot { it.root == secondary }.take(4)
    }
    // Derived from ALPHA_DRAWER and ALPHA_ACCOUNT; query-bound destinations stay on Web.
    private val supplemental = mapOf(
        "talent" to listOf<AlphaTab>(AlphaTab("/bons-plans", "Bons plans", "Good deals", "•"), AlphaTab("/communities", "Communauté", "Community", "•"), AlphaTab("/campus", "Campus", "Campus", "•"), AlphaTab("/events", "Événements", "Events", "•"), AlphaTab("/market-intelligence", "Marché de l’emploi", "Labour market", "•"), AlphaTab("/abonnement", "Mon abonnement", "Subscription", "•"), AlphaTab("/notifications", "Notifications", "Notifications", "•"), AlphaTab("/support", "Aide et assistance", "Help and support", "•"), AlphaTab("/offline", "Hors connexion", "Offline", "•"), AlphaTab("/talent/settings", "Mon compte", "My account", "•"), AlphaTab("/jobly-id", "JOBLY ID", "JOBLY ID", "•"), AlphaTab("/settings", "Sécurité et sauvegarde", "Security and backup", "•")),
        "recruiter" to listOf<AlphaTab>(AlphaTab("/offline", "Hors connexion", "Offline", "•"), AlphaTab("/recruiter/mobility", "Mobilité", "Mobility", "•"), AlphaTab("/recruiter/profile", "Profil entreprise", "Company profile", "•"), AlphaTab("/notifications", "Notifications", "Notifications", "•"), AlphaTab("/support", "Aide et assistance", "Help and support", "•"), AlphaTab("/recruiter/settings", "Mon compte", "My account", "•"), AlphaTab("/settings", "Sécurité et sauvegarde", "Security and backup", "•")),
        "partner" to listOf<AlphaTab>(AlphaTab("/partner/profile", "Profil partenaire", "Partner profile", "•"), AlphaTab("/notifications", "Notifications", "Notifications", "•"), AlphaTab("/support", "Aide et assistance", "Help and support", "•"), AlphaTab("/partner/settings", "Mon compte", "My account", "•"), AlphaTab("/partner/kyc", "Vérification KYC", "KYC verification", "•"), AlphaTab("/settings", "Sécurité et sauvegarde", "Security and backup", "•")),
        "admin" to listOf<AlphaTab>(AlphaTab("/admin/community", "Communauté", "Community", "•"), AlphaTab("/admin/support", "Support", "Support", "•"), AlphaTab("/admin/jia", "J’IA", "J’IA", "•")),
        "institution" to listOf<AlphaTab>()
    )
    fun secondaryTabs(role: String): List<AlphaTab> =
        (tabs[role].orEmpty().filterNot { it in primaryTabs(role) } + supplemental[role].orEmpty()).distinctBy { it.root }
    fun destinations(role:String):List<AlphaTab> = primaryTabs(role)+secondaryTabs(role)
    private val children: Map<String, Map<String, String>> = mapOf(
        "talent" to mapOf("/communities/[id]" to "/communities", "/events/payment/[paymentId]" to "/events", "/events/[id]" to "/events", "/events/create" to "/events", "/bons-plans/mobility" to "/bons-plans", "/bons-plans/mobility/talent/request" to "/bons-plans", "/bons-plans/mobility/talent/status" to "/bons-plans", "/bons-plans/mobility/talent/programs" to "/bons-plans", "/bons-plans/mobility/talent/pass" to "/bons-plans", "/ai/application" to "/ai/companion", "/ai/interview" to "/ai/companion", "/ai/learning" to "/ai/companion", "/applications/review/[id]" to "/candidatures", "/candidatures/gmail" to "/candidatures", "/career-brain" to "/career-os", "/career-gap" to "/career-os", "/career-gps" to "/career-os", "/career-journey" to "/career-os", "/career/recruitment360/[applicationId]" to "/candidatures", "/career/recruitment360/[applicationId]/review" to "/candidatures", "/cv" to "/career-os", "/jobs/[id]" to "/jobs", "/opportunities" to "/jobs", "/opportunity-radar" to "/jobs", "/readiness" to "/career-os", "/talent/cvs/original" to "/career-os", "/talent/cvs" to "/career-os", "/talent/profile" to "/career-os"),
        "recruiter" to mapOf("/recruiter/applications360" to "/recruiter/candidatures", "/recruiter/jobs/[id]" to "/recruiter/jobs", "/recruiter/jobs/new" to "/recruiter/jobs", "/recruiter/listings" to "/recruiter/jobs", "/recruiter/talents/profile" to "/recruiter/talents"),
        "partner" to mapOf("/partner/onboarding" to "/partner/kyc"),
        "admin" to mapOf("/admin/accounts/[id]" to "/admin/accounts", "/admin/events/payments" to "/admin/finance", "/admin/jobs/reprocess" to "/admin/workspaces", "/admin/mobility" to "/admin/workspaces", "/admin/partners/create" to "/admin/accounts", "/admin/payments/sms" to "/admin/finance", "/admin/promo-codes" to "/admin/finance", "/admin/workspaces/[code]" to "/admin/workspaces")
    )
    fun path(route: String): String = route.substringBefore('?').trimEnd('/').ifEmpty { "/" }
    fun safeRoute(route: String): Boolean {
        if (route.length !in 1..1000 || !route.startsWith("/") || route.startsWith("//") ||
            route.any { it.isISOControl() || it == '\\' || it == '#' }) return false
        val uri = Uri.parse(route)
        if (uri.isAbsolute || uri.authority != null) return false
        val p = uri.encodedPath ?: return false
        if (p.contains("%", ignoreCase = true) || p.split('/').any { it == "." || it == ".." }) return false
        return runCatching { uri.queryParameterNames.all { it in setOf("source", "focus") } }.getOrDefault(false)
    }
    // Only the existing share/offer destinations are eligible for external Android links.
    fun isDeepLinkPath(path: String?): Boolean {
        val p = path ?: return false
        if (p == "/jobs") return true
        return Regex("^/(jobs|offre|cv/share|pass|public/recruitment-listing|recruiter/discover|shared/analytics)/[A-Za-z0-9_-]{1,200}/?$").matches(p)
    }
    fun tab(role: String, route: String): String? {
        if (!safeRoute(route)) return null
        val p = path(route)
        destinations(role).firstOrNull { it.root == p }?.let { return it.root }
        return children[role]?.entries?.firstOrNull { (pattern, _) ->
            val a = pattern.split('/'); val b = p.split('/')
            a.size == b.size && a.zip(b).all { (x, y) ->
                if (x.startsWith("[") && x.endsWith("]")) y.matches(Regex("[A-Za-z0-9_-]{1,160}")) else x == y
            }
        }?.value
    }
}

/** In-memory per-session/per-tab navigation. Never used as an authorization grant.
 * No credential, token or route history is written to persistent storage. */
internal class AlphaNativeNavigation {
    var state by mutableStateOf<AlphaNavSnapshot?>(null)
        private set
    private var owner: String? = null
    private var role: String? = null
    private val stacks = mutableMapOf<String, MutableList<String>>()
    private var pendingCareerBack: CareerBackDispatch? = null
    internal class CareerBackDispatch(val route: String)
    fun matchesOwner(user: String): Boolean = owner == user && state?.role == "talent" && state?.route == "/dashboard"
    fun matchesJobsOwner(user:String):Boolean=owner==user&&state?.role=="talent"&&state?.route=="/jobs"
    fun matchesDetailOwner(user:String,route:String):Boolean=owner==user&&state?.role=="talent"&&state?.route==route&&Regex("^/jobs/[A-Za-z0-9_-]{1,160}\\?source=(discovery|recruiter)$").matches(route)
    fun matchesReviewOwner(user:String,route:String):Boolean=owner==user&&state?.role=="talent"&&state?.route==route&&Regex("^/applications/review/[A-Za-z0-9_-]{1,160}$").matches(route)
    fun matchesTimelineOwner(user:String):Boolean=owner==user&&state?.role=="talent"&&state?.route=="/candidatures"
    fun matchesCvOwner(user:String):Boolean=owner==user&&state?.role=="talent"&&state?.route=="/talent/cvs"
    fun matchesCareerJourneyOwner(user:String):Boolean=owner==user&&state?.role=="talent"&&state?.route=="/career-journey"
    fun matchesCareerProjectionOwner(user:String,route:String):Boolean=owner==user&&state?.role=="talent"&&state?.route==route&&route in NativeCareerProjectionContract.routes
    fun matchesB6Owner(user:String,route:String):Boolean=owner==user&&state?.route==route&&NativeB6CatalogContract.acceptsRoute(route)&&(if(route==NativeProviderRegistrationContract.ROUTE&&state?.role=="mobility-onboarding")true else if(route in NativeB6ProviderContract.routes||route in NativeB6ProviderContract.workspaceRoutes)state?.role?.startsWith("mobility-")==true&&NativeB6ProviderContract.navigationRole(route,state?.role?.removePrefix("mobility-")) else if(route in NativeB6CatalogContract.partnerRoutes)state?.role=="partner" else if(route in NativeB6CatalogContract.institutionRoutes)state?.role=="institution" else state?.role=="talent")
    fun matchesB6ProviderSnapshot(data:NativeB6Catalog):Boolean=if(data.route==NativeProviderRegistrationContract.ROUTE&&state?.role=="mobility-onboarding")data.providerRole==null else if(data.route==NativeProviderRegistrationContract.ROUTE&&!data.loading&&!data.loadFailure)data.providerRole!=null&&state?.role=="mobility-"+data.providerRole else data.providerRole==null||state?.role=="mobility-"+data.providerRole
    fun hide() { state = null; pendingCareerBack = null }
    fun reset() { hide(); owner = null; role = null; stacks.clear() }

    fun sync(user: String, nextRole: String, route: String, lang: String): Boolean {
        if (!user.matches(Regex("[A-Za-z0-9_-]{1,100}")) || nextRole !in AlphaRoutes.tabs ||
            !AlphaRoutes.safeRoute(route)) { hide(); return false }
        val tab = AlphaRoutes.tab(nextRole, route) ?: run { hide(); return false }
        if (owner != user || role != nextRole) { reset(); owner = user; role = nextRole }
        val stack = stacks.getOrPut(tab) { mutableListOf(tab) }
        if (stack.last() != route) {
            val previous = stack.lastIndexOf(route)
            if (previous >= 0) while (stack.lastIndex > previous) stack.removeAt(stack.lastIndex)
            else { stack.add(route); if (stack.size > 32) stack.removeAt(1) }
        }
        if (state?.route != route) pendingCareerBack = null
        state = AlphaNavSnapshot(nextRole, tab, route, if (lang == "en") "en" else "fr", stack.toList())
        return true
    }
    fun target(root: String): String? {
        val s = state ?: return null
        if (AlphaRoutes.destinations(s.role).none { it.root == root }) return null
        return stacks[root]?.lastOrNull() ?: root
    }
    fun claimCareerBack(): CareerBackDispatch? {
        val current = state ?: return null
        if (current.role != "talent" || pendingCareerBack != null) return null
        if (current.route != "/career-journey" && current.route !in NativeCareerProjectionContract.routes) return null
        val destination = backTarget() ?: return null
        if (AlphaRoutes.tab(current.role, destination) != current.tab) return null
        return CareerBackDispatch(destination).also { pendingCareerBack = it }
    }

    fun releaseCareerBack(dispatch: CareerBackDispatch) {
        if (pendingCareerBack === dispatch) pendingCareerBack = null
    }
    fun backTarget(): String? {
        val s = state ?: return null
        return s.stack.getOrNull(s.stack.lastIndex - 1)
    }
}

/** Retains navigation only in memory over Activity recreation, never across process death. */
internal class AlphaNavigationViewModel : ViewModel() {
    val navigation = AlphaNativeNavigation()
    override fun onCleared() { navigation.reset(); super.onCleared() }
}
