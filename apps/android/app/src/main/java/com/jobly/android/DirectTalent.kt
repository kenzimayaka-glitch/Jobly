package com.jobly.android

import android.graphics.BitmapFactory
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.runtime.*
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.testTag
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import kotlin.math.roundToInt
import java.net.URI
import javax.net.ssl.HttpsURLConnection

internal fun ownerPortrait(raw:String,owner:String):URI{
    val uri=URI(raw)
    val storage=if(BuildConfig.JOBLY_PRODUCTION_ORIGIN)"mpoyaegtwtmhookdzqdy.supabase.co" else "ofqqrryamslxoqkklraw.supabase.co"
    require(uri.scheme=="https" && uri.host==storage && uri.port==-1 && uri.rawUserInfo==null && uri.rawFragment==null)
    require(uri.rawQuery?.matches(Regex("token=[A-Za-z0-9_.-]+"))==true)
    val path=uri.rawPath
    require(path.startsWith("/storage/v1/object/sign/profile-photos-private/"+localId(owner)+"/"))
    require(path.substringAfterLast('/').matches(Regex("[A-Fa-f0-9-]{36}[.](jpg|png|webp)([.]hero[.]png)?")))
    require(path.count{it=='/'}==7)
    return uri
}

// Match localSubject's foreground and background thresholds without modifying a pixel.
internal fun usablePortraitMask(image:android.graphics.Bitmap):Boolean{
    if(!image.hasAlpha() || image.width*image.height !in 1..1000000)return false
    val line=IntArray(image.width)
    val size=image.width*image.height
    var solid=0
    var clear=0
    for(y in 0 until image.height){
        image.getPixels(line,0,image.width,0,y,image.width,1)
        for(pixel in line){
            val alpha=pixel ushr 24
            if(alpha==0)clear++ else if(alpha==255)solid++
        }
        if(solid*16>=size && clear*40>=size)return true
    }
    return false
}

private suspend fun portrait(raw:String,owner:String):ImageBitmap?=withContext(Dispatchers.IO){
    if(raw.isBlank())return@withContext null
    val connection=ownerPortrait(raw,owner).toURL().openConnection() as HttpsURLConnection
    try{
        connection.instanceFollowRedirects=false
        connection.useCaches=false
        connection.setRequestProperty("Cookie","")
        connection.connectTimeout=5000
        connection.readTimeout=8000
        if(connection.responseCode!=200)return@withContext null
        val out=java.io.ByteArrayOutputStream()
        connection.inputStream.use{stream->
            val buffer=ByteArray(8192)
            while(true){
                val count=stream.read(buffer)
                if(count<0)break
                require(out.size()+count<=(if(raw.substringBefore('?').endsWith(".hero.png"))10 else 5)*1024*1024)
                out.write(buffer,0,count)
            }
        }
        val bytes=out.toByteArray()
        val options=BitmapFactory.Options().apply{inSampleSize=1;inJustDecodeBounds=true}
        BitmapFactory.decodeByteArray(bytes,0,bytes.size,options)
        require(options.outWidth in 1..8192 && options.outHeight in 1..8192)
        options.inJustDecodeBounds=false
        while(maxOf(options.outWidth,options.outHeight)/options.inSampleSize>900)options.inSampleSize*=2
        BitmapFactory.decodeByteArray(bytes,0,bytes.size,options)?.asImageBitmap()
    }finally{connection.disconnect()}
}

// /applications also includes private drafts and items still being reviewed.
// Only the server counter knows which dossiers have actually been sent.
internal fun talentSentCount(data:JSONObject):Int? {
    val value=data.optJSONObject("counters")?.opt("envoyees") as? Number ?: return null
    val count=value.toInt()
    return count.takeIf{it>=0 && it.toDouble()==value.toDouble()}
}

// Match the nine checks and rounding used by app/dashboard/page.tsx.
// This is profile completion, distinct from career readiness.
internal fun talentProfileCompletion(data:JSONObject):Int? {
    val user=data.optJSONObject("user")?:return null
    val profile=data.optJSONObject("profile")?:return null
    val skills=data.optJSONArray("skills")?:return null
    val experiences=data.optJSONArray("experiences")?:return null
    val education=data.optJSONArray("education")?:return null
    fun present(row:JSONObject,key:String)=!(row.opt(key) as? String).isNullOrEmpty()
    val checks=listOf(
        present(user,"displayName"),present(profile,"headline"),
        present(profile,"summary"),present(profile,"location"),
        (profile.optJSONArray("targetRoles")?.length()?:0)>0,
        (profile.optJSONArray("preferredSectors")?.length()?:0)>0,
        (0 until skills.length()).any{!(skills.optJSONObject(it)?.opt("name") as? String).isNullOrBlank()},
        experiences.length()>0,education.length()>0
    )
    return (100.0*checks.count{it}/checks.size).roundToInt()
}

