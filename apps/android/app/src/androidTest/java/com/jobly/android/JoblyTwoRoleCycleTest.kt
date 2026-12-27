package com.jobly.android

import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test

/** Two production sessions, one in-memory transport. No HTTP, PDF, email or push. */
class JoblyTwoRoleCycleTest {
    private class Shared : JoblyTransport {
        private var job = JSONObject()
        private var dossier: JSONObject? = null
        var requests = 0
        var submissions = 0
        var rendered = false
        private fun copy(value: JSONObject) = JSONObject(value.toString())
        private fun receipt() = JSONObject().put("state", "RECEIVED").put("reference", "R001")
            .put("submittedAt", "2026-12-26T09:00:00Z")

        override suspend fun request(path: String, method: String, body: JSONObject?, bearer: String): JSONObject {
            requests++
            if (path == "/auth/username/login") {
                check(method == "POST")
                val handle = requireNotNull(body).getString("username")
                require(handle in setOf("employer", "applicant"))
                return JSONObject().put("access_token", handle)
            }
            check(bearer in setOf("employer", "applicant"))
            val recruiter = bearer == "employer"
            val result = JSONObject()
            return when (path) {
                "/me" -> result.put("user", JSONObject().put("authUserId", bearer)
                    .put("role", if (recruiter) "recruiter" else "talent"))
                "/recruiter/jobs" -> {
                    check(recruiter)
                    if (method == "GET") return result.put("jobs", JSONArray().put(copy(job)))
                    check(method == "POST" && requireNotNull(body).getBoolean("joblyCvOnly"))
                    job = copy(requireNotNull(body)).put("id", "job1").put("applicationReady", true)
                        .put("applicationProfile", JSONObject().put("channel", "JOBLY").put("adapterKey", "JOBLY_ATS_CV_ONLY"))
                    result.put("job", copy(job))
                }
                "/recruiter/jobs/job1" -> {
                    check(recruiter && method == "PATCH" && job.getString("status") == "draft")
                    job.put("status", requireNotNull(body).getString("status"))
                    result.put("job", copy(job))
                }
                "/jobs?page=1&limit=20" -> {
                    check(!recruiter && method == "GET")
                    val offers = JSONArray()
                    if (job.optString("status") == "published") offers.put(copy(job))
                    result.put("jobs", offers)
                }
                "/jobs/job1" -> {
                    val p = requireNotNull(body)
                    check(!recruiter && method == "POST" && p.getString("owner") == bearer)
                    check(p.getString("source") == "recruiter" && job.getString("status") == "published")
                    when (p.getString("action")) {
                        "prepare" -> if (dossier != null) receipt() else result.put("state", "READY")
                            .put("revision", "r1").put("file", "CV.pdf").put("version", "v1")
                        "render" -> {
                            check(p.getBoolean("rendered") && p.getString("revision") == "r1")
                            rendered = true
                            result.put("ok", true)
                        }
                        "apply" -> {
                            check(rendered && p.getBoolean("consent") && p.getString("revision") == "r1")
                            check(p.getString("version") == "v1")
                            check(p.keys().asSequence().toSet() == setOf("owner", "source", "action", "consent", "revision", "version"))
                            submissions++
                            dossier = JSONObject().put("id", "app1").put("recruiterJobId", "job1")
                                .put("status", "SUBMITTED").put("job", copy(job))
                            receipt()
                        }
                        else -> error("Unexpected action")
                    }
                }
                "/applications", "/recruiter/applications?markViewed=0" -> {
                    check(method == "GET" && recruiter == path.startsWith("/recruiter/"))
                    val items = JSONArray()
                    dossier?.let { items.put(copy(it)) }
                    result.put("applications", items)
                }
                "/recruiter/applications/app1" -> {
                    check(recruiter && method == "PATCH")
                    val row = checkNotNull(dossier)
                    row.put("status", requireNotNull(body).getString("status"))
                    result.put("application", copy(row))
                }
                else -> error("Unexpected local operation")
            }
        }
    }

    private suspend fun cycle(decision: String) {
        val shared = Shared()
        val employer = JoblySession(shared)
        val applicant = JoblySession(shared)
        employer.login("employer", "fixture")
        applicant.login("applicant", "fixture")
        val draft = JSONObject().put("title", "Analyste").put("description", "Analyse")
            .put("location", "Douala").put("joblyCvOnly", true).put("status", "draft")
        val saved = employer.call("/recruiter/jobs", "POST", draft).getJSONObject("job")
        assertTrue(acceptsJoblyPdf(saved))
        assertEquals(0, applicant.readDesk(Desk.JOBS).getJSONArray("jobs").length())
        employer.call("/recruiter/jobs/job1", "PATCH", JSONObject().put("status", "published"))
        val offer = applicant.readDesk(Desk.JOBS).getJSONArray("jobs").getJSONObject(0)
        val id = offer.getString("id")
        assertEquals(saved.getString("id"), id)
        val ready = applicant.internalOffer(id, "prepare")
        val before = shared.requests
        assertTrue(runCatching { employer.internalOffer(id, "prepare") }.isFailure)
        assertTrue(runCatching { applicant.internalOffer("job2", "apply", ready) }.isFailure)
        assertTrue(runCatching { applicant.readDesk(Desk.INBOX) }.isFailure)
        assertTrue(runCatching { employer.readDesk(Desk.FILES) }.isFailure)
        assertTrue(runCatching { applicant.changeApplication("app1", decision) }.isFailure)
        assertEquals(before, shared.requests)
        applicant.internalOffer(id, "render", ready)
        assertTrue(shared.rendered)
        assertEquals(0, employer.readDesk(Desk.INBOX).getJSONArray("applications").length())
        val received = applicant.internalOffer(id, "apply", ready)
        assertEquals("RECEIVED", received.getString("state"))
        val reread = applicant.internalOffer(id, "prepare")
        assertEquals(received.getString("reference"), reread.getString("reference"))
        assertEquals(received.getString("submittedAt"), reread.getString("submittedAt"))
        val inbox = employer.readDesk(Desk.INBOX).getJSONArray("applications")
        assertEquals(1, inbox.length())
        val row = inbox.getJSONObject(0)
        assertEquals(id, row.getString("recruiterJobId"))
        assertEquals(1, employer.readDesk(Desk.OFFERS).getJSONArray("jobs").getJSONObject(0).getInt("received"))
        employer.changeApplication(row.getString("id"), decision)
        val files = applicant.readDesk(Desk.FILES).getJSONArray("applications")
        assertEquals(1, files.length())
        assertEquals(row.getString("id"), files.getJSONObject(0).getString("id"))
        assertEquals(decision, files.getJSONObject(0).getString("status"))
        assertEquals(1, shared.submissions)
        applicant.close()
        employer.close()
    }

    @Test fun publishedOfferToInterview() = runBlocking { cycle("INTERVIEW") }
    @Test fun refusalAndCrossRoleIsolation() = runBlocking { cycle("REJECTED") }
}

