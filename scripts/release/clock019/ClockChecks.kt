package com.jobly.android

import java.time.Instant

private const val epoch=1800000000000L

fun main(){
    var count=0
    fun scenario(label:String,run:()->Unit){run();println("PASS "+label);count++}
    fun anchor(clock:JoblyServerTime,sent:Long=0L,received:Long=0L,date:Long=epoch)=
        clock.observe(sent,received,date,"0","private, no-store","MISS")

    for(skew in listOf(-84000L,0L,84000L)){
        scenario("absolute times, handset offset "+skew){
            var tick=100L
            val clock=JoblyServerTime{tick}
            check(anchor(clock,0,tick))
            for(duration in listOf(30000L,90000L,120000L)){
                val end=joblyDeadline(Instant.ofEpochMilli(epoch+duration).toString())
                check(clock.before(end))
                check(!clock.before(epoch-30000L))
                check(clock.remaining(end!!)==duration-1099L)
                val phone=epoch+skew
                if(skew>0 && duration==30000L)check(phone>end)
                if(skew<0)check(phone<epoch-30000L)
            }
        }
    }
    scenario("no sample and optional absence"){
        val clock=JoblyServerTime{0}
        check(!clock.before(epoch+10000L))
        check(clock.remaining(epoch)==null)
        check(clock.before(joblyDeadline("")))
        check(!clock.before(joblyDeadline("garbage")))
    }
    scenario("second precision and RTT never extend expiry"){
        val clock=JoblyServerTime{5000}
        check(anchor(clock,0,5000))
        check(clock.before(epoch+6000))
        check(!clock.before(epoch+5999))
        check(clock.bounds()!!.earliest==epoch)
    }
    scenario("suspend and late confirmation"){
        var tick=0L
        val clock=JoblyServerTime{tick}
        check(anchor(clock))
        val deadline=epoch+30000
        check(clock.before(deadline))
        tick+=120000L
        check(!clock.before(deadline) && clock.remaining(deadline)==0L)
    }
    scenario("rollback and drift of handset date"){
        var tick=0L
        val clock=JoblyServerTime{tick}
        check(anchor(clock))
        val end=epoch+90000L
        for(step in 1..180){
            tick+=1000L
            val phone=epoch+tick+(if(step<45)84000L else -84000L)-step*40
            if(step==91)check(phone<end)
            check(clock.before(end)==(tick+999L<90000L))
        }
    }
    scenario("rollback of monotonic counter invalidates sample"){
        var tick=80L
        val clock=JoblyServerTime{tick}
        check(anchor(clock,0,80))
        tick=79
        check(clock.bounds()==null && !clock.before(epoch+90000))
        tick=90000
        check(clock.bounds()==null)
    }
    scenario("cache, invalid date and latency"){
        val clock=JoblyServerTime{11000}
        for(edge in listOf("STALE","HIT","REVALIDATED"))
            check(!clock.observe(1000,1001,epoch,"0","no-store",edge))
        for(age in listOf("1","bad","-1"))check(!clock.observe(0,1,epoch,age,"no-store",null))
        for(header in listOf(null,"public","no-store-bypass"))check(!clock.observe(0,1,epoch,null,header,null))
        check(!anchor(clock,0,11000))
        check(!anchor(clock,1000,999))
        check(!anchor(clock,0,10,0L))
        check(!anchor(clock,0,10,Long.MAX_VALUE))
        check(clock.bounds()==null)
    }
    scenario("delayed response cannot reopen closed offer"){
        var tick=0L
        val clock=JoblyServerTime{tick}
        check(anchor(clock))
        tick=91000L
        check(!clock.before(epoch+90000))
        check(!anchor(clock,tick,tick,epoch))
        check(anchor(clock,tick,tick,epoch+91000L))
        check(!anchor(clock,0,0))
        check(!clock.before(epoch+90000))
    }
    scenario("fresh session has no inherited time"){
        val first=JoblyServerTime{0}
        check(anchor(first))
        val next=JoblyServerTime{0}
        check(first.before(epoch+30000) && !next.before(epoch+30000))
    }
    scenario("malformed deadline and earliest cutoff"){
        val clock=JoblyServerTime{0}
        check(anchor(clock))
        check(!clock.before(joblyDeadline("bad timestamp")))
        check(!clock.before(joblyDeadline("+999999999-12-31T23:59:59Z")))
        check(!clock.before(listOf(epoch-1L,epoch+10000L).minOrNull()))
    }
    check(count==12)
    println("PASS total="+count)
}
