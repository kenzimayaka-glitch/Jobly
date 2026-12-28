package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.key
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

/** Isolated rendering only. No assertion of parity, backend availability or production data. */
class TalentProofTest {
    @get:Rule val ui=createComposeRule()

    private class ReadOnly(val role:String,val selectable:Boolean=false,val preview:JSONObject?=null):JoblyTransport {
        val hold=kotlinx.coroutines.CompletableDeferred<Unit>()
        var offline=false
        val requests=java.util.concurrent.CopyOnWriteArrayList<String>()
        override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject {
            if(path=="/auth/username/login")return JSONObject().put("access_token","test")
            if(selectable && method=="POST"){
                check(bearer=="test")
                requests.add(path)
                if(path=="/applications/bulk-check"){
                    check(body!=null && body.getInt("selectedCount")==1 && body.length()==1)
                    return JSONObject("""{"ok":true,"selectedCount":1,"weeklyRemaining":3}""")
                }
                check(path=="/jia/watch-subscriptions")
                check(body?.getJSONArray("targetCountryCodes").toString()=="""["CM","SN"]""")
                return if(body?.getString("mode")=="PREPARE")
                    JSONObject("""{"decision":{"allowed":true},"market":{"targetCountryCodes":["CM","SN"]},"prepared":true,"active":false}""")
                else JSONObject("""{"decision":{"allowed":true},"subscription":{"key":"talent-market:CM-SN","active":true}}""")
            }
            check(method=="GET" && bearer=="test")
            requests.add(path)
            if(path.startsWith("/jobs")){
                if(preview?.has("validUntil")==true){
                    if(!path.contains("remoteCard=af2"))return JSONObject("""{"jobs":[],"page":1,"count":0,"totalAvailable":0}""")
                    return JSONObject().put("jobs",org.json.JSONArray()).apply{
                        if(preview.has("partnerOffers"))put("partnerOffers",preview.getJSONArray("partnerOffers"))
                        else put("remoteCM",preview)
                    }
                        .put("market",JSONObject().put("countryCode",preview.getString("countryCode")).put("scope","local")).put("totalAvailable",0)
                        .put("count",0).put("page",1).put("limit",20).put("hasMore",false)
                }
                val offer=preview?:JSONObject("""{"id":"fixture","source":"discovery","title":"Responsable achats","displayTitle":"Responsable achats","companyName":"Atelier témoin","displayCompanyName":"Atelier témoin","location":"Douala","matchPercent":91,"contractType":"CDI","salaryMin":300000,"salaryMax":420000,"salaryCurrency":"XAF","description":"Coordonner les achats de trois ateliers et le suivi des stocks.","detailSections":{"missions":["Contrôler les stocks","Consulter les fournisseurs"],"profile":["Rigueur et autonomie"],"formation":["Licence en logistique"],"experience":["Deux ans"],"skills":["Achats"]}}""")
                offer.put("applicationReady",selectable)
                if(path=="/jobs/"+offer.getString("id")+"?source=discovery")return JSONObject().put("source","discovery").put("job",offer)
                return JSONObject().put("jobs",org.json.JSONArray().put(offer)).put("totalAvailable",1).put("count",1).put("page",1).put("limit",20).put("hasMore",false)
            }
            if(path.startsWith("/jia/conversations")){
                hold.await()
                if(offline)throw java.net.UnknownHostException()
            }
            if(path=="/partner/native-referral?view=/partner/payment&page=1")return JSONObject("""{"route":"/partner/payment","history":[],"totals":{"payable":0,"pending":0,"paid":0},"page":1,"hasNext":false,"hasPrevious":false}""")
            val response=JSONObject().put("user",JSONObject().put("authUserId","u1").put("role",role).put("firstName","QA"))
            for(name in listOf("jobs","events","communities","items","programs","topMatches","goals","recruitments","applications","reports","promoCodes","submissions","configs","opportunities","talents","tickets","devices","notifications","accounts","workspaces","layers","expenses","messages","roadmap","experiences","commissions","skills","education","gap"))
                response.put(name,org.json.JSONArray())
            return response.put("publicDiscoverable",false).put("profile",JSONObject()).put("readiness",70)
        }
    }

