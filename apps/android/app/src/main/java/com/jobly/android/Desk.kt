package com.jobly.android

import org.json.JSONObject

internal enum class Desk(val route:String,val fr:String,val en:String,val api:String=""){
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
    PAY("/partner/payment","Paiements","Payments","/partner/commissions"),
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
            "talent" -> listOf(HOME,JOBS,MATCH,FILES,CAREER,PROFILE,BRAIN,ID,PLAN,ALERTS,SUPPORT,SECURITY)
            "recruiter" -> listOf(EMPLOYER,OFFERS,PEOPLE,INBOX,ATS,NEW,ALERTS,SUPPORT,SECURITY)
            "partner" -> listOf(PARTNER,REFERRAL,PAY,BUSINESS,ALERTS,SUPPORT,SECURITY)
            "admin" -> listOf(ADMIN,ACCOUNTS,SPACES,FINANCE,CASES)
            else -> emptyList()
        }
    }
}

internal suspend fun JoblySession.readDesk(tab:Desk,page:Int=1):JSONObject {
    require(tab in Desk.allowed(role) && page>0)
    if(tab.api.isBlank())return JSONObject()
    val data=call(tab.api+if(tab==Desk.JOBS)"?page=$page&limit=20" else "")
    if(!data.optBoolean("available",true))throw JoblyFailure(503)
    if(tab==Desk.OFFERS){
        val counts=try{call(Desk.INBOX.api).rows("applications").groupingBy{it.field("recruiterJobId")}.eachCount()}
        catch(e:JoblyFailure){if(e.status==401)throw e else null}
        for(job in data.rows("jobs"))if(counts!=null)job.put("received",counts[job.field("id")]?:0)
    }
    return data
}

internal fun JoblySession.validateOperation(tab:Desk,id:String){
    require(tab in Desk.allowed(role))
    localId(id)
}
