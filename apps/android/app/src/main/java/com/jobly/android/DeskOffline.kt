package com.jobly.android

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.AtomicFile
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.security.KeyStore
import java.security.MessageDigest
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/** Read after fresh authentication only. No token, profile, link or PDF is cached. */
internal class DeskOffline(context:Context,owner:String,role:String){
    private val aad="jobly-offline-v1:$role:$owner".toByteArray()
    private val suffix=MessageDigest.getInstance("SHA-256").digest(aad).joinToString(""){"%02x".format(it)}
    private val alias="jobly.offline.$suffix"
    private val file=AtomicFile(File(context.noBackupFilesDir,"desk-$suffix.bin"))
    private val permitted=Desk.allowed(role).intersect(setOf(Desk.JOBS,Desk.OFFERS,Desk.FILES,Desk.ALERTS,Desk.SPACES))
    init { require(owner.isNotBlank() && role.isNotBlank()) }

    private fun key():SecretKey{
        val store=KeyStore.getInstance("AndroidKeyStore").apply{load(null)}
        (store.getKey(alias,null) as? SecretKey)?.let{return it}
        val generator=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore")
        generator.init(KeyGenParameterSpec.Builder(alias,KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256).build())
        return generator.generateKey()
    }
    // Queue only acknowledgements. Never replay an application, a message or a payment.
    private val acknowledgements=linkedMapOf<String,Long>()
    private fun prune(){
        acknowledgements.entries.removeAll{System.currentTimeMillis()-it.value !in 0L..604800000L}
    }
    fun pending():List<String> = synchronized(lock){prune();acknowledgements.keys.toList()}
    fun queue(id:String,add:Boolean,lists:Map<Desk,Pair<Long,List<String>>>)=synchronized(lock){
        check(!closed && Desk.ALERTS in permitted)
        require(java.util.UUID.fromString(id).toString()==id)
        prune()
        val before=acknowledgements[id]
        if(add){
            check(before!=null || acknowledgements.size<25)
            if(before==null)acknowledgements[id]=System.currentTimeMillis()
        }else acknowledgements.remove(id)
        try{save(lists)}catch(e:Exception){
            if(before==null)acknowledgements.remove(id) else acknowledgements[id]=before
            throw e
        }
    }
    @Volatile private var closed=false
    fun save(values:Map<Desk,Pair<Long,List<String>>>)=synchronized(lock){
        if(closed)return@synchronized
        prune()
        val body=JSONObject().put("queuedReads",JSONObject(acknowledgements))
        for((page,entry) in values){
            if(page !in permitted)continue
            val labels=entry.second.take(50).map{it.take(200)}
            body.put(page.name,JSONObject().put("time",entry.first).put("titles",JSONArray(labels)))
        }
        val cipher=Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE,key())
        cipher.updateAAD(aad)
        require(cipher.iv.size==12)
        val raw=body.toString().toByteArray()
        val encrypted=try{cipher.doFinal(raw)}finally{raw.fill(0)}
        val out=file.startWrite()
        try{
            out.write(cipher.iv)
            out.write(encrypted)
            file.finishWrite(out)
        }catch(e:Exception){file.failWrite(out);throw e}
    }
    fun load():Map<Desk,Pair<Long,List<String>>> = synchronized(lock){
        acknowledgements.clear()
        if(closed)return@synchronized emptyMap()
        try{
            if(file.baseFile.length() !in 28L..262144L)return@synchronized emptyMap()
            val input=file.readFully()
            val cipher=Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.DECRYPT_MODE,key(),GCMParameterSpec(128,input,0,12))
            cipher.updateAAD(aad)
            val raw=cipher.doFinal(input,12,input.size-12)
            val body=try{JSONObject(String(raw,Charsets.UTF_8))}finally{raw.fill(0)}
            val result=mutableMapOf<Desk,Pair<Long,List<String>>>()
            for(page in permitted){
                val entry=body.optJSONObject(page.name)?:continue
                val time=entry.getLong("time")
                if(System.currentTimeMillis()-time !in 0L..604800000L)continue
                val array=entry.getJSONArray("titles")
                require(array.length()<=50)
                result[page]=time to List(array.length()){array.getString(it).take(200)}
            }
            if(Desk.ALERTS in permitted)body.optJSONObject("queuedReads")?.let{queue->
                require(queue.length()<=25)
                for(id in queue.keys()){
                    require(java.util.UUID.fromString(id).toString()==id)
                    acknowledgements[id]=queue.getLong(id)
                }
                prune()
            }
            result
        }catch(_:Exception){acknowledgements.clear();emptyMap()}
    }
    fun erase()=synchronized(lock){
        closed=true
        acknowledgements.clear()
        file.delete()
        val store=KeyStore.getInstance("AndroidKeyStore").apply{load(null)}
        if(store.containsAlias(alias))store.deleteEntry(alias)
    }
    private companion object{val lock=Any()}
}
