package com.jobly.android
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeCvLocalDocumentTest {
 @Test fun documentUsesOnlyValidatedFieldsAndPreservesLineBreaks(){
    val draft=NativeCvHubContract.limits.keys.associateWith{if(it=="fullName")"Talent Démo" else if(it=="skills")"Analyse\nGestion" else ""}
    assertEquals(listOf("Nom" to "Talent Démo","Compétences" to "Analyse\nGestion"),NativeCvLocalDocument.sections(draft,false))
    assertEquals(listOf("Name" to "Talent Démo","Skills" to "Analyse\nGestion"),NativeCvLocalDocument.sections(draft,true))
    assertTrue(runCatching{NativeCvLocalDocument.sections(draft+("token" to "fixture"),false)}.isFailure)
    assertTrue(runCatching{NativeCvLocalDocument.sections(draft+("fullName" to "x".repeat(201)),false)}.isFailure)
 }
}
