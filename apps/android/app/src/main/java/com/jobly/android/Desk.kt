package com.jobly.android

import org.json.JSONObject

internal enum class Desk(val route:String,val fr:String,val en:String,val api:String=""){
    SETUP("/admin-setup","Activation administrateur","Admin setup"),
    INDEX("/admin/jobs/reprocess","Réindexation","Reindex jobs"),
    HELPER("/jia/android-assist","Assistance formulaire","Form assistant"),
    EXTENSION("/jia/extension","Extension ordinateur","Desktop extension"),
    PASS("/bons-plans/mobility/talent/pass","Mon pass","My pass","/mobility/pass"),
    REQUEST("/bons-plans/mobility/talent/request","Demander une aide","Request assistance","/matches/last-accepted"),
    PUBLISH("/events/create","Créer un événement","Create event"),
    INSTITUTE("/institution","Établissements","Institutions","/institution/mobility/dashboard"),
    INST_MOB("/institution/mobility","Mobilité institutionnelle","Institution mobility","/institution/mobility/dashboard"),
    PROVIDER("/bons-plans/mobility/partner/dashboard","Prestataire mobilité","Mobility provider","/mobility/partner/me"),
    DEMAND("/bons-plans/mobility/partner/demandes","Demandes","Requests","/mobility/partner/assignments"),
    FOLDERS("/bons-plans/mobility/partner/dossiers","Dossiers affectés","Assigned files","/mobility/partner/assignments"),
    FUND("/bons-plans/mobility/partner/financements","Financements","Financing","/mobility/partner/services"),
    HOUSING("/bons-plans/mobility/partner/logements","Logements","Housing","/mobility/partner/services"),
    TRIPS("/bons-plans/mobility/partner/trajets","Trajets","Trips","/mobility/partner/assignments"),
    CHECKS("/bons-plans/mobility/partner/validations","Valider un pass","Validate pass","/mobility/partner/assignments"),
    STATS("/bons-plans/mobility/partner/rapports","Bilans mobilité","Mobility reports","/mobility/partner/reports?format=json"),
    START_COMPANY("/recruiter/onboarding","Configurer l’entreprise","Company setup","/recruiter/profile"),
    SHARE_JOB("/jia/share","Analyser une annonce","Review a posting"),
    TRANSVERSAL("/admin/jia","Pilotage J’IA","J’IA insights","/admin/jia/intelligence"),
    CREATE_PARTNER("/admin/partners/create","Créer un partenaire","Create partner"),
    PARTNER_START("/partner/onboarding","Dossier partenaire","Partner file","/partner/ba-onboarding"),
    OFFLINE("/offline","Hors connexion","Offline"),
    GPS("/career-gps","Étapes de carrière","Career roadmap","/career-os"),
    GAP("/career-gap","Axes de progression","Development areas","/career-os"),
    READY("/readiness","Préparation","Readiness","/career-os"),
    MARKET("/market-intelligence","Marché de l’emploi","Labour market","/jobs?page=1&limit=50"),
    CVS("/talent/cvs","Mes CV","My résumés","/profile"),
    ORIGINAL("/talent/cvs/original","CV original","Original résumé","/profile"),
    CV("/cv","Parcours et compétences","Experience and skills","/profile"),
    MOBILITY("/bons-plans/mobility","Mobilité","Mobility"),
    STATUS("/bons-plans/mobility/talent/status","Suivi mobilité","Mobility status","/mobility/request?current=1"),
    INTERVIEW("/ai/interview","Simulation d’entretien","Interview practice"),
    LEARN("/ai/learning","Formation","Learning"),
    WRITER("/ai/application","Préparer ma candidature","Application coach"),
    JIA("/ai/companion","J’IA","J’IA","/jia/conversations?ecosystem=TALENT"),
    VISIBILITY("/talent/settings","Visibilité","Visibility","/talent/discoverability"),
    RSET("/recruiter/settings","Sécurité du recruteur","Recruiter security","/device-sessions"),
    AGREEMENT("/recruiter/mobility","Convention mobilité","Mobility agreement","/mobility/recruiter/agreement"),
    AMOB("/admin/mobility","Budgets mobilité","Mobility budgets","/mobility/admin/programs"),
    AJIA("/admin/jia/chat","Historique J’IA","J’IA history","/jia/conversations?ecosystem=ADMIN"),
    EVENTS("/events","Événements","Events","/events"),
    GROUPS("/communities","Communautés","Communities","/community"),
    DEALS("/bons-plans","Bons plans","Deals","/bon-plans"),
    CAMPUS("/campus","Campus","Campus","/campus/opportunities"),
    PROGRAMS("/bons-plans/mobility/talent/programs","Programmes de mobilité","Mobility programs","/mobility/programs"),
    RADAR("/opportunity-radar","Radar des offres","Opportunity radar","/career-journey/radar"),
    JOURNEY("/career-journey","Parcours de carrière","Career journey","/career-journey"),
    GMAIL("/candidatures/gmail","Connexion Gmail","Gmail connection","/talent/gmail/status"),
    COMPANY("/recruiter/profile","Profil entreprise","Company profile","/recruiter/profile"),
    LISTINGS("/recruiter/listings","Listes officielles","Official listings","/recruitment360/listings"),
    PROCESS("/recruiter/applications360","Recrutement 360","Recruitment 360","/recruitment360/applications"),
    REPORTS("/admin/analytics","Rapports","Reports","/admin/analytics/reports"),
    CODES("/admin/promo-codes","Codes promotionnels","Promo codes","/admin/promo-codes"),
    MODERATION("/admin/community","Signalements","Community reports","/admin/moderation/community"),
    MANUAL("/admin/events/payments","Justificatifs événements","Event receipts","/admin/events/manual-payments"),
    SMS("/admin/payments/sms","Comptes marchands","Merchant accounts","/payments/sms/config"),
    PSET("/partner/settings","Compte partenaire","Partner account","/partner/native-referral?view=/partner/settings"),
    KYC("/partner/kyc","Vérification KYC","KYC verification","/partner/native-referral?view=/partner/kyc"),
    HOME("/dashboard","Accueil","Home"),
    JOBS("/jobs","Offres","Jobs","/jobs"),
    MATCH("/opportunities","Pour moi","Matches","/opportunities"),
    FILES("/candidatures","Candidatures","Applications","/applications"),
    CAREER("/career-os","Carrière","Career","/career-os"),
    BRAIN("/career-brain","Objectifs et missions","Goals and missions","/career-brain"),
    PROFILE("/talent/profile","Profil professionnel","Professional profile","/profile"),
    PLAN("/abonnement","Mon abonnement","Subscription","/entitlements"),
    ID("/jobly-id","Identifiant Jobly","Jobly ID","/me"),
    EMPLOYER("/recruiter","Accueil","Home"),
    OFFERS("/recruiter/jobs","Offres","Jobs","/recruiter/jobs"),
    PEOPLE("/recruiter/talents","Talents","Talent","/recruiter/talents"),
    INBOX("/recruiter/candidatures","Dossiers","Applications","/recruiter/applications?markViewed=0"),
    ATS("/recruiter/ats","ATS","ATS","/recruiter/applications?markViewed=0"),
    NEW("/recruiter/jobs/new","Créer une offre","Create job"),
    PARTNER("/partner","Accueil","Home"),
    REFERRAL("/partner/referral","Parrainage","Referrals","/partner/native-referral"),
    PAY("/partner/payment","Paiements","Payments","/partner/native-referral?view=/partner/payment"),
    BUSINESS("/partner/profile","Profil","Profile","/partner/profile"),
    ADMIN("/admin","Accueil","Home"),
    ACCOUNTS("/admin/accounts","Comptes","Accounts","/admin/accounts"),
    SPACES("/admin/workspaces","Opérations","Operations","/admin/workspaces"),
    FINANCE("/admin/finance","Finances","Finance","/admin/finance/overview"),
    CASES("/admin/support","Assistance","Support","/admin/support/tickets"),
    ALERTS("/notifications","Notifications","Notifications","/notifications?limit=50"),
    SUPPORT("/support","Assistance","Support","/support/tickets"),
    SECURITY("/settings","Appareils connectés","Connected devices","/device-sessions");

