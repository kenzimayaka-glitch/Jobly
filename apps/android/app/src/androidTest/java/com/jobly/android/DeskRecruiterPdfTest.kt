package com.jobly.android

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

private fun receiptRow()=JSONObject("""{"id":"A","recruiterJobId":"J","directCvAvailable":true,"cvUrl":"https://ignored.invalid"}""")
private class ReceiptTransport(val role:String="recruiter"):JoblyTransport {
    var calls=0
    var finish:()->Unit={}
    var pdf="%PDF-1.7\n%%EOF".toByteArray()
    override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String)=when(path){
        "/auth/username/login"->JSONObject().put("access_token","sample")
        "/me"->JSONObject().put("user",JSONObject().put("role",role).put("authUserId","owner"))
        Desk.INSTITUTE.api->JSONObject("""{"institutions":[{}]}""")
        else->error("Unexpected request")
    }
    override suspend fun recruiterPdf(job:String,reference:String,owner:String,bearer:String):ByteArray{
        calls++
        check(job=="J" && reference=="A" && owner=="owner" && bearer=="sample")
        finish()
        return pdf
    }
    suspend fun login(scope:String="")=JoblySession(this).also{it.login("fixture","local",scope)}
}

class DeskRecruiterPdfTest{
    @get:Rule val compose=createComposeRule()

    @Test fun onlyVerifiedRowsShowAnAction(){
        val fixture=ReceiptTransport()
        val session=runBlocking{fixture.login()}
        compose.setContent{
            DeskRecruiterPdf(session,DeskLanguage(false),receiptRow(),false){}
            DeskRecruiterPdf(session,DeskLanguage(false),receiptRow().put("directCvAvailable",false),false){}
        }
        compose.onNodeWithText("Enregistrer le CV reçu").assertIsEnabled()
        assertEquals(0,fixture.calls)
    }
    @Test fun receiptRequiresExplicitBooleanAndLocalIds(){
        for(row in listOf(receiptRow().apply{remove("directCvAvailable")},
            receiptRow().put("directCvAvailable","true"),receiptRow().put("directCvAvailable",false),
            receiptRow().put("id","../x"),receiptRow().put("recruiterJobId",42),receiptRow().put("recruiterJobId",""))){
            assertNull(recruiterAttachment(row))
        }
        val body=recruiterPdfRequest("A","owner")
        assertEquals("owner",body.getString("owner"))
        assertEquals("document",body.getString("action"))
        assertEquals("recruiter",body.getString("source"))
        assertEquals("A",body.getString("reference"))
        assertEquals(4,body.length())
    }
    @Test fun rejectWrongMimeTypeTruncationAndOversize(){
        val pdf=ReceiptTransport().pdf
        assertArrayEquals(pdf,readRecruiterPdf("application/pdf; charset=binary",-1L,pdf.inputStream()))
        assertTrue(runCatching{readRecruiterPdf("text/html",-1L,pdf.inputStream())}.isFailure)
        assertTrue(runCatching{readRecruiterPdf("application/pdf",123L,pdf.inputStream())}.isFailure)
        assertTrue(runCatching{readRecruiterPdf("application/pdf",-1L,"not pdf".byteInputStream())}.isFailure)
        assertTrue(runCatching{readRecruiterPdf("application/pdf",-1L,pdf.copyOf(PDF_LIMIT+1).inputStream())}.isFailure)
    }
    @Test fun recruiterOnlyAndBoundToCurrentLogin()=runBlocking{
        for(role in listOf("talent","partner","admin")){
            val other=ReceiptTransport(role).login()
            assertTrue(runCatching{other.recruiterTicket()}.isFailure)
        }
        val fixture=ReceiptTransport()
        val institution=fixture.login("institution")
        assertTrue(runCatching{institution.recruiterTicket()}.isFailure)
        val session=fixture.login()
        val ticket=session.recruiterTicket()
        assertArrayEquals(fixture.pdf,session.recruiterDocument(receiptRow(),ticket))
        session.login("fixture","local")
        assertTrue(runCatching{session.recruiterDocument(receiptRow(),ticket)}.isFailure)
        assertEquals(1,fixture.calls)
    }
    @Test fun discardBytesOnLogoutOrMalformedContent()=runBlocking{
        for(logout in listOf(false,true)){
            val fixture=ReceiptTransport()
            val session=fixture.login()
            if(logout)fixture.finish={session.close()} else fixture.pdf="invalid".toByteArray()
            assertTrue(runCatching{session.recruiterDocument(receiptRow(),session.recruiterTicket())}.isFailure)
            assertTrue(fixture.pdf.all{it.toInt()==0})
        }
    }
}