@Composable internal fun DirectTalent(session:JoblySession,t:DeskLanguage,routes:List<Desk>,open:(Desk)->Unit,
    showAll:()->Unit,switch:()->Unit,expired:()->Unit){
    val feed=LocalJobFeed.current
    val focus=LocalFocusManager.current
    var model by remember(session){mutableStateOf(NativeTalentHomeData(firstName=session.name,loading=true,portraitLoading=true))}
    var attempt by remember(session){mutableIntStateOf(0)}
    val bonusScope=rememberCoroutineScope()
    var dismissing by remember(session){mutableStateOf(false)}
    LaunchedEffect(session,session.owner){
        if(session.role=="talent" && !session.institutionOnly){
            try{
                val ticket=session.photoTicket()
                val receipt=session.call("/talent/ai-bonus")
                val granted=receipt.optInt("granted",-1)
                val left=receipt.optInt("remaining",-1)
                if(session.photoTicket()==ticket && receipt.opt("firstDashboardVisit")==true && granted>0 && left in 0..granted){
                    model=model.copy(welcomeBonus=t.talentText("Crédits J’IA de bienvenue","J’IA welcome credits","رصيد ترحيبي من J’IA")+" · "+granted+
                        "\n"+t.talentText("Solde du bonus","Bonus balance","الرصيد المتبقي")+" · "+left)
                }
            }catch(e:CancellationException){throw e}
            catch(e:Exception){if((e as? JoblyFailure)?.status==401)expired()}
        }
    }
    LaunchedEffect(session,attempt){
        suspend fun read(page:Desk):JSONObject?=try{session.readDesk(page)}
        catch(e:CancellationException){throw e}
        catch(e:Exception){if(e is JoblyFailure && e.status==401)expired();null}
        launch{
            val jobs=read(Desk.JOBS)
            val recommendations=jobs?.takeIf{it.optJSONArray("jobs")!=null}?.rows("jobs")?.mapNotNull{row->
                val item=NativeTalentOffer(row.field("id"),row.field("source"),row.field("title"),
                    row.optJSONObject("company")?.field("name").orEmpty().ifBlank{row.field("companyName")},row.field("location"),
                    row.optInt("matchPercent",-1).takeIf{it in 0..100})
                item.takeIf{it.title.isNotBlank() && NativeTalentHomeContract.offerRoute(it)!=null}
            }?.take(3)
            model=model.copy(loading=false,offers=jobs?.optInt("totalAvailable",-1)?.takeIf{it>=0},recommendations=recommendations)
        }
        launch{
            val count=read(Desk.FILES)?.let(::talentSentCount)
            model=model.copy(applications=count)
        }
        launch{
            model=model.copy(portraitLoading=true,portraitFailed=false)
            val profile=read(Desk.PROFILE)?:run{model=model.copy(portraitLoading=false,portraitFailed=true);return@launch}
            model=model.copy(completion=talentProfileCompletion(profile))
            val user=profile.optJSONObject("user")?:run{model=model.copy(portraitLoading=false,portraitFailed=true);return@launch}
            if(user.optBoolean("profilePhotoLegacy")){
                model=model.copy(portrait=null,cutout=false,portraitLoading=false,portraitFailed=false)
                return@launch
            }
            var fallback:ImageBitmap?=null
            for(name in listOf("heroPhotoUrl","profilePhotoUrl")){
                val image=try{portrait(user.field(name),session.owner)}catch(e:CancellationException){throw e}catch(_:Exception){null}?:fallback
                if(image!=null){
                    val hero=withContext(Dispatchers.Default){usablePortraitMask(image.asAndroidBitmap())}
                    if(!hero && name=="heroPhotoUrl" && user.field("profilePhotoUrl").isNotBlank()){
                        fallback=image
                        continue
                    }
                    val masked=if(hero)null else try{withContext(Dispatchers.IO){
                        localSubject(image.asAndroidBitmap())?.takeIf(::usablePortraitMask)
                    }}
                        catch(e:CancellationException){throw e}catch(_:Exception){null}catch(_:LinkageError){null}
                    model=model.copy(portrait=masked?.asImageBitmap()?:image,cutout=hero||masked!=null,portraitLoading=false,portraitFailed=false)
                    return@launch
                }
            }
            model=model.copy(portrait=null,cutout=false,portraitLoading=false,portraitFailed=
                user.optBoolean("profilePhotoUnavailable") || listOf("heroPhotoUrl","profilePhotoUrl").any{user.field(it).isNotBlank()})
        }
    }
    fun browseJobs(query:String){
        // An explicit home search or the Explore action starts from the full catalogue.
        focus.clearFocus(force=true)
        feed.term=query.trim()
        session.positions.remove(Desk.JOBS)
        session.listOffsets.remove(Desk.JOBS)
        open(Desk.JOBS)
    }
    NativeTalentHomeScreen(model,when{t.arabic->"ar";t.english->"en";else->"fr"},onNavigate={route->
        when{
            route=="/ecosystem?mode=switcher"->switch()
            route=="/jobs?focus=match"->open(Desk.MATCH)
            route.startsWith("/jobs/")->{
                val parsed=parseJobLink(BuildConfig.JOBLY_BASE_URL+route,BuildConfig.JOBLY_BASE_URL)
                session.pendingOffer=JSONObject().put("id",parsed.first).put("source",parsed.second)
                open(Desk.JOBS)
            }
            else->routes.find{it.route==route}?.let(open)?:showAll()
        }
    },onSearch=::browseJobs,onExplore={browseJobs("")},onDismissBonus={
        if(!dismissing && model.welcomeBonus!=null){
            dismissing=true
            bonusScope.launch{
                try{
                    check(session.call("/talent/ai-bonus","POST",JSONObject()).opt("ok")==true)
                    model=model.copy(welcomeBonus=null)
                }catch(e:CancellationException){throw e}
                catch(e:Exception){
                    if((e as? JoblyFailure)?.status==401)expired()
                    else model=model.copy(welcomeBonus=t.talentText("Fermeture non confirmée. Réessayez.","Dismissal not confirmed. Try again.","تعذر تأكيد الإغلاق. حاول مجددًا."))
                }finally{dismissing=false}
            }
        }
    },onRetry={model=model.copy(loading=true);attempt++},
    modifier=Modifier.safeDrawingPadding().imePadding().clipToBounds().testTag("native-talent-direct"),onClose=showAll,
    motion=android.os.Build.VERSION.SDK_INT>=26 && android.animation.ValueAnimator.areAnimatorsEnabled())
}
