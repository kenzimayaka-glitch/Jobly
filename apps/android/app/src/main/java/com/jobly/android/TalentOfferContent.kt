package com.jobly.android

import android.graphics.BitmapFactory
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.URI
import javax.net.ssl.HttpsURLConnection

private val breaks=Regex("(?i)<(?:br\\s*/?|/p|/div|/li|/h[1-6])>")
private val tags=Regex("</?[A-Za-z][^<>]{0,2048}>")
private val offerPrefix=Regex("(?i)^(?:offre d['’]emploi|avis de recrutement|recrutement)\\s*[:：–-]\\s*")
private val invisible=Regex("[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F\\u200B\\u202A-\\u202E\\u2066-\\u2069]")
private val spaces=Regex("[\\p{Zs}\\t]+")
private val urls=Regex("(?i)^https?://\\S+$")

internal fun offerText(value:String):String {
    val plain=value.replace(breaks,"\n").replace(tags," ").replace(invisible,"")
    return plain.replace("&nbsp;"," ").replace("&#39;","’").replace("&#x27;","’").replace("&apos;","’")
        .replace("&quot;","\"").replace("&amp;","&").replace("&lt;","<").replace("&gt;",">")
        .lineSequence().map{it.replace(spaces," ").trim()}.filter{it.isNotEmpty()}.joinToString("\n")
}
private fun JSONObject.offerString(name:String)=(opt(name) as? String)?.let(::offerText).orEmpty()
private fun JSONObject.firstText(vararg names:String)=names.firstNotNullOfOrNull{key->
    offerString(key).takeIf{it.isNotBlank()}
}.orEmpty()

internal fun offerHeadline(info:JSONObject,row:JSONObject):String {
    return sequenceOf(info.offerString("displayTitle"),info.offerString("title"),row.offerString("title"))
        .map{it.lineSequence().firstOrNull().orEmpty().trimStart('•','|','–','-',' ').replace(offerPrefix,"").trim()}
        .firstOrNull{it.isNotBlank() && !urls.matches(it) && !it.startsWith("{") && !it.startsWith("[")}.orEmpty()
}

internal fun offerSource(raw:String):URI?=runCatching{
    require(raw.length<=4096)
    val uri=URI(raw.trim())
    val host=checkNotNull(uri.host).lowercase()
    require(uri.scheme.equals("https",true) && uri.rawUserInfo==null && uri.port in listOf(-1,443))
    require(host.matches(Regex("([a-z0-9-]+\\.)+[a-z]{2,63}")) && !host.endsWith(".local"))
    uri
}.getOrNull()

// Only a logo URL declared on the company record and served as a first-party image.
// No provider lookup, no inferred domains, redirects or session credentials.
private suspend fun offerLogo(raw:String)=withContext(Dispatchers.IO){
    val origin=URI(BuildConfig.JOBLY_BASE_URL)
    val uri=runCatching{origin.resolve(raw)}.getOrNull()?:return@withContext null
    if(raw.isBlank() || uri.scheme!="https" || uri.host!=origin.host || uri.port!=origin.port ||
        uri.rawUserInfo!=null || uri.rawQuery!=null || uri.rawFragment!=null ||
        !uri.rawPath.orEmpty().matches(Regex("/(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-]+\\.(png|webp|jpe?g)",RegexOption.IGNORE_CASE)) ||
        uri.path.startsWith("/api/"))return@withContext null
    try{
        val c=uri.toURL().openConnection() as HttpsURLConnection
        try{
            c.instanceFollowRedirects=false
            c.connectTimeout=3000
            c.readTimeout=4000
            c.useCaches=false
            if(c.responseCode!=200 || c.contentType.orEmpty().substringBefore(";") !in setOf("image/png","image/webp","image/jpeg"))
                return@withContext null
            val bytes=ByteArray(524289)
            var used=0
            c.inputStream.use{stream->
                while(used<bytes.size){
                    val n=stream.read(bytes,used,bytes.size-used)
                    if(n<=0)break
                    used+=n
                }
            }
            if(used<=0 || used==bytes.size)return@withContext null
            val bounds=BitmapFactory.Options().apply{inJustDecodeBounds=true}
            BitmapFactory.decodeByteArray(bytes,0,used,bounds)
            if(bounds.outWidth !in 1..2048 || bounds.outHeight !in 1..2048)return@withContext null
            BitmapFactory.decodeByteArray(bytes,0,used,BitmapFactory.Options().apply{
                inSampleSize=(maxOf(bounds.outWidth,bounds.outHeight)/160).coerceAtLeast(1)
            })?.asImageBitmap()
        } finally {c.disconnect()}
    } catch(_:java.io.IOException){null}
}

