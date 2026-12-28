package com.jobly.android

import java.net.URI
import org.json.JSONObject

// Only retain the validated fields in memory. No remote call or submission on receipt.
internal class NativeEntry(
    val page:String="", val share:String="", val referral:String="",
    val offer:Pair<String,String>?=null, val jobs:Boolean=false,val alerts:Boolean=false, val posting:String="",
    val gmailStatus:Boolean=false,val scope:String=""
){
    fun applyTo(session:JoblySession){
        if(!jobs || session.role!="talent" || session.institutionOnly)return
        session.pendingOffer=offer?.let{JSONObject().put("id",it.first).put("source",it.second)}
    }
}

// Never fetch shared URLs, follow redirects or re-use Android URI grants.
internal fun checkedPosting(raw:String?):String? = runCatching {
    require(!raw.isNullOrBlank() && raw.length<=6000)
    val text=raw.trim()
    require(text.none{it.isISOControl() && it !in "\n\r\t"})
    val links=Regex("""(?i)\b[a-z][a-z0-9+.-]*://[^\s]+""").findAll(text)
    for(link in links){
        val url=URI(link.value)
        require(url.scheme.equals("https",true) && !url.host.isNullOrBlank() && url.rawUserInfo==null)
        require(url.rawQuery==null && url.rawFragment==null)
    }
    require(!Regex("""(?i)\b(?:data|file|content|javascript|intent):""").containsMatchIn(text))
    text
}.getOrNull()

internal fun nativeEntry(raw:String?,base:String=BuildConfig.JOBLY_BASE_URL):NativeEntry?=runCatching{
    require(!raw.isNullOrEmpty() && raw.length<=512 && raw==raw.trim())
    val url=URI(raw)
    val origin=URI(base)
    require(url.scheme=="https" && url.rawAuthority==origin.rawAuthority && url.rawUserInfo==null && url.rawFragment==null)
    val path=url.rawPath
    when {
        path=="/jobs" && url.rawQuery==null -> NativeEntry(jobs=true)
        // A callback can only request a status check. The client never imports
        // a token or treats a query parameter as proof of consent.
        path=="/jobs" && url.rawQuery in setOf(
            "gmail=connected", "gmail=error&reason=access_denied",
            "gmail=error&reason=oauth_failed", "gmail=error&reason=send_permission_required"
        ) -> NativeEntry(gmailStatus=true)
        path.startsWith("/jobs/") || path.startsWith("/offre/") -> NativeEntry(offer=parseJobLink(raw,base),jobs=true)
        url.rawQuery==null && path in setOf("/partner/login","/institution/login")->NativeEntry(scope=path.split('/')[1])
        url.rawQuery==null && path in setOf("/auth/activation","/auth/recovery","/pass","/download","/decouvrir-jobly")->NativeEntry(page=path)
        path=="/join" -> NativeEntry(page=path,referral=if(url.rawQuery==null)"" else referralFrom(raw,base))
        url.rawQuery==null && NativePublicPassContract.code(path)!=null -> NativeEntry(page=path)
        else -> {shareApi(raw,base);NativeEntry(share=raw)}
    }
}.getOrNull()