    companion object {
        fun allowed(role:String):List<Desk> = when(role){
            "talent" -> listOf(HOME,JOBS,JIA,FILES,CAREER,MATCH,GPS,GAP,READY,MARKET,CVS,ORIGINAL,CV,MOBILITY,STATUS,INTERVIEW,LEARN,WRITER,SHARE_JOB,VISIBILITY,PROFILE,BRAIN,ID,PLAN,EVENTS,GROUPS,DEALS,CAMPUS,PROGRAMS,RADAR,JOURNEY,GMAIL,ALERTS,SUPPORT,SECURITY,HELPER,EXTENSION,REQUEST,PASS,PUBLISH,INSTITUTE,INST_MOB,SETUP,OFFLINE)
            "recruiter" -> listOf(EMPLOYER,OFFERS,PEOPLE,INBOX,ATS,NEW,AGREEMENT,COMPANY,START_COMPANY,LISTINGS,PROCESS,ALERTS,SUPPORT,RSET,EXTENSION,PUBLISH,INSTITUTE,INST_MOB,SETUP,OFFLINE)
            "partner" -> listOf(PARTNER,REFERRAL,PAY,BUSINESS,ALERTS,PARTNER_START,PSET,KYC,SUPPORT,SECURITY,PROVIDER,DEMAND,FOLDERS,FUND,HOUSING,TRIPS,CHECKS,STATS,SETUP,OFFLINE)
            "admin" -> listOf(ADMIN,ACCOUNTS,SPACES,FINANCE,REPORTS,CASES,CODES,MODERATION,MANUAL,SMS,AMOB,AJIA,TRANSVERSAL,CREATE_PARTNER,INDEX,INSTITUTE,INST_MOB,OFFLINE)
            else -> emptyList()
        }
    }
}

