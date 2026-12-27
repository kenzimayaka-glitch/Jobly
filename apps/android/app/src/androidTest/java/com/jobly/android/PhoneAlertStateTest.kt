package com.jobly.android

import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class PhoneAlertStateTest {
    @Test fun currentAccountAndServerConsentAreRequired() {
        assertEquals(PhoneAlertState.OFF, phoneAlertState(false, true, true, true))
        assertEquals(PhoneAlertState.OFF, phoneAlertState(true, false, true, true))
    }

    @Test fun failedBindingOrLostPermissionCanBeRetried() {
        assertEquals(PhoneAlertState.RETRY, phoneAlertState(true, true, false, true))
        assertEquals(PhoneAlertState.RETRY, phoneAlertState(true, true, true, false))
        assertEquals(PhoneAlertState.RETRY, phoneAlertState(true, true, false, false))
        assertEquals(PhoneAlertState.ACTIVE, phoneAlertState(true, true, true, true))
    }
}
