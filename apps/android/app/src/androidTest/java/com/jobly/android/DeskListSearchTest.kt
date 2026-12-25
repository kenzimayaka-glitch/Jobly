package com.jobly.android

import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test

class DeskListSearchTest {
    private val t=DeskLanguage(false)
    private val row=JSONObject().put("job",JSONObject().put("title","Ingénieur").put("companyName","Énergie SA"))
        .put("status","OPEN").put("privateNote","invisible")
    @Test fun applicationSearchUsesCompanyAndTitle(){
        for(term in listOf(" energie ","INGENIEUR","Énergie SA"))
            assertTrue(matchesDeskRow(Desk.FILES,row,searchKey(term),"",t))
        assertFalse(matchesDeskRow(Desk.FILES,row,"invisible","",t))
    }
    @Test fun statusAndTextMustBothMatch(){
        assertTrue(matchesDeskRow(Desk.FILES,row,"energie","OPEN",t))
        assertFalse(matchesDeskRow(Desk.FILES,row,"energie","CLOSED",t))
        assertFalse(matchesDeskRow(Desk.FILES,row,"","CLOSED",t))
    }
    @Test fun sessionCloseForgetsPositionAndSearch(){
        val session=JoblySession()
        session.listOffsets[Desk.FILES]=12 to 3
        session.positions[Desk.FILES]=Triple(1,"energie","OPEN")
        session.close()
        assertTrue(session.positions.isEmpty())
        assertTrue(session.listOffsets.isEmpty())
    }
}
