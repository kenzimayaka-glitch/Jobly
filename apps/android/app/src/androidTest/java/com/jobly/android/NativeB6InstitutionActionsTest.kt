package com.jobly.android
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
@RunWith(AndroidJUnit4::class)
class NativeB6InstitutionActionsTest{
 @Test fun selectionAndLogoutAreBoundToAllowedSnapshot(){
  val row=NativeB6Row("institution-id2","INSTITUTION_SELECT","Second","",null,null,null)
  val signout=NativeB6Row("signout","SIGNOUT","Sign out","",null,null,null)
  val d=NativeB6Catalog("/institution",listOf(row,signout),false,true,false)
  assertTrue(NativeB6CatalogContract.permits(d,"institutionSelect","id2"))
  assertFalse(NativeB6CatalogContract.permits(d,"institutionSelect","other"))
  assertFalse(NativeB6CatalogContract.permits(d.copy(route="/partner"),"institutionSelect","id2"))
  assertTrue(NativeB6CatalogContract.permits(d,"institutionLogout",""))
  assertFalse(NativeB6CatalogContract.permits(d,"institutionLogout","other"))
 }
}
