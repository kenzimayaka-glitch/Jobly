package com.jobly.android
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
@RunWith(AndroidJUnit4::class)
class NativeB6PayoutTest{
 @Test fun payoutRejectsUntrustedDraft(){
  assertTrue(NativeB6ResidualContract.payout("""{"provider":"MTN_MOMO","phone":"+237 612345678"}"""))
  assertFalse(NativeB6ResidualContract.payout("""{"provider":"OTHER","phone":"612345678"}"""))
  assertFalse(NativeB6ResidualContract.payout("""{"provider":"MTN_MOMO","phone":"612345678","owner":"other"}"""))
 }
}