    private val ctx get()=androidx.test.platform.app.InstrumentationRegistry.getInstrumentation().targetContext
    private fun save(name:String){
        val out=java.io.File(ctx.filesDir,"proof").apply{mkdirs()}
        val img=ui.onRoot().captureToImage().asAndroidBitmap()
        java.io.File(out,name+".png").outputStream().use{img.compress(android.graphics.Bitmap.CompressFormat.PNG,95,it)}
    }
    private fun portrait(lang:String,dark:Boolean,scale:Float,animate:Boolean){
        val cutout=ctx.assets.open("sample.png").use{android.graphics.BitmapFactory.decodeStream(it,null,android.graphics.BitmapFactory.Options().apply{inSampleSize=2})!!}
        val data=mutableStateOf(NativeTalentHomeData(firstName="Sam",offers=12,applications=2,completion=67,
            portrait=cutout.asImageBitmap(),cutout=true,recommendations=listOf(NativeTalentOffer("fixture","discovery","Responsable achats","Atelier témoin","Douala",91))))
        ui.mainClock.autoAdvance=false
        try{
            ui.setContent{
                CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density,scale),
                    androidx.compose.ui.platform.LocalLayoutDirection provides if(lang=="ar")androidx.compose.ui.unit.LayoutDirection.Rtl else androidx.compose.ui.unit.LayoutDirection.Ltr){
                    AlphaDesignTheme(if(dark)"dark" else "light",motion=animate){
                        NativeTalentHomeScreen(data.value,lang,{},{},{},modifier=Modifier.safeDrawingPadding().imePadding(),motion=animate)
                    }
                }
            }
            if(animate){
                for(i in 0..10){
                    ui.mainClock.advanceTimeBy(if(i==0)32 else 96)
                    ui.waitForIdle()
                    save("frame"+i.toString().padStart(2,'0'))
                }
            }
            ui.mainClock.advanceTimeBy(1100)
            save(lang)
        }finally{ui.mainClock.autoAdvance=true}
        ui.onNodeWithTag("talent-explore").performScrollTo().assertIsDisplayed()
        ui.onNodeWithTag("talent-explore").performClick()
        if(animate){
            ui.onAllNodes(SemanticsMatcher.keyIsDefined(androidx.compose.ui.semantics.SemanticsProperties.VerticalScrollAxisRange)).onFirst().performTouchInput{swipeUp()}
            ui.waitForIdle()
            save("scrolled")
            ui.onAllNodes(SemanticsMatcher.keyIsDefined(androidx.compose.ui.semantics.SemanticsProperties.VerticalScrollAxisRange)).onFirst().performTouchInput{swipeDown()}
            ui.waitForIdle()
            save("back")
        }
        ui.runOnIdle{data.value=data.value.copy(portrait=null,cutout=false)}
        ui.waitForIdle()
        ui.waitUntil(15000){ui.onAllNodesWithTag("talent-scene-ready",useUnmergedTree=true).fetchSemanticsNodes().isNotEmpty()}
        save(lang+"-absent")
    }
    @Test fun light()=portrait("fr",false,1f,true)
    @Test fun night()=portrait("en",true,1f,false)
    @Test fun rtl()=portrait("ar",true,2f,false)
    @Test fun offlineSubject(){
        val raw=ctx.assets.open("sample.png").use{android.graphics.BitmapFactory.decodeStream(it)!!}
        val w=480
        val h=w*raw.height/raw.width
        val input=android.graphics.Bitmap.createBitmap(w,h,android.graphics.Bitmap.Config.ARGB_8888)
        val canvas=android.graphics.Canvas(input)
        canvas.drawColor(0xffe4e7ed.toInt())
        canvas.drawBitmap(raw,null,android.graphics.Rect(0,0,w,h),android.graphics.Paint(android.graphics.Paint.FILTER_BITMAP_FLAG))
        val start=android.os.SystemClock.elapsedRealtime()
        val mask=checkNotNull(runBlocking{localSubject(input)})
        val duration=android.os.SystemClock.elapsedRealtime()-start
        var kept=0;var transparent=0
        for(y in 0 until h step 3)for(x in 0 until w step 3){
            val pixel=mask.getPixel(x,y)
            if(pixel ushr 24==255){kept++;check(pixel==input.getPixel(x,y))}
            if(pixel ushr 24==0)transparent++
        }
        check(kept>1000 && transparent>1000)
        android.util.Log.i("JiaQa","JIA_MASK ms=$duration kept=$kept transparent=$transparent")
    }
    @Test fun offers(){
        val fake=ReadOnly("talent")
        val session=JoblySession(fake)
        runBlocking{session.login("fixture","local")}
        ui.setContent{AlphaDesignTheme("light",motion=false){JoblyDesk(session){}}}
        ui.onNodeWithTag("talent-explore").performScrollTo().performClick()
        ui.waitUntil(15000){ui.onAllNodesWithTag("ready/jobs").fetchSemanticsNodes().isNotEmpty()}
        ui.onAllNodesWithText("Responsable achats",substring=true).onFirst().performScrollTo().assertIsDisplayed()
        save("listing")
        ui.onAllNodesWithText("Responsable achats",substring=true).onFirst().performClick()
        ui.waitUntil(15000){"/jobs/fixture?source=discovery" in fake.requests}
        ui.waitForIdle()
        save("detail")
        check(session.role=="talent")
    }

    @Test fun authorizedRemote(){
        val context=androidx.test.platform.app.InstrumentationRegistry.getInstrumentation().targetContext
        val one=JSONObject(java.io.File(context.filesDir,"authorized.json").readText())
        check(!one.getBoolean("applicationReady"))
        check(one.getString("sourcePlatform")=="Himalayas")
        check(offerSource(one.getString("sourceUrl"))?.toASCIIString()==one.getString("sourceUrl"))
        val headline=offerHeadline(one,one)
        check(headline.isNotBlank())
        val fake=ReadOnly("talent",preview=one)
        val session=JoblySession(fake)
        runBlocking{session.login("fixture","local")}
        ui.setContent{AlphaDesignTheme("light",motion=false){JoblyDesk(session){}}}
        ui.onNodeWithTag("talent-explore").performScrollTo().performClick()
        ui.waitUntil(15000){ui.onAllNodesWithTag("ready/jobs").fetchSemanticsNodes().isNotEmpty()}
        ui.onAllNodesWithText(headline.take(20),substring=true).onFirst().performScrollTo().assertIsDisplayed().performClick()
        ui.waitUntil(15000){"/jobs/"+one.getString("id")+"?source=discovery" in fake.requests}
        ui.waitUntil(15000){ui.onAllNodesWithTag("offer-source").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithTag("offer-source").performScrollTo().assertIsDisplayed()
        ui.onAllNodesWithText("Himalayas",substring=true,ignoreCase=true).onFirst().performScrollTo().assertIsDisplayed()
        check(session.role=="talent")
    }

    @Test fun partnerFeed(){
        val context=androidx.test.platform.app.InstrumentationRegistry.getInstrumentation().targetContext
        val payload=JSONObject(java.io.File(context.filesDir,"market.json").readText())
        val offers=payload.getJSONArray("partnerOffers")
        check(offers.length()>=1)
        val first=offers.getJSONObject(0)
        check(partnerLink("CM",first)!=null && partnerLink("KE",first)==null)
        check(partnerLink("CM",JSONObject(first.toString()).put("sourceUrl","https://remowork.life.invalid/jobs/12345"))==null)
        check(partnerLink("CM",JSONObject(first.toString()).put("applicationReady",true))==null)
        val fake=ReadOnly("talent",preview=payload)
        val session=JoblySession(fake)
        runBlocking{session.login("fixture","local")}
        val tick=session.serverTime.tick()
        // Simulate HTTP Date at its actual wire precision. Keep the expiry in the payload unchanged.
        val httpDate=payload.getLong("observed")/1000L*1000L
        check(!session.serverTime.observe(tick,tick,httpDate+1,null,"no-store",null))
        check(session.serverTime.observe(tick,tick,httpDate,null,"no-store",null))
        check(session.serverTime.before(java.time.Instant.parse(first.getString("validUntil")).toEpochMilli()))
        ui.setContent{AlphaDesignTheme("light",motion=false){JoblyDesk(session){}}}
        ui.onNodeWithTag("talent-explore").performScrollTo().performClick()
        ui.waitUntil(15000){ui.onAllNodesWithTag("partner-open").fetchSemanticsNodes().isNotEmpty()}
        val before=fake.requests.toList()
        check(before.any{it.contains("remoteCard=af2")})
        ui.onNodeWithTag("partner-open").performScrollTo().performClick()
        ui.onNodeWithTag("partner-title").performScrollTo().assertIsDisplayed().assertTextEquals(offerText(first.getString("title")))
        ui.onNodeWithTag("partner-detail").performScrollTo().performClick()
        ui.onNodeWithTag("partner-description").performScrollTo().assertIsDisplayed().assertTextEquals(offerText(first.getString("description")))
        ui.onNodeWithTag("offer-source").performScrollTo().performClick()
        ui.onNodeWithText("Annuler").performClick()
        if(offers.length()>1){
            ui.onNodeWithTag("partner-next").performScrollTo().performClick()
            ui.onNodeWithTag("partner-description").assertDoesNotExist()
            ui.onNodeWithTag("partner-title").assertTextEquals(offerText(offers.getJSONObject(1).getString("title")))
            ui.onNodeWithTag("partner-prev").performScrollTo().performClick()
            ui.onNodeWithTag("partner-title").assertTextEquals(offerText(first.getString("title")))
        }
        ui.onNodeWithTag("partner-open").performScrollTo().performClick()
        check(fake.requests.toList()==before)
    }
    @Test fun remoteCard(){
        for(code in "AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG ER ET GA GH GM GN GQ GW KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RW SC SD SL SN SO SS ST SZ TD TG TN TZ UG ZA ZM ZW".split(" ")){
            val record=JSONObject().put("countryCode",code)
            check(remoteMarketMatches(code,record) && !remoteMarketMatches("ZZ",record))
            check(!remoteMarketMatches(if(code=="CM")"SN" else "CM",record))
        }
        check(!remoteMarketMatches("ZZ",JSONObject().put("countryCode","ZZ")))
        val one=JSONObject("""{"title":"Analyste","companyName":"Exemple","countryCode":"CM","description":"Étude des comptes","sourcePlatform":"Himalayas","sourceUrl":"https://himalayas.app/companies/example-company/jobs/example-job?utm_source=api","applicationReady":false,"validUntil":"2026-12-29T00:00:00Z","deadline":"2026-12-30T00:00:00Z"}""")
        val fake=ReadOnly("talent",preview=one)
        val session=JoblySession(fake)
        runBlocking{session.login("fixture","local")}
        val tick=session.serverTime.tick()
        check(session.serverTime.observe(tick,tick,java.time.Instant.parse("2026-12-28T12:00:00Z").toEpochMilli(),null,"no-store",null))
        ui.setContent{AlphaDesignTheme("light",motion=false){JoblyDesk(session){}}}
        ui.onNodeWithTag("talent-explore").performScrollTo().performClick()
        ui.waitUntil(15000){ui.onAllNodesWithTag("cm-remote").fetchSemanticsNodes().isNotEmpty()}
        val before=fake.requests.toList()
        check(before.any{it.contains("remoteCard=af2")})
        ui.onNodeWithTag("offer-source").performScrollTo().assertIsDisplayed().performClick()
        ui.onNodeWithText("Annuler").performClick()
        ui.onNodeWithTag("cm-detail").performScrollTo().performClick()
        ui.onNodeWithTag("talent-offer-content").assertExists()
        ui.onNodeWithTag("offer-source").performScrollTo().assertIsDisplayed()
        ui.onNodeWithTag("cm-detail").performScrollTo().performClick()
        ui.onNodeWithTag("talent-offer-content").assertDoesNotExist()
        check(fake.requests.toList()==before) // No new HTTP request, including any application or watch.
    }

    @Test fun choices(){
        val fake=ReadOnly("talent",true)
        val session=JoblySession(fake)
        runBlocking{session.login("fixture","local")}
        ui.setContent{AlphaDesignTheme("light",motion=false){JoblyDesk(session){}}}
        fun click(tag:String){
            ui.waitUntil(15000){ui.onAllNodesWithTag(tag).fetchSemanticsNodes().isNotEmpty()}
            ui.onNodeWithTag(tag).performScrollTo().performClick()
        }
        click("talent-explore")
        ui.waitUntil(15000){ui.onAllNodesWithTag("ready/jobs").fetchSemanticsNodes().isNotEmpty()}
        ui.onAllNodesWithText("Responsable achats",substring=true).onFirst().performScrollTo().performClick()
        click("job-favorite")
        click("job-basket")
        ui.waitUntil(15000){ui.onAllNodes(hasTestTag("job-basket") and isSelected()).fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithText("Retour à la liste").performScrollTo().performClick()
        click("job-choices")
        ui.waitUntil(15000){ui.onAllNodesWithTag("job-check-room").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithTag("job-check-room").performClick()
        ui.waitUntil(15000){ui.onAllNodesWithTag("job-room").fetchSemanticsNodes().isNotEmpty()}
        check(fake.requests.count{it=="/applications/bulk-check"}==1)
        check(fake.requests.none{it.contains("submit")||it.contains("apply")})
        val choices=TalentChoices()
        val offer=JobBookmark("discovery","fixture","A",null)
        for(status in listOf("SUBMITTED","SUBMITTING","PREPARED","USER_REVIEW")){
            val items=org.json.JSONArray().put(JSONObject().put("source","discovery").put("jobId","fixture").put("status",status))
            check(!choices.canAdd(offer,items))
            check(choices.canAdd(offer.copy(source="recruiter"),items))
        }
        check(choices.basket.isEmpty() && choices.favorites.isEmpty())
    }
    @Test fun watchConsent(){
        val fake=ReadOnly("talent",true)
        val session=JoblySession(fake)
        runBlocking{session.login("fixture","local")}
        ui.setContent{AlphaDesignTheme("dark",motion=false){
            TalentWatch(session,DeskLanguage(false),TalentRegion("countries",listOf("CM","SN"))){}
        }}
        val path="/jia/watch-subscriptions"
        ui.onNodeWithText("Préparer une veille").performClick()
        ui.waitUntil(10000){ui.onAllNodesWithText("Activer la veille").fetchSemanticsNodes().isNotEmpty()}
        ui.onNodeWithText("Activer la veille").performClick()
        ui.onNodeWithText("Annuler").performClick()
        check(fake.requests.count{it==path}==1)
        ui.onNodeWithText("Activer la veille").performClick()
        ui.onNodeWithText("Confirmer").performClick()
        ui.waitUntil(10000){ui.onAllNodesWithText("Veille activée").fetchSemanticsNodes().isNotEmpty()}
        check(fake.requests.count{it==path}==2)
    }
}