internal fun offerParts(info:JSONObject,title:String):Map<String,List<String>> {
    val source=info.optJSONObject("detailSections")
    val canonical=info.optJSONObject("normalizedContent")
    val nested=canonical?.optJSONObject("sections")
    val seen=mutableSetOf(title.lowercase())
    val output=linkedMapOf<String,List<String>>()
    for(section in listOf("missions","profile","education","experience","skills","qualities","benefits","application","description")){
        val aliases=if(section=="education")listOf("education","formation") else listOf(section)
        val lines=aliases.flatMap{key->
            listOfNotNull(source,nested,canonical).firstNotNullOfOrNull{record->
                val values=record.optJSONArray(key)
                val parts=if(values==null)listOfNotNull(record.opt(key) as? String)
                    else (0 until values.length()).mapNotNull{values.opt(it) as? String}
                parts.filter{it.isNotBlank()}.takeIf{it.isNotEmpty()}
            }.orEmpty()
        }.flatMap{offerText(it).lines()}.map{it.removePrefix("•").trim()}.filter{it.isNotBlank() && seen.add(it.lowercase())}
        if(lines.isNotEmpty())output[section]=lines
    }
    if("description" !in output){
        val fallback=info.offerString("description").lines().filter{it.isNotBlank() && !urls.matches(it) && seen.add(it.lowercase())}
        if(fallback.isNotEmpty())return linkedMapOf("description" to fallback)+output
    }
    val intro=output.remove("description")
    return if(intro==null)output else linkedMapOf("description" to intro)+output
}

internal fun offerMode(raw:String,t:DeskLanguage)=when(raw.trim().uppercase()){
    "NO","ONSITE","ON_SITE"->t.talentText("Sur site","On site","في مقر العمل")
    "YES","REMOTE"->t.talentText("À distance","Remote","عن بُعد")
    "PARTIAL","HYBRID"->t.talentText("Hybride","Hybrid","هجين")
    "","UNKNOWN","UNSPECIFIED","NULL"->""
    else->offerText(raw)
}

private fun offerLabel(key:String,t:DeskLanguage)=when(key){
    "description"->t.talentText("Le poste","About the role","عن الوظيفة")
    "missions"->t.talentText("Missions","Responsibilities","المهام")
    "profile"->t.talentText("Profil recherché","Candidate profile","الملف المطلوب")
    "education"->t.talentText("Formation","Education","المؤهلات الدراسية")
    "experience"->t.talentText("Expérience","Experience","الخبرة")
    "skills"->t.talentText("Compétences","Skills","المهارات")
    "qualities"->t.talentText("Qualités","Personal qualities","الصفات الشخصية")
    "benefits"->t.talentText("Avantages","Benefits","المزايا")
    else->t.talentText("Comment postuler","How to apply","كيفية التقديم")
}

internal fun offerSalary(info:JSONObject,t:DeskLanguage):String{
    info.offerString("salary").takeIf{it.isNotBlank()}?.let{return it}
    fun amount(key:String)=info.field(key).toBigDecimalOrNull()?.takeIf{it.signum()>0 && it.precision()<24 && it.scale() in -12..10}
    val low=amount("salaryMin")
    val high=amount("salaryMax")
    val salary=when{
        low!=null && high!=null && low<high->low.toPlainString()+" – "+high.toPlainString()
        low!=null && high!=null && low.compareTo(high)==0->low.toPlainString()
        low!=null && high==null->t.talentText("À partir de ","From ","من ")+low.toPlainString()
        high!=null && low==null->t.talentText("Jusqu’à ","Up to ","حتى ")+high.toPlainString()
        else->return ""
    }
    return (salary+" "+info.offerString("salaryCurrency")).trim()
}

@Composable private fun OfferFact(name:String,value:String){
    if(value.isBlank())return
    Column(Modifier.fillMaxWidth().semantics(mergeDescendants=true){},verticalArrangement=Arrangement.spacedBy(2.dp)){
        Text(name,style=MaterialTheme.typography.labelLarge,color=MaterialTheme.colorScheme.onSurfaceVariant)
        Text(value,style=MaterialTheme.typography.bodyLarge,fontWeight=FontWeight.Medium)
    }
}

