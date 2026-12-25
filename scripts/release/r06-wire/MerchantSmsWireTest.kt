package com.jobly.android

import android.Manifest
import android.content.pm.PackageManager
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.junit.Test
import java.io.File

class MerchantSmsWireTest {
    @Test fun register() = runBlocking {
        val app=InstrumentationRegistry.getInstrumentation().targetContext
        check(BuildConfig.DEBUG && BuildConfig.JOBLY_BASE_URL=="https://127.0.0.1:18777")
        check(app.checkSelfPermission(Manifest.permission.RECEIVE_SMS)==PackageManager.PERMISSION_GRANTED)
        PaymentSmsDeviceCredentials.clear(app)
        val rows=JoblyApi.request("/qa/devices","GET",null,"").rows("devices")
        check(rows.size==2)
        for(row in rows){
            PaymentSmsDeviceCredentials.save(app,row.getString("id"),row.getString("token"),listOf(row.getString("sender")))
        }
        check(PaymentSmsDeviceCredentials.readAll(app).size==2)
        check(PaymentSmsDeviceCredentials.findUniqueForSender(app,"55570")==null)
        for(row in rows){
            val stored=PaymentSmsDeviceCredentials.findUniqueForSender(app,row.getString("sender"))
            check(stored!=null && stored.deviceId==row.getString("id") && stored.token==row.getString("token"))
        }
    }
    @Test fun dispose(){
        val app=InstrumentationRegistry.getInstrumentation().targetContext
        check(PaymentSmsReceiver.queueDirectory(app).listFiles().orEmpty().none { it.name.endsWith(".enc") })
        PaymentSmsDeviceCredentials.clear(app)
        check(PaymentSmsDeviceCredentials.readAll(app).isEmpty())
    }
}
