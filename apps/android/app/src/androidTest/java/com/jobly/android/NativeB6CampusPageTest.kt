package com.jobly.android
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
@RunWith(AndroidJUnit4::class)
class NativeB6CampusPageTest{
 @Test fun pageAndCategoryAreBound(){
  val d=NativeB6Catalog("/campus",emptyList(),false,true,false,campusPage=NativeCampusPage(2,"ALL",true,true))
  assertTrue(NativeB6CatalogContract.permits(d,"campusPage","3:ALL"))
  assertTrue(NativeB6CatalogContract.permits(d,"campusPage","1:INTERNSHIP"))
  assertFalse(NativeB6CatalogContract.permits(d,"campusPage","5:ALL"))
  assertFalse(NativeB6CatalogContract.permits(d,"campusPage","2:INTERNSHIP"))
  assertFalse(NativeB6CatalogContract.permits(d.copy(route="/events"),"campusPage","3:ALL"))
 }
}