@Composable internal fun TalentOfferContent(info:JSONObject,row:JSONObject,t:DeskLanguage,source:String,expired:Boolean,blocked:Boolean=expired,canVisit:()->Boolean){
    val title=remember(info,row){offerHeadline(info,row)}
    val org=info.optJSONObject("company")
    val company=info.firstText("displayCompanyName","companyName").ifBlank{org?.offerString("name").orEmpty()}
    val logo=org?.field("logoUrl").orEmpty()
    val bitmap by produceState<androidx.compose.ui.graphics.ImageBitmap?>(null,logo){
        value=if(logo.isBlank())null else offerLogo(logo)
    }
    val target=remember(info){offerSource(info.field("sourceUrl"))?:offerSource(info.offerString("description"))}
    val origin=info.firstText("sourcePlatform","source").takeUnless{it.lowercase() in setOf("recruiter","discovery") || urls.matches(it)}
        .orEmpty().ifBlank{target?.host?:if(source=="recruiter")"Jobly" else ""}
    val sections=remember(info,title){offerParts(info,title)}
    val label=title.ifBlank{t.talentText("Offre d’emploi","Job opening","فرصة عمل")}
    val summary=listOf(info.offerString("location"),info.firstText("contractType","contract"),offerMode(info.offerString("remoteMode"),t))
        .filter{it.isNotBlank()}.distinct().joinToString(" · ")
    Column(Modifier.fillMaxWidth().testTag("talent-offer-content"),verticalArrangement=Arrangement.spacedBy(14.dp)){
        if(company.isNotBlank() || bitmap!=null)Row(verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(12.dp)){
            bitmap?.let{Image(it,null,Modifier.size(48.dp),contentScale=ContentScale.Fit)}
            if(company.isNotBlank())Text(company,style=MaterialTheme.typography.titleMedium)
        }
        TalentFeature(label,summary)
        if(expired)Text(t.talentText("Offre expirée","Expired job","انتهت صلاحية العرض"),
            color=MaterialTheme.colorScheme.error,style=MaterialTheme.typography.titleMedium,modifier=Modifier.semantics{liveRegion=LiveRegionMode.Polite})
        OfferFact(t.talentText("Rémunération","Salary","الراتب"),offerSalary(info,t))
        val published=info.firstText("publishedAt","sourcePublishedAt","createdAt")
        if(published.isNotBlank())OfferFact(if(info.optBoolean("publicationDateEstimated"))t.talentText("Publication estimée","Estimated publication","تاريخ نشر تقديري")
            else t.talentText("Publication","Published","تاريخ النشر"),deskLocalDate(published,t,showTime=false))
        val deadline=info.field("deadline")
        if(deadline.isNotBlank())OfferFact(t.talentText("Date limite de candidature","Application deadline","آخر موعد للتقديم"),deskLocalDate(deadline,t))
        info.field("expirationAt").takeIf{it.isNotBlank() && it!=deadline}?.let{
            OfferFact(t.talentText("Fin de visibilité sur Jobly","Listed on Jobly until","نهاية العرض على Jobly"),deskLocalDate(it,t))
        }
        info.field("minExperienceYears").toIntOrNull()?.takeIf{it>=0}?.let{
            OfferFact(t.talentText("Expérience minimale (années)","Minimum experience (years)","الحد الأدنى للخبرة (سنوات)"),it.toString())
        }
        OfferFact(t.talentText("Source","Source","المصدر"),origin)
        if(target!=null)SourceVisit(target,t,blocked,canVisit)
        if(sections.isEmpty())Text(t.talentText("Le descriptif du poste n’est pas disponible sur Jobly.","No description is available on Jobly.","وصف الوظيفة غير متاح على Jobly."))
        sections.entries.forEachIndexed{index,(key,lines)->
            androidx.compose.runtime.key(key){
                val headingLabel=offerLabel(key,t)
                var expanded by remember(info){mutableStateOf(index==0 || key=="missions")}
                HorizontalDivider(color=MaterialTheme.colorScheme.onSurface.copy(alpha=.15f))
                Row(Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("offer-section-"+key)
                    .clickable(role=Role.Button){expanded=!expanded}
                    .semantics{
                        heading()
                        stateDescription=if(expanded)t.talentText("Développé","Expanded","مفتوح") else t.talentText("Réduit","Collapsed","مغلق")
                    },verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(10.dp)){
                    Text(headingLabel,style=MaterialTheme.typography.titleMedium,modifier=Modifier.weight(1f))
                    Text(if(expanded)"−" else "+",style=MaterialTheme.typography.titleLarge,color=MaterialTheme.colorScheme.primary,modifier=Modifier.clearAndSetSemantics{})
                }
                if(expanded)SelectionContainer{
                    Column(verticalArrangement=Arrangement.spacedBy(8.dp)){
                        lines.forEach{line->Text(if(lines.size>1 && key!="description")"• "+line else line,style=MaterialTheme.typography.bodyLarge)}
                    }
                }
            }
        }
    }
}

