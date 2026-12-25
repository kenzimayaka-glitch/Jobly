package com.jobly.android

import android.app.Activity
import android.content.Intent
import androidx.activity.ComponentActivity
import androidx.test.core.app.ActivityScenario
import org.junit.Assert.*
import org.junit.Test

/** The test harness starts a real result-bearing activity, without any provider session. */
class JoblySelectedFieldTest {
    private fun selection(text:String,readOnly:Boolean=false) =
        Intent(Intent.ACTION_PROCESS_TEXT).setType("text/plain")
            .putExtra(Intent.EXTRA_PROCESS_TEXT,text)
            .putExtra(Intent.EXTRA_PROCESS_TEXT_READONLY,readOnly)

    @Test fun j068RejectsWrongMediaReadOnlyAndInvalidSelection(){
        ActivityScenario.launchActivityForResult(ComponentActivity::class.java).use { scenario ->
            scenario.onActivity { host ->
                val requests=listOf(
                    selection("  "),selection("a".repeat(5601)),selection("Question",true),
                    selection("Question").setType("text/html"),
                    selection("Question").setAction(Intent.ACTION_SEND),
                    selection("Question").apply{removeExtra(Intent.EXTRA_PROCESS_TEXT_READONLY)}
                )
                for(request in requests){
                    host.intent=request
                    assertNull(SelectedField.read(host))
                }
                host.intent=selection("Question")
                val field=requireNotNull(SelectedField.read(host))
                assertEquals("Question",field.question)
                assertEquals(host.callingPackage,field.caller)
                field.cancel()
                field.complete("Must not be returned")
            }
            val result=scenario.result
            assertEquals(Activity.RESULT_CANCELED,result.resultCode)
            assertNull(result.resultData?.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT))
        }
    }

    @Test fun j068OnlyOneReviewedResponseReturnsToTheRequestingActivity(){
        ActivityScenario.launchActivityForResult(ComponentActivity::class.java).use { scenario ->
            scenario.onActivity { host ->
                host.intent=selection("Question 2")
                val field=requireNotNull(SelectedField.read(host))
                field.complete(" ")
                field.complete("x".repeat(6001))
                assertFalse(host.isFinishing)
                field.complete("Réponse relue")
                field.complete("Second result")
            }
            val result=scenario.result
            assertEquals(Activity.RESULT_OK,result.resultCode)
            val reply=requireNotNull(result.resultData)
            assertEquals("Réponse relue",reply.getStringExtra(Intent.EXTRA_PROCESS_TEXT))
            assertEquals(setOf(Intent.EXTRA_PROCESS_TEXT),reply.extras?.keySet())
            assertNull(reply.data)
        }
    }
}
