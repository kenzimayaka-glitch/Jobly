package com.jobly.android

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.util.Base64
import java.nio.ByteBuffer
import java.nio.ByteOrder
import org.json.JSONObject
import kotlin.math.abs
import kotlinx.coroutines.delay
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.currentCoroutineContext

/** The existing Jobly timed voice contract. Never infer lips from the letters of a reply. */
internal class JiaAudio(private val pcm:ByteArray,private val rate:Int,
                        private val events:List<Pair<Float,FloatArray>>) {
    var completed=false;private set
    @Volatile private var track:AudioTrack?=null
    val clockMs:Float get()=(track?.playbackHeadPosition?:0)*1000f/rate
    val durationMs=500f*pcm.size/rate
    fun sample(ms:Float,out:FloatArray) {
        out.fill(0f)
        if(ms<0 || ms>=durationMs || !ms.isFinite())return
        val i=events.binarySearchBy(ms){it.first}.let{if(it>=0)it else -it-2}
        if(i<0 || i>=events.lastIndex)return
        val a=events[i];val b=events[i+1]
        // Do not start moving in the middle of a silent interval. Preserve the
        // provider's exact target at each cue. Bound coarticulation to 45 ms.
        val blend=minOf(45f,b.first-a.first)
        val silence=a.second.all{it==0f}
        val progress=if(silence)0f else ((ms-(b.first-blend))/blend).coerceIn(0f,1f)
        val blendWeight=progress*progress*(3f-2f*progress)
        for(k in 0..3)out[k]=a.second[k]+blendWeight*(b.second[k]-a.second[k])
        out[3]=minOf(out[0],out[3])
    }
    // Backward-looking envelope of the played voice, never microphone input.
    // Head and shoulders only. Timed phonemes alone drive the lips.
    fun emphasis(ms:Float):Float{
        if(ms<=0f || !ms.isFinite() || ms>=durationMs)return 0f
        val end=(ms*rate/1000f).toInt().coerceAtMost(pcm.size/2)
        val begin=maxOf(0,end-rate/5)
        var level=0f
        var count=0
        for(i in begin until end step 12){
            val sample=(pcm[i*2].toInt() and 255) or (pcm[i*2+1].toInt() shl 8)
            val v=sample/32768f
            level+=v*v
            count++
        }
        return (kotlin.math.sqrt(level/maxOf(1,count))*7f).coerceIn(0f,1f)
    }
    /** Difference between the cue used for the pose and AudioTrack's monotonic
     * presentation estimate. Never infer a speaker or screen latency from it. */
    private val stamp=android.media.AudioTimestamp()
    fun presentationDelta(cursor:Float):Int?{
        if(!BuildConfig.DEBUG || cursor<=0f)return null
        val p=track?:return null
        if(!runCatching{p.getTimestamp(stamp)}.getOrDefault(false))return null
        val age=System.nanoTime()-stamp.nanoTime
        if(age !in 0L..250000000L || stamp.framePosition<=0L)return null
        return abs(cursor-(stamp.framePosition*1000.0/rate+age/1000000.0)).toInt()
    }
    suspend fun play(stillAuthorized:()->Boolean={true}){
        val player=AudioTrack.Builder().setAudioAttributes(AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
            .setAudioFormat(AudioFormat.Builder().setSampleRate(rate).setEncoding(AudioFormat.ENCODING_PCM_16BIT)
            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
            .setTransferMode(AudioTrack.MODE_STATIC).setBufferSizeInBytes(pcm.size).build()
        try{
            check(player.write(pcm,0,pcm.size)==pcm.size)
            currentCoroutineContext().ensureActive()
            check(stillAuthorized())
            player.play()
            track=player
            val deadline=android.os.SystemClock.elapsedRealtime()+durationMs.toLong()+3000
            while(player.playbackHeadPosition<pcm.size/2){
                check(stillAuthorized())
                check(android.os.SystemClock.elapsedRealtime()<deadline)
                delay(16)
            }
            completed=true
        }finally{
            track=null
            runCatching{player.stop()}
            player.release()
            pcm.fill(0)
        }
    }
    companion object {
        fun decode(payload:JSONObject,lang:String):JiaAudio{
            require(lang in listOf("fr","en","ar") && payload.getString("profileId")=="jia-$lang-female-v1")
            val encoded=payload.getString("audioBase64")
            require(encoded.length<=4000000)
            val w=Base64.decode(encoded,Base64.DEFAULT)
            val b=ByteBuffer.wrap(w).order(ByteOrder.LITTLE_ENDIAN)
            require(w.size in 46..3000000 && w.size%2==0 && String(w,0,4,Charsets.US_ASCII)=="RIFF" &&
                String(w,8,8,Charsets.US_ASCII)=="WAVEfmt " && String(w,36,4,Charsets.US_ASCII)=="data" &&
                b.getInt(4)==w.size-8 && b.getInt(16)==16 && b.getInt(40)==w.size-44 &&
                b.getShort(20).toInt()==1 && b.getShort(22).toInt()==1 && b.getShort(34).toInt()==16 &&
                b.getShort(32).toInt()==2)
            val rate=b.getInt(24)
            require(rate in 8000..48000 && b.getInt(28)==rate*2)
            val duration=(w.size-44)*500f/rate
            require(duration<=30000 && abs(payload.getDouble("durationMs")-duration)<1)
            val list=payload.getJSONArray("events")
            require(list.length() in 2..9000)
            val cues=linkedMapOf(0f to FloatArray(4))
            var last=0f
            for(i in 0 until list.length()){
                val e=list.getJSONObject(i)
                val t=e.getDouble("atMs").toFloat()
                require(t in last..(duration+20))
                last=t
                if(t<duration)cues[t]=when(e.getString("phoneme")){
                    "m","p","b"->floatArrayOf(1f,0f,0f,1f)
                    "u","w","o"->floatArrayOf(.35f,.3f,.65f,0f)
                    "a","A","E"->floatArrayOf(.8f,0f,0f,0f)
                    else->FloatArray(4)
                }
            }
            cues[duration]=FloatArray(4)
            require(cues.size>=3)
            return JiaAudio(w.copyOfRange(44,w.size),rate,cues.toList())
        }
    }
}