/** Browsing is separate from subscribing to an alert. The server alone decides
 * entitlement for a multi-country search. Never widen a denied or empty market. */
internal fun jobFeedQuery(page:Int,term:String,scope:String,countries:List<String>):String {
    require(page>0)
    val codes=countries.map{it.trim().uppercase(java.util.Locale.ROOT)}.distinct()
    val market=when(scope){
        "local" -> ""
        "africa" -> "&scope=africa"
        "countries" -> {
            require(codes.size>=2 && codes.all{it.matches(Regex("[A-Z]{2}"))})
            "&scope=countries&targetCountryCodes="+java.net.URLEncoder.encode(codes.joinToString(","),"UTF-8")
        }
        else -> throw IllegalArgumentException("Unknown market")
    }
    val query=term.trim().takeIf{it.isNotEmpty()}?.let{
        "&q="+java.net.URLEncoder.encode(it,"UTF-8")
    }.orEmpty()
    return "?page=$page&limit=20"+query+market
}

internal fun projectJobFeed(data:JSONObject,page:Int,scope:String,countries:List<String>) {
    val market=data.optJSONObject("market")
    if(market!=null){
        check(market.field("scope")==scope)
        if(scope=="countries")check(market.strings("targetCountryCodes").toSet()==
            countries.map{it.trim().uppercase(java.util.Locale.ROOT)}.toSet())
    }else check(scope=="local")
    val rows=data.rows("jobs")
    if(data.has("page"))check(data.getInt("page")==page)
    if(data.has("count"))check(data.getInt("count")==rows.size)
    if(data.has("totalAvailable")){
        val total=data.getInt("totalAvailable")
        check(total>=rows.size)
        // A contradictory empty first page is a service error, not an empty market.
        if(page==1 && total>0)check(rows.isNotEmpty())
    }
    for(row in rows){
        val name=(row.optJSONObject("company")?.opt("name") as? String)?.trim().orEmpty()
        if(name.isNotEmpty() && row.field("companyName").isBlank())row.put("companyName",name)
    }
}

