package com.jobly.android

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withContext
import org.json.JSONObject
import org.junit.Test
import java.net.HttpURLConnection
import java.net.Proxy
import java.net.URL
import java.util.UUID
import java.io.IOException

/** No tests call an Internet host. The handset reaches only the loopback bridge via adb reverse. */
class JoblySignupConnectedTest {
    private class Loopback : JoblyTransport {
        var cut = true
        var writes = 0
        override suspend fun request(path: String, method: String, body: JSONObject?, bearer: String): JSONObject =
            withContext(Dispatchers.IO) {
                check(path in setOf("/otp","/auth/android-signup", "/auth/complete-signup", "/auth/identity-status",
                    "/auth/username/check?username=JB-CI","/auth/username/login"))
                if(path=="/auth/complete-signup") writes++
                val connection=URL("http://127.0.0.1:18776"+path).openConnection(Proxy.NO_PROXY) as HttpURLConnection
                try {
                    connection.instanceFollowRedirects=false
                    connection.connectTimeout=5000
                    connection.readTimeout=30000
                    connection.useCaches=false
                    connection.requestMethod=method
                    if (bearer.isNotBlank()) connection.setRequestProperty("Authorization","Bearer "+bearer)
                    if(body!=null){
                        connection.doOutput=true
                        connection.setRequestProperty("Content-Type","application/json")
                        connection.outputStream.use{it.write(body.toString().toByteArray())}
                    }
                    val status=connection.responseCode
                    check(status==200){"Isolated route failed, HTTP "+status}
                    val payload=connection.inputStream.bufferedReader().use{it.readText()}
                    if (cut && path=="/auth/identity-status") {
                        cut=false
                        throw IOException("Read interrupted after receiving provider response")
                    }
                    JSONObject(payload)
                } finally { connection.disconnect() }
            }
    }
    @Test fun emailOtpThenResumeAndSignIn()=runBlocking {
        val api=Loopback()
        val flow=Enrolment(api)
        try {
            val email="jobly-ci@example.com"
            val password=UUID.randomUUID().toString()+"-Jobly9!"
            flow.start(email)
            val otp=api.request("/otp","GET",null,"").getString("code")
            flow.confirm(otp,password,"",true)
            val fields=mapOf("firstName" to "Jobly","lastName" to "Test","phone" to "000000000",
                "country" to "cm","username" to " jb-ci ")
            val failure=runCatching { flow.submitProfile(fields) }.exceptionOrNull()
            check(failure is IOException && !api.cut && flow.awaitingReadback && api.writes==1)
            check(flow.verifyProfile()=="JB-CI" && !flow.awaitingReadback && api.writes==1)
            val login=api.request("/auth/username/login","POST",
                JSONObject().put("username","JB-CI").put("password",password),"")
            val status=api.request("/auth/identity-status","GET",null,login.getString("access_token"))
            check(status.getBoolean("hasUsername") && !status.getBoolean("needsSetup") && api.writes==1)
        } finally { flow.clear() }
    }
}