@Composable private fun SourceVisit(target:URI,t:DeskLanguage,blocked:Boolean,canVisit:()->Boolean){

            val handler=LocalUriHandler.current
            var failed by remember(target){mutableStateOf(false)}
            var consent by remember(target){mutableStateOf(false)}
            OutlinedButton(enabled=!blocked,onClick={consent=true},modifier=Modifier.testTag("offer-source")){
                Text(t.talentText("Consulter sur ","View on ","عرض على ")+target.host)
            }
            if(consent)AlertDialog(
                onDismissRequest={consent=false},
                title={Text(t.talentText("Ouvrir le site externe ?","Open external site?","فتح الموقع الخارجي؟"))},
                text={Text(target.host+"\n"+t.talentText("Le site s’ouvre dans votre navigateur. Aucun dossier ne sera envoyé par Jobly.","Opens in your browser. Jobly will not send an application.","سيُفتح الرابط في متصفحك دون إرسال طلب من Jobly."))},
                confirmButton={TextButton(enabled=!blocked,onClick={
                    consent=false
                    failed=runCatching{check(canVisit());handler.openUri(target.toASCIIString())}.isFailure
                }){Text(t.talentText("Ouvrir","Open","فتح"))}},
                dismissButton={TextButton(onClick={consent=false}){Text(t.talentText("Annuler","Cancel","إلغاء"))}}
            )
            if(failed)Text(t.talentText("Lien indisponible.","Link unavailable.","الرابط غير متاح."),color=MaterialTheme.colorScheme.error)
        }

private val remoteMarkets="AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG ER ET GA GH GM GN GQ GW KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RW SC SD SL SN SO SS ST SZ TD TG TN TZ UG ZA ZM ZW".split(" ").toSet()
internal fun remoteMarketMatches(local:String,job:JSONObject)=local in remoteMarkets && local==job.field("countryCode")
@Composable internal fun RemoteOfferCard(session:JoblySession,t:DeskLanguage,job:JSONObject){
    if(session.role!="talent" || session.institutionOnly || job.field("countryCode") !in remoteMarkets ||
        job.field("sourcePlatform")!="Himalayas" || job.optBoolean("applicationReady",true))return
    val language=if(t.arabic)"ar" else if(t.english)"en" else "fr"
    val country=java.util.Locale("",job.field("countryCode")).getDisplayCountry(java.util.Locale(language))
    val href=job.field("sourceUrl")
    if(!Regex("""https://himalayas\.app/companies/[\w-]+/jobs/[\w-]+(?:\?utm_source=api)?""").matches(href))return
    val link=offerSource(href)?:return
    val end=minOf(joblyDeadline(job.field("validUntil"))?:return,joblyDeadline(job.field("deadline"))?:return)
    if(session.deadlineClosed(end,t))return
    var show by remember(job,session.owner){mutableStateOf(false)}
    androidx.activity.compose.BackHandler(enabled=show){show=false}
    OutlinedCard(Modifier.fillMaxWidth().testTag("cm-remote")){
        Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Text(t.talentText("Télétravail","Remote work","عمل عن بُعد")+" · "+country,
                style=MaterialTheme.typography.labelLarge,modifier=Modifier.semantics{heading()})
            if(!show){
                Text(offerHeadline(job,job),style=MaterialTheme.typography.titleLarge)
                Text(job.field("companyName"),style=MaterialTheme.typography.bodyLarge)
                SourceVisit(link,t,false){session.serverTime.before(end)}
            }
            TextButton(onClick={show=!show},modifier=Modifier.testTag("cm-detail").semantics{
                stateDescription=if(show)t.talentText("Développé","Expanded","مفتوح") else t.talentText("Réduit","Collapsed","مغلق")
            }){
                Text(if(show)t.talentText("Réduire la fiche","Collapse details","طي التفاصيل")
                    else t.talentText("Voir le poste","View role","عرض الوظيفة"))
            }
            if(show)TalentOfferContent(job,job,t,"discovery",false){session.serverTime.before(end)}
        }
    }
}