internal suspend fun JoblySession.readDesk(tab:Desk,page:Int=1,talentSearch:String="",
    jobScope:String="local",jobCountries:List<String> = emptyList()):JSONObject {
    require(tab in Desk.allowed(role) && page>0)
    require(!institutionOnly || tab==Desk.INSTITUTE || tab==Desk.INST_MOB)
    if(tab.api.isBlank())return JSONObject()
    val suffix=when{
        tab==Desk.JOBS->jobFeedQuery(page,talentSearch,jobScope,jobCountries)+
            if(role=="talent" && page==1 && jobScope=="local" && talentSearch.isBlank())"&remoteCard=cm1" else ""
        tab==Desk.ACCOUNTS->"?nativePage=$page"
        tab==Desk.PEOPLE->"?nativePage=$page"+if(talentSearch.isBlank())"" else "&search="+java.net.URLEncoder.encode(talentSearch,"UTF-8")
        tab==Desk.PAY->"&page=$page"
        tab==Desk.STATS->"&nativePage=$page"
        tab==Desk.CHECKS->"?nativePage=$page&validation=1"
        tab in providerPages || tab==Desk.PROGRAMS->"?nativePage=$page"
        else->""
    }
    val data=try{call(tab.api+suffix)}catch(e:JoblyFailure){if(tab==Desk.STATUS && e.status==404)JSONObject().put("empty",true) else throw e}
    if(!data.optBoolean("available",true))throw JoblyFailure(503)
    if(tab==Desk.JOBS)projectJobFeed(data,page,jobScope,jobCountries)
    if(tab in providerPages){
        val me=call(Desk.PROVIDER.api)
        if(tab !in providerTargets(me))return JSONObject().put("providerDenied",true)
        val service=me.getJSONObject("provider").field("providerType").let{if(it=="FINANCE")"FINANCING" else it}
        data.put("verifiedService",service)
    }
    if(tab in providerPages || tab==Desk.PROGRAMS){
        val paging=data.optJSONObject("pagination")
        if(paging!=null){
            val key=when(tab){Desk.PROGRAMS->"programs";Desk.FUND,Desk.HOUSING->"services";Desk.STATS->"rows";else->"assignments"}
            val n=data.getJSONArray(key).length()
            check(paging.optInt("page")==page && paging.opt("hasPrevious")== (page>1))
            check(paging.opt("hasNext") is Boolean && n<=50 && (!paging.optBoolean("hasNext")||n==50))
        } else if(tab in providerPages)throw JoblyFailure(503)
    }
    if(tab==Desk.PAY){
        val ledger=data.getJSONArray("history")
        check(data.field("route")==tab.route && data.getInt("page")==page && data.getBoolean("hasPrevious")==(page>1))
        check(ledger.length()<=50 && (!data.getBoolean("hasNext") || ledger.length()==50))
        check(data.rows("history").all{it.field("currency")=="XAF" && it.getDouble("amount")>=0})
        data.put("pagination",JSONObject().put("page",page).put("hasPrevious",page>1).put("hasNext",data.getBoolean("hasNext")))
    }
    if(tab==Desk.OFFERS){
        val inbox=try{call(Desk.INBOX.api)}catch(e:JoblyFailure){if(e.status==401)throw e else null}
        val paging=inbox?.optJSONObject("pagination")
        if(inbox!=null && inbox.optJSONArray("applications")!=null && !inbox.optBoolean("hasNext") &&
            paging?.optBoolean("hasNext")!=true && paging?.optBoolean("hasPrevious")!=true && (paging?.optInt("page",1)?:1)==1){
            val all=inbox.rows("applications")
            if(all.all{it.field("recruiterJobId").isNotBlank()} && (paging?.optInt("total",all.size)?:all.size)==all.size){
                val groups=all.groupBy{it.field("recruiterJobId")}
                for(job in data.rows("jobs"))if(job.field("id").isNotBlank()){
                    val received=groups[job.field("id")].orEmpty()
                    job.put("received",received.size)
                    if(received.all{it.has("viewedAt")})job.put("openedCount",received.count{it.field("viewedAt").isNotBlank()})
                }
            }
        }
    }
    if(tab==Desk.SPACES){
        val counts=data.rows("workspaces").groupingBy{if(it.optBoolean("enabled"))"ACTIVE" else "INACTIVE"}.eachCount()
        recent[tab]=System.currentTimeMillis() to counts.map{it.key+" · "+it.value}
        persistLists()
    }
    if(tab in setOf(Desk.JOBS,Desk.OFFERS,Desk.FILES,Desk.ALERTS)){
        val key=when(tab){Desk.FILES->"applications"; Desk.ALERTS->"notifications";else->"jobs"}
        val labels=data.rows(key).take(50).mapNotNull{item->
            val title=item.optJSONObject("job")?.field("title")?:item.field("title")
            if(title.isBlank())null else listOf(title.take(160),item.field("status")).filter{it.isNotBlank()}.joinToString(" · ")
        }
        recent[tab]=System.currentTimeMillis() to labels
        persistLists()
    }
    return data
}

internal fun JoblySession.validateOperation(tab:Desk,id:String){
    require(tab in Desk.allowed(role))
    localId(id)
}

internal suspend fun JoblySession.changeVisibility(visible:Boolean){
    require(role=="talent")
    val result=call(Desk.VISIBILITY.api,"POST",JSONObject().put("publicDiscoverable",visible))
    check(result.getBoolean("ok") && result.getBoolean("publicDiscoverable")==visible)
}

internal suspend fun JoblySession.changeApplication(id:String,status:String){
    require(role=="recruiter" && status in setOf("INTERVIEW","OFFER","REJECTED"))
    val result=call("/recruiter/applications/"+localId(id),"PATCH",JSONObject().put("status",status)).getJSONObject("application")
    check(result.field("id")==id && result.field("status")==status)
}

internal fun parseJobLink(input:String,base:String):Pair<String,String>{
    val url=java.net.URI(input.trim())
    val origin=java.net.URI(base)
    require(url.scheme=="https" && url.host!=null && url.host.equals(origin.host,true) && url.port==origin.port && url.rawUserInfo==null && url.rawFragment==null)
    val items=url.rawPath.split("/")
    require(items.size==3 && items[0].isEmpty() && items[1] in setOf("jobs","offre"))
    val source=when(url.rawQuery){
        "source=recruiter"->"recruiter"
        "source=discovery"->"discovery"
        else->error("Missing or invalid source")
    }
    return localId(items[2]) to source
}
