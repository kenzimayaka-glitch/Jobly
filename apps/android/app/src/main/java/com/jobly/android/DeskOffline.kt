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
internal class DeskOffline(context:Context,owner:String,role:String, private val now:()->Long = System::currentTimeMillis){
    private val aad="jobly-offline-v1:$role:$owner".toByteArray()
    private val suffix=MessageDigest.getInstance("SHA-256").digest(aad).joinToString(""){"%02x".format(it)}
    private val alias="jobly.offline.$suffix"
    private val file=AtomicFile(File(context.noBackupFilesDir,"desk-$suffix.bin"))
    private val jobs=TextDraft("job",context,role=="recruiter")
    private val events=TextDraft("event",context,role=="talent" || role=="recruiter")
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
    private fun valid(time:Long, instant:Long) = time > 0 && time <= instant && instant-time < WINDOW_MS
    private fun prune(instant:Long = now()){
        acknowledgements.entries.removeAll{!valid(it.value,instant)}
    }
    fun pending():List<String> = synchronized(lock){prune();acknowledgements.keys.toList()}
    fun queue(id:String,add:Boolean,lists:Map<Desk,Pair<Long,List<String>>>)=synchronized(lock){
        check(!closed && Desk.ALERTS in permitted)
        require(java.util.UUID.fromString(id).toString()==id)
        prune()
        val before=acknowledgements[id]
        if(add){
            check(before!=null || acknowledgements.size<25)
            if(before==null)acknowledgements[id]=now()
        }else acknowledgements.remove(id)
        try{save(lists)}catch(e:Exception){
            if(before==null)acknowledgements.remove(id) else acknowledgements[id]=before
            throw e
        }
    }
    @Volatile private var closed=false
    fun save(values:Map<Desk,Pair<Long,List<String>>>)=synchronized(lock){
        if(closed)return@synchronized
        val instant=now()
        prune(instant)
        val body=JSONObject().put("queuedReads",JSONObject(acknowledgements))
        for((page,entry) in values){
            if(page !in permitted || !valid(entry.first,instant))continue
            val labels=entry.second.take(50).map{it.take(200)}
            body.put(page.name,JSONObject().put("time",entry.first).put("titles",JSONArray(labels)))
        }
        if(body.length()==1 && acknowledgements.isEmpty()){
            file.delete()
            return@synchronized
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
            val instant=now()
            var needsCleanup=false
            for(page in permitted){
                val entry=body.optJSONObject(page.name)?:continue
                val time=entry.getLong("time")
                if(!valid(time,instant)){needsCleanup=true;continue}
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
                prune(instant)
                if(queue.length()!=acknowledgements.size)needsCleanup=true
            }
            // Compact only after authenticated decryption and complete validation.
            // An interrupted write leaves the original atomic file for the next read.
            if(needsCleanup)try{save(result)}catch(_:java.io.IOException){}
            result
        }catch(_:Exception){acknowledgements.clear();emptyMap()}
    }
    fun loadJob():Triple<String,String,String>? = jobs.load()?.let{
        val json=JSONObject(it)
        Triple(json.getString("title"),json.getString("description"),json.getString("location"))
    }
    fun writeJob(value:Triple<String,String,String>?,operation:Long)=jobs.write(value?.let{
        JSONObject().put("title",it.first).put("description",it.second).put("location",it.third).toString()
    },operation)
    fun loadEvent():String?=events.load()
    fun writeEvent(value:String?,operation:Long)=events.write(value,operation)

    private inner class TextDraft(kind:String,context:Context,val eligible:Boolean){
        private val draftFile=AtomicFile(File(context.noBackupFilesDir,"$kind-$suffix.bin"))
        private val draftAad=aad+kind.toByteArray()
        private var draftRevision:String?=null
        private var draftLoaded=false
        private var lastOperation=0L
        fun delete(){draftFile.delete()}
        private fun readRecord():JSONObject? {
            val bytes=try{draftFile.readFully()}catch(_:java.io.FileNotFoundException){return null}
            require(bytes.size in 28..524288)
            val cipher=Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.DECRYPT_MODE,key(),GCMParameterSpec(128,bytes,0,12))
            cipher.updateAAD(draftAad)
            val raw=cipher.doFinal(bytes,12,bytes.size-12)
            return try{JSONObject(String(raw,Charsets.UTF_8))}finally{raw.fill(0)}
        }
        fun load():String? = synchronized(lock){
            check(eligible && !closed)
            val record=readRecord()
            draftRevision=record?.getString("revision")
            draftLoaded=true
            if(record==null || !record.has("text"))return@synchronized null
            if(!valid(record.getLong("time"),now())){
                draftFile.delete()
                draftRevision=null
                return@synchronized null
            }
            record.getString("text")
        }
        // Keep an encrypted revision after clearing the text so an older editor cannot resurrect it.
        fun write(value:String?,operation:Long)=synchronized(lock){
            check(eligible && !closed && draftLoaded)
            if(operation<=lastOperation)return@synchronized
            check(readRecord()?.getString("revision")==draftRevision){"Another editor changed this draft"}
            val revision=java.util.UUID.randomUUID().toString()
            val body=JSONObject().put("revision",revision).put("time",now())
            if(value!=null)body.put("text",value)
            val cipher=Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.ENCRYPT_MODE,key())
            cipher.updateAAD(draftAad)
            require(cipher.iv.size==12)
            val raw=body.toString().toByteArray()
            val encrypted=try{require(raw.size<=524260);cipher.doFinal(raw)}finally{raw.fill(0)}
            val output=draftFile.startWrite()
            try{
                output.write(cipher.iv)
                output.write(encrypted)
                draftFile.finishWrite(output)
            }catch(e:Exception){draftFile.failWrite(output);throw e}
            draftRevision=revision
            lastOperation=operation
        }
    }
    fun erase()=synchronized(lock){
        closed=true
        acknowledgements.clear()
        file.delete()
        jobs.delete()
        events.delete()
        val store=KeyStore.getInstance("AndroidKeyStore").apply{load(null)}
        if(store.containsAlias(alias))store.deleteEntry(alias)
    }
    private companion object{val lock=Any();const val WINDOW_MS=604800000L}
}
