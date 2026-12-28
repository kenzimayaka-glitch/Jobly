# Opinion-free reproduction from the production source. Replace only the clock inputs.
import pathlib
def src(name): return pathlib.Path("apps/android/app/src/main/java/com/jobly/android/"+name+".kt").read_text()
desk=src("JoblyDeskActivity")
bridge=src("MainActivity")
event=src("DeskCareerEvent")
def extract(source, expression):
    assert expression in source, "guard changed: "+expression
    return expression.replace("java.time.Instant.now()", "Instant.ofEpochMilli(wall)").replace("Instant.now()", "Instant.ofEpochMilli(wall)").replace("System.currentTimeMillis()", "wall")
assert 'android:name=".MainActivity" tools:node="remove"' in pathlib.Path("apps/android/app/src/publicRc/AndroidManifest.xml").read_text()
assert "expiresAt:started+120000" in pathlib.Path("components/NativeB6CatalogPreview.tsx").read_text()
assert 'reply.optInt("expiresIn") in 1..60' in src("JoblySession")
assert 'now-started in 0L..TTL' in src("DeskGmailConsent")
print("""import java.time.Instant
fun main(){
    val server=1800000000000L
    val decision=Instant.ofEpochMilli(server+30000)
    val ended=Instant.ofEpochMilli(server-30000)
    for(skew in listOf(-84000L,84000L)){
        val wall=server+skew
        val deadline=if(skew>0) decision else ended
        val due=deadline
        val cutoff=deadline
        val deal=DEAL
        val offer=OFFER
        val registration=EVENT
        check(deal==offer && offer==registration && deal!=(deadline.toEpochMilli()>server))
        println("CODE9 skew=$skew deal=$deal offer=$offer event=$registration expected=${deadline.toEpochMilli()>server}")
        for(ttl in listOf(30000L,90000L,120000L)){
            val expires=wall+ttl
            check(!(BRIDGE))
        }
    }
    val wall=server-84000L
    val expires=server+90000L
    check(BRIDGE)
    println("BRIDGE device-issued stable for constant offset. Server-issued 90s with -84s gives rejected 174s")
    val deadline=decision
    check(DEAL)
    check(server+31000>=deadline.toEpochMilli())
    println("ROLLBACK 31s elapsed, device behind, old deal click still accepted")
    val started=1000L
    val now=started+600001
    val TTL=600000L
    check(!(GMAIL))
    check(!(EXPIRES))
    println("ELAPSED Gmail rejects after sleep. 61s original CV URL rejected. No device or API used.")
}""".replace("DEAL",extract(desk,"java.time.Instant.now().isBefore(deadline)"))
   .replace("OFFER",extract(desk,"java.time.Instant.now().isBefore(due)"))
   .replace("EVENT",extract(event,"Instant.now().isBefore(cutoff)"))
   .replace("(BRIDGE)", "("+extract(bridge,"expires-System.currentTimeMillis() !in 1L..120000L")+")")
   .replace("check(BRIDGE)", "check("+extract(bridge,"expires-System.currentTimeMillis() !in 1L..120000L")+")")
   .replace("GMAIL",extract(src("DeskGmailConsent"),"now-started in 0L..TTL"))
   .replace("EXPIRES",extract(src("JoblySession"),'reply.optInt("expiresIn") in 1..60').replace('reply.optInt("expiresIn")','61')))
