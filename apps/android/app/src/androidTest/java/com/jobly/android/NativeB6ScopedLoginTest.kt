package com.jobly.android
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
@RunWith(AndroidJUnit4::class)
class NativeB6ScopedLoginTest {
 @Test fun exactRoleRoutesOnly(){
  val origin="https://jobly.test"
  assertTrue(NativeLoginContract.accepts("$origin/partner/login",origin))
  assertTrue(NativeLoginContract.accepts("$origin/institution/login",origin))
  assertFalse(NativeLoginContract.accepts("$origin/partner/login?role=admin",origin))
  assertFalse(NativeLoginContract.accepts("$origin/institution/login#fragment",origin))
  assertFalse(NativeLoginContract.accepts("https://evil.test/partner/login",origin))
  assertFalse(NativeLoginContract.accepts("$origin/partner",origin))
 }
}
