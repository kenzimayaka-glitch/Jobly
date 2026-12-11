package com.jobly.android
import android.net.Uri
internal object NativeB6DeviceInputs {
    private val ba=setOf("/partner/onboarding","/partner/kyc")
    private val baMime=setOf("image/jpeg","image/png","application/pdf")
    private val eventMime=baMime+setOf("image/webp","image/gif")
    private fun exact(url:String,origin:String):Uri?=runCatching{val u=Uri.parse(url);val o=Uri.parse(origin);u.takeIf{it.scheme=="https"&&o.scheme=="https"&&it.encodedAuthority==o.encodedAuthority&&it.userInfo==null&&it.encodedQuery==null&&it.encodedFragment==null}}.getOrNull()
    fun gps(url:String,requestOrigin:String,origin:String)=exact(url,origin)?.encodedPath in ba&&requestOrigin.trimEnd('/')==origin
    fun documents(url:String,origin:String):Set<String>?{
        val path=exact(url,origin)?.encodedPath?:return null
        return if(path in ba)baMime else if(Regex("^/events/payment/[A-Za-z0-9_-]{1,140}$").matches(path))eventMime else null
    }
    fun mimeTypes(raw:Array<String>?):List<String> = (raw?.toList()?:emptyList()).flatMap{it.split(",",";")}.map{it.trim().lowercase()}.filter{it.matches(Regex("^[a-z0-9.+*-]+/[a-z0-9.+*-]+$"))&&it.length<=80}.distinct().take(20)
}
