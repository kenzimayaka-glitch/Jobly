package com.jobly.android
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.json.JSONObject
@RunWith(AndroidJUnit4::class)
class NativeCvImportTest{
 @Test fun pdfImportIsBoundToCurrentDraft(){
  val raw=JSONObject().put("id","00000000-0000-4000-8000-000000000001").put("mime","application/pdf").put("size",5)
  val draft=NativeCvHubContract.limits.mapValues{""}
  assertTrue(NativeCvHubContract.permits("cvImportBegin",raw.toString(),draft))
  assertFalse(NativeCvHubContract.permits("cvImportBegin",raw.toString(),null))
  assertFalse(NativeCvImportContract.valid("cvImportBegin",raw.put("size",3145729).toString()))
  assertFalse(NativeCvImportContract.valid("cvImportBegin",raw.put("size",5).put("mime","image/png").toString()))
 }
}
