package com.jobly.android

import androidx.test.ext.junit.runners.AndroidJUnit4
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Test
import org.junit.runner.RunWith
import java.security.MessageDigest

/** Test only. The debug trust anchor is scoped to a private HTTPS socket on this runner. */
@RunWith(AndroidJUnit4::class)
class NativeOfferWireTest {
    @Test fun fourteenScenariosThroughAndroidHttps() = runBlocking {
        check(BuildConfig.DEBUG && BuildConfig.JOBLY_BASE_URL == "https://127.0.0.1:18777")
        val fixture = JoblyApi.request("/qa/context", "GET", null, "")
        val token = fixture.getString("token")
        val recruit = fixture.getString("recruit")
        val third = fixture.getString("stranger")
        val owner = fixture.getString("owner")
        val job = fixture.getString("offer")
        val scenarios = mutableSetOf<String>()
        fun pass(name: String) { check(scenarios.add(name)); println("PASS "+name) }
        suspend fun change(state: String) {
            check(JoblyApi.request("/qa/change","POST",JSONObject().put("state",state),token).getBoolean("ok"))
        }
        suspend fun list(bearer: String = recruit) =
            JoblyApi.request("/recruiter/jobs","GET",null,bearer).rows("jobs")
        suspend fun views() = list().single { it.getString("id") == job }.getInt("views")
        suspend fun inbox(bearer: String = recruit, mark: Int = 0) =
            JoblyApi.request("/recruiter/applications?markViewed="+mark,"GET",null,bearer).rows("applications")
        suspend fun action(data: JSONObject, expected: String, user: String = token): JSONObject {
            val answer = JoblyApi.request("/jobs/"+job,"POST",data,user)
            check(answer.getString("state") == expected) { "Expected "+expected }
            return answer
        }
        suspend fun denied(status: Int, call: suspend () -> Unit) {
            try { call(); error("Unexpected approval") }
            catch (e: JoblyFailure) { check(e.status == status) { "HTTP "+e.status+" instead of "+status } }
        }
        fun request(type: String) = JSONObject().put("owner",owner).put("source","recruiter").put("action",type)
        check(views()==0)
        change("noMetrics")
        check(list().single().isNull("views"))
        change("metrics")
        pass("VUE05")
        val first = action(request("prepare"),"READY")
        fun render() = request("render").put("revision",first.getString("revision")).put("rendered",true)
        fun submit() = request("apply").put("revision",first.getString("revision"))
            .put("version",first.getString("version")).put("consent",true)
        action(render().put("rendered",false),"STALE")
        action(submit().put("consent",false),"STALE")
        check(views()==0 && inbox().isEmpty())
        pass("VUE02")
        action(render(),"RECORDED")
        check(views()==1)
        pass("VUE01")
        List(2) { async { action(render(),"RECORDED") } }.awaitAll()
        check(views()==1)
        pass("VUE03")
        check(list(third).isEmpty())
        denied(403) { action(render().put("owner",fixture.getString("recruiter")),"FORBIDDEN",recruit) }
        denied(401) { action(render(),"SESSION",third) }
        check(views()==1)
        pass("VUE04")
        change("close")
        action(submit(),"CLOSED")
        change("open")
        action(submit().put("revision","changed"),"STALE")
        pass("APPLY03")
        denied(403) { action(submit().put("owner",fixture.getString("other")),"FORBIDDEN",third) }
        action(submit().put("version","replaced"),"STALE")
        denied(401) { action(submit(),"SESSION","expired") }
        pass("APPLY04")
        change("extra")
        action(submit(),"CLASSIC")
        change("open")
        change("noCv")
        action(submit(),"CV_REQUIRED")
        change("restoreCv")
        pass("APPLY05")
        for(channel in listOf("GMAIL","EXTERNAL","WHATSAPP")) {
            change(channel)
            action(submit(),"CLASSIC")
        }
        change("open")
        check(inbox().isEmpty())
        pass("APPLY06")
        val answer = action(submit(),"RECEIVED")
        val reference = answer.getString("reference")
        check(reference.isNotBlank() && answer.getString("submittedAt").isNotBlank())
        check(action(request("prepare"),"RECEIVED").getString("reference")==reference)
        val row = inbox().single()
        check(row.getString("id")==reference && row.getBoolean("directCvAvailable") && row.isNull("viewedAt"))
        pass("APPLY01")
        val retries = List(2) { async { action(submit(),"RECEIVED") } }.awaitAll()
        check(retries.all { it.getString("reference")==reference } && inbox().size==1)
        pass("APPLY02")
        change("noCv")
        check(action(request("prepare"),"RECEIVED").getString("reference")==reference)
        val bytes = JoblyApi.recruiterPdf(job,reference,fixture.getString("recruiter"),recruit)
        val digest = MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02x".format(it.toInt() and 255) }
        bytes.fill(0)
        check(digest==fixture.getString("sha"))
        denied(403) { JoblyApi.recruiterPdf(job,reference,fixture.getString("other"),third) }
        pass("APPLY07")
        check(inbox(third).isEmpty() && inbox().single().getString("status")=="SUBMITTED")
        pass("APPLY08")
        val opened = inbox(mark=1).single()
        check(!opened.isNull("viewedAt") && opened.getString("status")=="ACKNOWLEDGED")
        check(views()==1)
        pass("VUE06")
        check(scenarios.size==14)
    }
}
