package com.jobly.android

import android.graphics.Color
import android.graphics.pdf.PdfDocument
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import java.io.ByteArrayOutputStream

class ReceiptPdfTest {
    @Test fun isolatedPages(){
        val context=InstrumentationRegistry.getInstrumentation().targetContext
        val out=ByteArrayOutputStream()
        val pdf=PdfDocument()
        try{
            for(i in 1..2){
                val p=pdf.startPage(PdfDocument.PageInfo.Builder(320,480,i).create())
                p.canvas.drawColor(if(i==1)Color.RED else Color.BLUE)
                pdf.finishPage(p)
            }
            pdf.writeTo(out)
        }finally{pdf.close()}
        val raw=out.toByteArray()
        runBlocking{
            for(i in 0..1){
                val page=renderReceipt(context,raw,i)
                assertEquals(2,page.pages)
                assertEquals(if(i==0)Color.RED else Color.BLUE,page.bitmap.getPixel(100,100))
                page.bitmap.recycle()
            }
            assertTrue(runCatching{renderReceipt(context,raw,2)}.isFailure)
            assertTrue(runCatching{renderReceipt(context,ByteArray(8),0)}.isFailure)
        }
    }
    @Test fun receiptBoundToOwnerAndPrivateBucket(){
        val host=if(BuildConfig.JOBLY_PRODUCTION_ORIGIN)"mpoyaegtwtmhookdzqdy.supabase.co" else "ofqqrryamslxoqkklraw.supabase.co"
        val path="u1/12345678-abcd-4321-babc-012345678abc.pdf"
        val href="https://"+host+"/storage/v1/object/sign/jobly-payment-proofs/"+path+"?token=test"
        val row=JSONObject().put("userId","u1").put("proofPath",path).put("proofUrl",href)
        assertEquals(host,eventProofLink(row).host)
        assertTrue(runCatching{eventProofLink(row.put("userId","u2"))}.isFailure)
        assertTrue(runCatching{eventProofLink(row.put("userId","u1").put("proofUrl",href.replace(host,"example.org")))}.isFailure)
    }
}