/** Feed excerpts are separate from local vacancies, scores and applications. */
internal fun partnerLink(local:String,x:JSONObject):URI? {
    if(!remoteMarketMatches(local,x) || x.field("sourcePlatform")!="RemoWork" ||
        x.field("remoteMode")!="REMOTE" || x.optBoolean("applicationReady",true) ||
        !x.field("sourceKey").matches(Regex("[0-9a-f]{64}")) ||
        x.field("title").isBlank() || x.field("description").isBlank())return null
    val href=x.field("sourceUrl")
    if(!Regex("""https://remowork\.life/jobs/[A-Za-z0-9_-]{1,128}(?:/[A-Za-z0-9_%-]{1,360})?/?(?:\?[A-Za-z0-9_=&%-]{1,200})?""").matches(href) ||
        Regex("""(?i)%(?![0-9a-f]{2})|%(?:2f|5c|0d|0a|2e|00|25)""").containsMatchIn(href))return null
    return offerSource(href)
}
@Composable internal fun PartnerFeed(session:JoblySession,t:DeskLanguage,local:String,rows:org.json.JSONArray){
    if(session.role!="talent" || session.institutionOnly || local !in remoteMarkets)return
    val offers=remember(rows,local,session.owner){
        (0 until minOf(rows.length(),100)).mapNotNull{i->
            val record=rows.optJSONObject(i)?:return@mapNotNull null
            val uri=partnerLink(local,record)?:return@mapNotNull null
            val end=joblyDeadline(record.field("validUntil"))?:return@mapNotNull null
            Triple(record,uri,end)
        }.distinctBy{it.first.field("sourceKey")}
    }
    if(offers.isEmpty())return
    var open by remember(rows,local,session.owner){mutableStateOf(false)}
    var detail by remember(rows,local,session.owner){mutableStateOf(false)}
    var pos by remember(rows,local,session.owner){mutableIntStateOf(0)}
    val (record,link,end)=offers[pos]
    if(session.deadlineClosed(end,t))return
    androidx.activity.compose.BackHandler(enabled=open){if(detail)detail=false else open=false}
    val country=java.util.Locale("",local).getDisplayCountry(java.util.Locale(if(t.arabic)"ar" else if(t.english)"en" else "fr"))
    OutlinedCard(Modifier.fillMaxWidth().testTag("partner-feed")){
        Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Text("RemoWork · "+country,style=MaterialTheme.typography.labelLarge,modifier=Modifier.semantics{heading()})
            TextButton(onClick={open=!open;detail=false},modifier=Modifier.testTag("partner-open").semantics{
                stateDescription=if(open)t.talentText("Développé","Expanded","مفتوح") else t.talentText("Réduit","Collapsed","مغلق")
            }){
                Text(if(open)t.talentText("Masquer les offres à distance","Hide remote listings","إخفاء الوظائف عن بُعد")
                     else t.talentText("Explorer le télétravail","Explore remote work","استكشاف العمل عن بُعد")+" · "+offers.size)
            }
            if(open){
                Text(offerText(record.field("title")),style=MaterialTheme.typography.titleLarge,
                    modifier=Modifier.testTag("partner-title").semantics{liveRegion=LiveRegionMode.Polite})
                if(detail){
                    Text(offerText(record.field("description")),modifier=Modifier.testTag("partner-description"))
                    SourceVisit(link,t,false){session.role=="talent" && !session.institutionOnly && session.serverTime.before(end)}
                }
                TextButton(onClick={detail=!detail},modifier=Modifier.testTag("partner-detail")){
                    Text(if(detail)t.talentText("Réduire la fiche","Collapse details","طي التفاصيل")
                        else t.talentText("Voir le poste","View role","عرض الوظيفة"))
                }
                if(offers.size>1){
                    Text((pos+1).toString()+" / "+offers.size)
                    Row(Modifier.fillMaxWidth()){
                        TextButton(enabled=pos>0,onClick={detail=false;pos--},modifier=Modifier.weight(1f).testTag("partner-prev")){
                            Text(t.talentText("Précédent","Previous","السابق"))}
                        TextButton(enabled=pos<offers.lastIndex,onClick={detail=false;pos++},modifier=Modifier.weight(1f).testTag("partner-next")){
                            Text(t.talentText("Suivant","Next","التالي"))}
                    }
                }
            }
        }
    }
}
