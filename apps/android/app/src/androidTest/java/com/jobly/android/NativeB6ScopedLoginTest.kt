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

 @Test fun explicitCapabilitiesGateActivationAndRecoveryForEachScopedEntry(){
  for(route in listOf("/partner/login","/institution/login")){
   val base=NativeLoginState("fixture-scope-challenge-21",route=route)
   assertNull(NativeLoginContract.scopedDestination(base,"activation"))
   assertNull(NativeLoginContract.scopedDestination(base,"recovery"))
   assertEquals("/auth/activation",NativeLoginContract.scopedDestination(base.copy(activation=true),"activation"))
   assertEquals("/?screen=forgot",NativeLoginContract.scopedDestination(base.copy(recovery=true),"recovery"))
   assertNull(NativeLoginContract.scopedDestination(base.copy(activation=true,busy=true),"activation"))
   assertNull(NativeLoginContract.scopedDestination(base.copy(recovery=true,busy=true),"recovery"))
  }
  val public=NativeLoginState("fixture-scope-challenge-21",activation=true,recovery=true)
  assertNull(NativeLoginContract.scopedDestination(public,"activation"))
  assertNull(NativeLoginContract.scopedDestination(public,"recovery"))
 }
}
