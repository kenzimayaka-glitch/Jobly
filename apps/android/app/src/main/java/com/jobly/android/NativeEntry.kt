package com.jobly.android

import java.net.URI
import org.json.JSONObject

// Only retain the validated fields in memory. No remote call or submission on receipt.
internal class NativeEntry(
    val page:String="", val share:String="", val referral:String="",
    val offer:Pair<String,String>?=null, val jobs:Boolean=false,val alerts:Boolean=false
){
    fun applyTo(session:JoblySession){
        if(!jobs || session.role!="talent" || session.institutionOnly)return
        session.pendingOffer=offer?.let{JSONObject().put("id",it.first).put("source",it.second)}
    }
}

internal fun nativeEntry(raw:String?,base:String=BuildConfig.JOBLY_BASE_URL):NativeEntry?=runCatching{
    require(!raw.isNullOrEmpty() && raw.length<=512 && raw==raw.trim())
    val url=URI(raw)
    val origin=URI(base)
    require(url.scheme=="https" && url.rawAuthority==origin.rawAuthority && url.rawUserInfo==null && url.rawFragment==null)
    val path=url.rawPath
    when {
        path=="/jobs" && url.rawQuery==null -> NativeEntry(jobs=true)
        path.startsWith("/jobs/") || path.startsWith("/offre/") -> NativeEntry(offer=parseJobLink(raw,base),jobs=true)
        path=="/join" -> NativeEntry(page=path,referral=if(url.rawQuery==null)"" else referralFrom(raw,base))
        url.rawQuery==null && NativePublicPassContract.code(path)!=null -> NativeEntry(page=path)
        else -> {shareApi(raw,base);NativeEntry(share=raw)}
    }
}.getOrNull()
