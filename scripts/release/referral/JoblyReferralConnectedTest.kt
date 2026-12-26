package com.jobly.android

import android.os.Bundle
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withContext
import org.json.JSONObject
import org.junit.Test
import java.net.HttpURLConnection
import java.net.Proxy
import java.net.URL
import java.util.UUID

class JoblyReferralConnectedTest {
    private fun mark(name: String) {
        InstrumentationRegistry.getInstrumentation().sendStatus(2, Bundle().apply { putString("jobly_check", name) })
    }

    private class Loopback : JoblyTransport {
        override suspend fun request(path: String, method: String, body: JSONObject?, bearer: String): JSONObject =
            withContext(Dispatchers.IO) {
                check(path in setOf("/fixture", "/otp", "/me", "/auth/android-signup", "/auth/complete-signup",
                    "/auth/username/check?username=JB-LINK", "/auth/username/check?username=JB-CODE",
                    "/auth/identity-status", "/auth/username/login", "/partner/native-referral", "/partner/commissions",
                    "/partner/native-referral?view=/partner/payment&page=1"))
                val c=URL("http://127.0.0.1:18776"+path).openConnection(Proxy.NO_PROXY) as HttpURLConnection
                try {
                    c.instanceFollowRedirects=false
                    c.connectTimeout=5000
                    c.readTimeout=30000
                    c.useCaches=false
                    c.requestMethod=method
                    if (bearer.isNotBlank()) c.setRequestProperty("Authorization","Bearer "+bearer)
                    if (body!=null) {
                        c.doOutput=true
                        c.setRequestProperty("Content-Type","application/json")
                        c.outputStream.use { it.write(body.toString().toByteArray()) }
                    }
                    val status=c.responseCode
                    if (status!=200) throw JoblyFailure(status)
                    JSONObject(c.inputStream.bufferedReader().use { it.readText() })
                } finally { c.disconnect() }
            }
    }

    private suspend fun signUp(api: Loopback, label: String, password: String, reference: String, expected: Int) {
        val flow=Enrolment(api)
        try {
            flow.start(label+"@example.com")
            val proof=api.request("/otp","GET",null,"").getString("code")
            if (expected!=200) {
                val failure=runCatching { flow.confirm(proof,password,reference,true) }.exceptionOrNull()
                check(failure is JoblyFailure && failure.status==expected)
                check(!flow.awaitingReadback)
                return
            }
            flow.confirm(proof,password,reference,true)
            val name="JB-"+label.uppercase(java.util.Locale.ROOT)
            val fields=mapOf("firstName" to "Jobly","lastName" to "Test","phone" to "000000000",
                "country" to "cm","username" to name)
            check(flow.submitProfile(fields)==name && !flow.awaitingReadback)
        } finally { flow.clear() }
    }

    private suspend fun signIn(api: Loopback, name: String, password: String): String {
        val session=JoblySession(api)
        try {
            session.login(name,password,"talent")
            val status=session.call("/auth/identity-status")
            check(status.getBoolean("hasUsername") && !status.getBoolean("needsSetup"))
            val denied=runCatching { session.call(Desk.REFERRAL.api) }.exceptionOrNull()
            check(denied is JoblyFailure && denied.status==403)
            return status.getString("userId").also { check(it.isNotBlank()) }
        } finally { session.close() }
    }

    @Test fun officialLinkAndCodeSurviveNewSessions()=runBlocking {
        fun password()=UUID.randomUUID().toString()+"-Jobly9!"
        val api=Loopback()
        val actors=api.request("/fixture","GET",null,"")
        val one=actors.getString("one")
        val two=actors.getString("two")
        val a=api.request(Desk.REFERRAL.api,"GET",null,one)
        val b=api.request(Desk.REFERRAL.api,"GET",null,two)
        check(a.field("route")==Desk.REFERRAL.route && b.field("route")==Desk.REFERRAL.route)
        val url=a.getString("link")
        val entry=checkNotNull(nativeEntry(url))
        val code=b.getString("code")
        check(entry.page=="/join" && entry.referral==a.getString("code") && entry.referral!=code)
        check(nativeEntry(b.getString("link"))?.referral==code)
        check(nativeEntry(url+"&ref="+code)==null)
        check(nativeEntry(url.replace(BuildConfig.JOBLY_BASE_URL,"https://other.invalid"))==null)
        mark("OFFICIAL_LINK_AND_CODE")

        val first=password()
        val second=password()
        signUp(api,"link",first,entry.referral,200)
        mark("LINK_CONFIRMED")
        signUp(api,"code",second,code,200)
        mark("CODE_CONFIRMED")
        // An independent fresh OTP proves that this rejection is not stale-token replay.
        delay(1500)
        signUp(api,"link",password(),b.getString("link"),409)
        mark("SUBSTITUTION_REFUSED")
        signUp(api,"unknown",password(),"NO_SUCH_CODE",422)
        mark("UNKNOWN_CODE_REFUSED")
        val firstId=signIn(api,"JB-LINK",first)
        val secondId=signIn(api,"JB-CODE",second)
        check(firstId!=secondId)
        mark("DISTINCT_TALENT_SESSIONS")
        for (actor in listOf(one,two)) {
            val current=api.request(Desk.PAY.api+"&page=1","GET",null,actor)
            check(current.getString("route")==Desk.PAY.route && current.getInt("page")==1)
            check(current.getJSONArray("history").length()==0 && !current.getBoolean("hasNext") && !current.getBoolean("hasPrevious"))
            for (key in listOf("payable","pending","paid")) check(current.getJSONObject("totals").getInt(key)==0)
            val ledger=api.request("/partner/commissions","GET",null,actor)
            check(ledger.getJSONArray("commissions").length()==0)
            for (key in listOf("payable","pending","paid")) check(ledger.getJSONObject("totals").getInt(key)==0)
        }
        mark("NO_COMMISSION")
    }
}
