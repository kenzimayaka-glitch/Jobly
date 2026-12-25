package com.jobly.android

import android.Manifest
import android.app.Notification
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.SystemClock
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Test

// This test starts at the local rendering boundary. No synthetic Firebase registration.
class JoblyAlertDisplayTest {
    private val inst=InstrumentationRegistry.getInstrumentation()
    private val app=inst.targetContext
    private val manager=app.getSystemService(NotificationManager::class.java)
    private val key="11111111-2222-4333-8444-555555555555"
    private fun posted()=manager.activeNotifications.filter { it.tag?.startsWith("jobly-push:")==true }
    private fun mark(label:String) { inst.sendStatus(2,Bundle().apply { putString("jobly_check",label) }) }
    private fun waitFor(count:Int) {
        repeat(80){if(posted().size==count)return; SystemClock.sleep(100)}
        check(posted().size==count)
    }
    private fun absent() { SystemClock.sleep(600); check(posted().isEmpty()) }
    private fun bindFixture(){
        check(app.getSharedPreferences("jobly_push",Context.MODE_PRIVATE).edit()
            .putBoolean("bound",true).putString("owner","fixture-user").commit())
    }
    @Test fun privateDisplayAndRevocation(){
        check(JoblyPush.enabled(app))
        check(!JoblyPush.permitted(app))
        bindFixture()
        JoblyPush.show(app,key)
        absent()
        mark("permission denied")
        JoblyPush.clearLocal(app)
        inst.uiAutomation.grantRuntimePermission(app.packageName,Manifest.permission.POST_NOTIFICATIONS)
        check(JoblyPush.permitted(app))
        JoblyPush.show(app,key)
        absent()
        mark("unbound device blocked")
        bindFixture()
        JoblyPush.show(app,"not-a-notice")
        absent()
        mark("invalid identifier blocked")
        val foreground=inst.startActivitySync(Intent(app,JoblyDeskActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        try {
            JoblyPush.show(app,key)
            waitFor(1)
            JoblyPush.show(app,key)
            SystemClock.sleep(800)
            val entry=posted().single()
            check(entry.tag=="jobly-push:"+key)
            val n=entry.notification
            check(n.visibility==Notification.VISIBILITY_PRIVATE)
            check(n.flags and Notification.FLAG_ONLY_ALERT_ONCE !=0 && n.flags and Notification.FLAG_AUTO_CANCEL !=0)
            check(n.extras.getCharSequence(Notification.EXTRA_TITLE).toString()=="Jobly")
            check(n.extras.getCharSequence(Notification.EXTRA_TEXT).toString() in listOf(
              "Une nouvelle notification vous attend.","You have a new notification."))
            check(n.contentIntent.isImmutable && n.contentIntent.creatorPackage==app.packageName)
            mark("same notice twice produces one generic private notification")
            val monitor=inst.addMonitor(JoblyDeskActivity::class.java.name,null,false)
            try {
                n.contentIntent.send()
                val opened=checkNotNull(inst.waitForMonitorWithTimeout(monitor,12000))
                check(opened.intent.action==JoblyPush.ACTION && opened.intent.data==null)
                inst.runOnMainSync{opened.finish()}
                mark("notification opens Jobly alerts entry without external URI")
            } finally { inst.removeMonitor(monitor) }
            JoblyPush.clearLocal(app)
            waitFor(0)
            check(!JoblyPush.hasConsentFor(app,"fixture-user"))
            JoblyPush.show(app,key)
            absent()
            mark("revocation clears and blocks stale notices")
        } finally {
            JoblyPush.clearLocal(app)
            inst.runOnMainSync{foreground.finish()}
        }
    }
}
