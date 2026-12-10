package com.jobly.android
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeImmersiveContractsTest {
    @Test fun allRoleTabsRemainReachableWithFourPrimaryMaximum() {
        for ((role, tabs) in AlphaRoutes.tabs) {
            val primary = AlphaRoutes.primaryTabs(role)
            val secondary = AlphaRoutes.secondaryTabs(role)
            assertTrue(primary.size <= 4)
            assertEquals(tabs.toSet(), (primary + secondary).toSet())
            assertEquals(tabs.size, (primary + secondary).size)
        }
        assertEquals("/ai/companion", AlphaRoutes.secondaryTabs("talent").single().root)
        assertEquals("/recruiter/ats", AlphaRoutes.secondaryTabs("recruiter").single().root)
    }
    @Test fun nativeLoginOnlyAcceptsExactTrustedEntryAndValidInput() {
        val origin = "https://jobly.example"
        assertTrue(NativeLoginContract.accepts("$origin/", origin))
        assertTrue(NativeLoginContract.accepts("$origin/?screen=login", origin))
        for (url in listOf("http://jobly.example/", "https://jobly.example.evil/",
            "https://evil@jobly.example/", "$origin/auth/callback", "$origin/?screen=login&next=x",
            "$origin/#token", "$origin/?screen=journey")) {
            assertFalse(url, NativeLoginContract.accepts(url, origin))
        }
        assertTrue(NativeLoginContract.validIdentifier(" JB-NOM "))
        assertFalse(NativeLoginContract.validIdentifier(" "))
        assertFalse(NativeLoginContract.validIdentifier("a".repeat(41)))
        assertEquals("Mot de passe incorrect.", NativeLoginContract.error("Mot de passe incorrect."))
        assertEquals("Connexion impossible. Réessayez.", NativeLoginContract.error("unexpected private detail"))
    }
    @Test fun recoveryContractKeepsServerProofScopeAndCodePolicy() {
        val origin = "https://jobly.example"
        assertTrue(NativeRecoveryContract.accepts("$origin/auth/recovery", origin))
        for (url in listOf("$origin/auth/recovery?next=x", "$origin/auth/recovery#token", "https://evil.example/auth/recovery", "$origin/auth/activation")) assertFalse(NativeRecoveryContract.accepts(url, origin))
        assertFalse(NativeRecoveryContract.code("12345"))
        assertTrue(NativeRecoveryContract.code("123456"))
        assertTrue(NativeRecoveryContract.code("1234567890"))
        assertFalse(NativeRecoveryContract.code("12345678901"))
        assertFalse(NativeRecoveryContract.password("1234567"))
        assertTrue(NativeRecoveryContract.password("12345678"))
        assertEquals("abc.def.ghi", NativeRecoveryContract.proof("jobly_recovery_v2=abc.def.ghi; HttpOnly; Secure"))
        assertEquals("", NativeRecoveryContract.proof("jobly_recovery_v2=; Max-Age=0"))
        assertNull(NativeRecoveryContract.proof("other=abc.def.ghi"))
        assertNull(NativeRecoveryContract.proof("jobly_recovery_v2=invalid"))
    }
    @Test fun activationKeepsTemporaryAndProviderCodesDistinct() {
        val origin = "https://jobly.example"
        assertTrue(NativeActivationContract.accepts("$origin/auth/activation", origin))
        assertFalse(NativeActivationContract.accepts("$origin/auth/activation?next=x", origin))
        assertFalse(NativeActivationContract.accepts("https://evil.example/auth/activation", origin))
        assertEquals("JB-NOM", NativeActivationContract.canonical(" jb-nom "))
        assertNull(NativeActivationContract.canonical("JB-A"))
        assertTrue(NativeActivationContract.temporaryCode("123456"))
        assertFalse(NativeActivationContract.temporaryCode("1234567"))
        assertTrue(NativeActivationContract.emailCode("1234567890"))
        assertFalse(NativeActivationContract.emailCode("12345"))
        assertFalse(NativeActivationContract.password("        "))
        assertEquals("PUT", ActivationAction.SETUP.method)
        assertEquals("/api/auth/activation/contact", ActivationAction.VERIFY_EMAIL.path)
        val grant = "12345678-1234-1234-1234-123456789012." + "a".repeat(64)
        assertEquals(grant, NativeActivationContract.grant("jobly_activation_v2=$grant; HttpOnly; Secure"))
        assertNull(NativeActivationContract.grant("jobly_recovery_v2=$grant"))
        assertEquals("", NativeActivationContract.grant("jobly_activation_v2=; Max-Age=0"))
    }
    @Test fun signupOtpUsesProviderRangeAndExactRoot() {
        val origin = "https://jobly.example"
        assertTrue(NativeSignupOtpContract.accepts("$origin/?screen=signup", origin))
        assertFalse(NativeSignupOtpContract.accepts("$origin/?ref=other", origin))
        assertFalse(NativeSignupOtpContract.accepts("$origin/auth/activation", origin))
        assertFalse(NativeSignupOtpContract.accepts("https://evil.example/", origin))
        assertFalse(NativeSignupOtpContract.code("12345"))
        assertTrue(NativeSignupOtpContract.code("123456"))
        assertTrue(NativeSignupOtpContract.code("1234567890"))
        assertFalse(NativeSignupOtpContract.code("12345678901"))
    }
    @Test fun photoAndPhraseShareOneClockWithoutCrossSceneText() {
        for (i in 0..6) {
            val start = i * 5000L
            assertEquals(i, NativeAuthTimeline.frame(start, true).scene)
            assertNull(NativeAuthTimeline.frame(start, true).phrase)
            assertEquals(i*2, NativeAuthTimeline.frame(start+1000, true).phrase)
            assertEquals(i*2+1, NativeAuthTimeline.frame(start+3500, true).phrase)
        }
        assertEquals(0, NativeAuthTimeline.frame(35000, true).scene)
        assertEquals(0, NativeAuthTimeline.frame(18000, false).phrase)
    }
}
