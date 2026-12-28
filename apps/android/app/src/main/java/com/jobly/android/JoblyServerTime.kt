package com.jobly.android

/**
 * Per-session interval for UTC. HTTP Date is second precision. Receipt can lag
 * issuance by at most the measured round trip, including suspend. An expiry
 * must be strictly later than the upper bound, never just the midpoint.
 * No wall-clock fallback, persistence, bearer or account data here.
 */
internal class JoblyServerTime(private val elapsed:()->Long) {
    internal data class Bounds(val earliest:Long,val latest:Long)
    private data class Sample(val tick:Long,val bounds:Bounds)
    private var sample:Sample?=null
    private var lastTick=-1L

    @Synchronized fun tick():Long {
        val now=elapsed()
        if(now<lastTick || now<0)sample=null
        lastTick=now
        return now
    }

    @Synchronized fun observe(sent:Long,received:Long,date:Long,age:String?,
                              cache:String?,edge:String?):Boolean {
        if(sent<0 || received<sent || received-sent>10_000L ||
            date !in 1577836800000L..4102444800000L || date%1000L!=0L ||
            (age!=null && age.trim()!="0") ||
            cache.orEmpty().split(',').none{it.trim().equals("no-store",true)} ||
            edge?.trim()?.uppercase() in setOf("HIT","STALE","REVALIDATED"))return false
        val now=tick()
        if(received>now)return false
        val previous=sample
        if(previous!=null && received<previous.tick)return false
        val prior=previous?.let{project(it,received)}
        val upper=date+999L+(received-sent)
        if(prior!=null && upper<prior.earliest)return false
        // Never reopen a previously closed action on a later sample.
        val bounds=Bounds(maxOf(date,prior?.earliest?:date),maxOf(upper,prior?.latest?:upper))
        sample=Sample(received,bounds)
        return true
    }

    private fun project(s:Sample,now:Long):Bounds {
        val delta=now-s.tick
        return Bounds(s.bounds.earliest+delta,s.bounds.latest+delta)
    }
    @Synchronized fun bounds():Bounds? {
        val now=tick()
        val s=sample?:return null
        if(now<s.tick || now>Long.MAX_VALUE-4102444900000L)return null
        return project(s,now)
    }
    fun before(limit:Long?):Boolean=limit==null || (bounds()?.latest?.let{it<limit}==true)
    fun remaining(limit:Long):Long?=bounds()?.let{if(limit<=it.latest)0L else limit-it.latest}
}

// Missing is optional. Malformed or overflowing values must not remove a guard.
internal fun joblyDeadline(value:String):Long? =
    if(value.isBlank())null else runCatching{java.time.Instant.parse(value).toEpochMilli()}.getOrDefault(0L)
