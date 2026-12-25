package com.jobly.android

import java.net.URI
import java.net.URLDecoder

/** Do not launch arbitrary redirects, embedded pages or extra permissions. */
internal fun checkedGmailConsent(url:String):String {
    require(url.length in 1..8192 && url.all{it.code in 33..126})
    val consent=URI(url)
    require(consent.scheme=="https" && consent.rawAuthority=="accounts.google.com" &&
        consent.rawPath=="/o/oauth2/v2/auth" && consent.rawFragment==null)
    val fields=mutableMapOf<String,String>()
    for(entry in requireNotNull(consent.rawQuery).split('&')){
        require('=' in entry)
        val name=entry.substringBefore('=')
        val value=URLDecoder.decode(entry.substringAfter('='),"UTF-8")
        require(value.isNotBlank() && value.none{it.isISOControl()} && fields.put(name,value)==null)
    }
    require(fields.keys==setOf("client_id","response_type","redirect_uri","prompt","scope","state","access_type"))
    require(fields["response_type"]=="code" && fields["access_type"]=="offline" && fields["prompt"]=="consent")
    require(fields["redirect_uri"]==BuildConfig.JOBLY_BASE_URL+"/api/talent/gmail/callback")
    require(fields.getValue("state").matches(Regex("[A-Za-z0-9_-]{32,2048}")))
    require(fields.getValue("client_id").matches(Regex("[A-Za-z0-9_-]+[.]apps[.]googleusercontent[.]com")))
    require(fields.getValue("scope").split(" ").toSet()==setOf("openid","email","profile","https://www.googleapis.com/auth/gmail.send"))
    return consent.toASCIIString()
}

internal fun deskDateTime(timestamp:Long,english:Boolean):String =
    java.text.DateFormat.getDateTimeInstance(java.text.DateFormat.MEDIUM,java.text.DateFormat.SHORT,
        if(english) java.util.Locale.UK else java.util.Locale.FRANCE).format(java.util.Date(timestamp))
