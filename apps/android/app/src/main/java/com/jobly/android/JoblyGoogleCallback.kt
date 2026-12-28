package com.jobly.android

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.SystemClock
import android.provider.Settings
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.receiveAsFlow
import org.json.JSONObject
import java.security.KeyStore
import java.security.MessageDigest
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/** Two independent AndroidKeyStore keys. No password or bearer token is written to disk.
 * Logout deletes the refresh key even if the file system cannot erase the ciphertext. */
internal object JoblyCredentials {
    const val REFRESH = "refresh"
    const val BROWSER = "pkce"
    private fun alias(purpose:String)="jobly.v12."+purpose
    private fun prefs(context:Context)=context.getSharedPreferences("jobly.v12.identity",Context.MODE_PRIVATE)
    private fun store()=KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
    private fun cipher()=Cipher.getInstance("AES/GCM/NoPadding")
    private fun aad(purpose:String)=(alias(purpose)+"|"+BuildConfig.JOBLY_BASE_URL).toByteArray()

    @Synchronized fun clear(context:Context,purpose:String) {
        val saved=prefs(context)
        if(!saved.contains(purpose)) return
        val erased=runCatching { store().deleteEntry(alias(purpose)) }.isSuccess
        check(saved.edit().remove(purpose).commit() || erased)
    }
    @Synchronized fun write(context:Context,purpose:String,data:JSONObject) {
        val key=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore").run {
            init(KeyGenParameterSpec.Builder(alias(purpose),KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setKeySize(256).setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build())
            generateKey()
        }
        val c=cipher()
        c.init(Cipher.ENCRYPT_MODE,key)
        c.updateAAD(aad(purpose))
        val bytes=data.toString().toByteArray()
        try {
            check(c.iv.size==12)
            val sealed=Base64.encodeToString(c.iv+c.doFinal(bytes),Base64.NO_WRAP)
            check(prefs(context).edit().putString(purpose,sealed).commit())
        } finally { bytes.fill(0) }
    }
    @Synchronized fun read(context:Context,purpose:String):JSONObject? {
        val encoded=prefs(context).getString(purpose,null)?:return null
        return try {
            require(encoded.length in 40..32768)
            val data=Base64.decode(encoded,Base64.NO_WRAP)
            val c=cipher()
            c.init(Cipher.DECRYPT_MODE,store().getKey(alias(purpose),null) as SecretKey,GCMParameterSpec(128,data,0,12))
            c.updateAAD(aad(purpose))
            val bytes=c.doFinal(data,12,data.size-12)
            try { JSONObject(String(bytes,Charsets.UTF_8)) } finally { bytes.fill(0) }
        } catch(_:Exception) { clear(context,purpose); null }
    }
}

/** Google sign-in never requests Gmail data. The system browser owns provider authentication. */
internal object JoblyGoogle {
    private const val CALLBACK="com.jobly.android://oauth/callback"
    private const val MAX_AGE_MS=600_000L
    private val events=Channel<Unit>(Channel.CONFLATED)
    val returns=events.receiveAsFlow()
    @Volatile var callbackReady=false
        private set
    private fun encoded(bytes:ByteArray)=Base64.encodeToString(bytes,Base64.URL_SAFE or Base64.NO_PADDING or Base64.NO_WRAP)
    fun nonce()=encoded(ByteArray(32).also{SecureRandom().nextBytes(it)})
    fun challenge(verifier:String)=encoded(MessageDigest.getInstance("SHA-256").digest(verifier.toByteArray(Charsets.US_ASCII)))
    private fun boot(context:Context)=Settings.Global.getInt(context.contentResolver,Settings.Global.BOOT_COUNT,-1)
    private fun valid(context:Context,p:JSONObject):Boolean {
        val bootId=boot(context)
        return bootId>=0 && p.optInt("boot",-1)==bootId &&
            SystemClock.elapsedRealtime()-p.getLong("start") in 0..MAX_AGE_MS
    }
    private fun Uri.exact(name:String)=getQueryParameters(name).single()
    fun checkedUrl(url:String,state:String,challenge:String):Uri {
        val u=Uri.parse(url)
        if(BuildConfig.JOBLY_PRODUCTION_ORIGIN)require(u.encodedAuthority=="mpoyaegtwtmhookdzqdy.supabase.co")
        require(u.scheme=="https" && u.encodedAuthority.orEmpty().matches(Regex("[a-z0-9-]+[.]supabase[.]co")) &&
            u.encodedPath=="/auth/v1/authorize" && u.fragment==null && u.exact("provider")=="google" &&
            u.exact("redirect_to")==CALLBACK+"?state="+state && u.exact("code_challenge")==challenge &&
            u.exact("code_challenge_method").lowercase(java.util.Locale.ROOT)=="s256")
        require(u.queryParameterNames.all{it in setOf("provider","redirect_to","code_challenge","code_challenge_method","scopes","prompt")})
        if("scopes" in u.queryParameterNames)require(u.exact("scopes").replace('+',' ').split(" ").all{it in setOf("openid","profile","email")})
        return u
    }
    @Synchronized fun prepare(context:Context,state:String,verifier:String,scope:String,remember:Boolean) {
        val bootId=boot(context)
        check(bootId>=0)
        cancel(context)
        JoblyCredentials.write(context,JoblyCredentials.BROWSER,JSONObject().put("state",state).put("verifier",verifier)
            .put("scope",scope).put("remember",remember).put("start",SystemClock.elapsedRealtime()).put("boot",bootId))
    }
    @Synchronized fun cancel(context:Context) {
        callbackReady=false
        events.tryReceive()
        JoblyCredentials.clear(context,JoblyCredentials.BROWSER)
    }
    @Synchronized fun receive(context:Context,uri:Uri):Boolean {
        if(callbackReady || uri.toString().length>4096 || uri.scheme!="com.jobly.android" ||
            uri.encodedAuthority!="oauth" || uri.encodedPath!="/callback")return false
        val p=JoblyCredentials.read(context,JoblyCredentials.BROWSER)?:return false
        if(!valid(context,p)){cancel(context);return false}
        if(!MessageDigest.isEqual(p.getString("state").toByteArray(),(uri.getQueryParameters("state").singleOrNull()?:return false).toByteArray()))return false
        val code=uri.getQueryParameters("code").singleOrNull()
        if(uri.fragment==null && uri.queryParameterNames==setOf("state","code") &&
            code!=null && code.matches(Regex("[A-Za-z0-9._~-]{16,512}"))) p.put("code",code)
        else p.put("cancelled",true)
        JoblyCredentials.write(context,JoblyCredentials.BROWSER,p)
        callbackReady=true
        events.trySend(Unit)
        return true
    }
    @Synchronized fun consume(context:Context):JSONObject {
        val p=JoblyCredentials.read(context,JoblyCredentials.BROWSER)
        cancel(context)
        if(p==null || !valid(context,p) || p.optBoolean("cancelled") || !p.has("code"))throw JoblyFailure(401)
        return p
    }
}

internal class JoblyGoogleCallback: Activity() {
    override fun onCreate(savedInstanceState:Bundle?) {
        super.onCreate(savedInstanceState)
        val uri=intent.data
        intent.data=null
        try {
            if(intent.action==Intent.ACTION_VIEW && uri!=null && runCatching{JoblyGoogle.receive(this,uri)}.getOrDefault(false)){
                startActivity(Intent(this,JoblyDeskActivity::class.java)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP))
            }
        } finally { finish() }
    }
}
