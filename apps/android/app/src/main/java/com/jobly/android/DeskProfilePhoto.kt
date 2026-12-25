package com.jobly.android

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.toggleable
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.URI
import javax.net.ssl.HttpsURLConnection

internal const val PHOTO_API="/auth/profile-photo"
internal class DeskPhoto(val image:Bitmap?,val published:Boolean,val legacy:Boolean)

// No account selector, original filename, consent to publication or other form fields.
internal fun deskPhotoForm(boundary:String,jpeg:ByteArray):ByteArray {
    require(NativeProfilePhoto.valid(jpeg))
    val bounds=BitmapFactory.Options().apply{inJustDecodeBounds=true}
    BitmapFactory.decodeByteArray(jpeg,0,jpeg.size,bounds)
    require(bounds.outMimeType=="image/jpeg" && bounds.outWidth in 1..512 && bounds.outWidth==bounds.outHeight)
    val header=("--"+boundary+"\r\nContent-Disposition: form-data; name=\"photo\"; filename=\"profile.jpg\"\r\nContent-Type: image/jpeg\r\n\r\n").toByteArray()
    val end=("\r\n--"+boundary+"--\r\n").toByteArray()
    return ByteArray(header.size+jpeg.size+end.size).also {
        header.copyInto(it)
        jpeg.copyInto(it,header.size)
        end.copyInto(it,header.size+jpeg.size)
    }
}

// Only allow a short-lived URL for a normalized object belonging to this account.
// Legacy objects are never fetched by the app and can be replaced privately.
internal fun deskPhotoLink(reply:JSONObject,owner:String):URI? {
    check(reply.opt("ok")==true && reply.opt("hasPhoto") is Boolean && reply.opt("legacy") is Boolean)
    check(reply.opt("visibility")=="PRIVATE" || reply.opt("visibility")=="PUBLIC")
    if(reply.opt("legacy")==true || reply.opt("hasPhoto")==false){
        check(reply.opt("visibility")=="PRIVATE")
        return null
    }
    val host=if(BuildConfig.JOBLY_PRODUCTION_ORIGIN)"mpoyaegtwtmhookdzqdy.supabase.co" else "ofqqrryamslxoqkklraw.supabase.co"
    val raw=reply.getString("url")
    require(raw.length<=4096)
    val link=URI(raw)
    require(link.scheme=="https" && link.host==host && link.rawAuthority==host && link.rawFragment==null)
    val prefix="/storage/v1/object/sign/profile-photos-private/"+localId(owner)+"/"
    require(link.rawPath.startsWith(prefix))
    require(link.rawPath.removePrefix(prefix).matches(Regex("(?i)[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}[.](jpg|png|webp)")))
    require(link.rawQuery?.matches(Regex("token=[A-Za-z0-9_.-]+"))==true)
    return link
}

internal suspend fun fetchDeskPhoto(link:URI):Bitmap=withContext(Dispatchers.IO){
    val c=link.toURL().openConnection() as HttpsURLConnection
    try{
        c.instanceFollowRedirects=false
        c.useCaches=false
        c.connectTimeout=12000
        c.readTimeout=20000
        c.setRequestProperty("Cache-Control","no-store")
        c.setRequestProperty("Cookie","")
        check(c.responseCode==200)
        val mime=when(link.path.substringAfterLast('.')){
            "jpg"->"image/jpeg"
            "png"->"image/png"
            "webp"->"image/webp"
            else->error("Unsupported photo")
        }
        check(c.contentType?.substringBefore(';')?.trim()==mime)
        val limit=5*1024*1024
        require(c.contentLength==-1 || c.contentLength in 1..limit)
        val data=ByteArray(limit+1)
        try{
            var size=0
            c.inputStream.use{input->
                while(true){
                    val n=input.read(data,size,data.size-size)
                    if(n<0)break
                    require(n>0 && n<=limit-size)
                    size+=n
                }
            }
            val options=BitmapFactory.Options().apply{inJustDecodeBounds=true}
            BitmapFactory.decodeByteArray(data,0,size,options)
            require(options.outMimeType==mime && options.outWidth in 1..1600 && options.outHeight in 1..1600)
            options.inJustDecodeBounds=false
            options.inSampleSize=1
            while(maxOf(options.outWidth,options.outHeight)/options.inSampleSize>512){
                options.inSampleSize*=2
            }
            checkNotNull(BitmapFactory.decodeByteArray(data,0,size,options))
        }finally{data.fill(0)}
    }finally{c.disconnect()}
}

@Composable internal fun PrivatePhotoConsent(t:DeskLanguage,busy:Boolean,save:(Boolean)->Unit){
    var consent by remember{mutableStateOf(false)}
    Row(Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("photo-consent")
        .toggleable(consent,enabled=!busy,role=Role.Checkbox,onValueChange={consent=it}),
        verticalAlignment=Alignment.CenterVertically){
        Checkbox(checked=consent,onCheckedChange=null,enabled=!busy)
        Spacer(Modifier.width(10.dp))
        Text(t("J’accepte que Jobly enregistre cette photo sur mon compte en mode privé.",
            "I agree to Jobly saving this photo privately on my account."))
    }
    Button(enabled=!busy && consent,modifier=Modifier.testTag("photo-save"),onClick={
        if(consent && !busy){
            consent=false
            save(true)
        }
    }){Text(t("Enregistrer en privé","Save privately"))}
}

@Composable internal fun DeskProfilePhoto(session:JoblySession,t:DeskLanguage,busy:Boolean,expired:()->Unit){
    if(session.role!="talent" || session.institutionOnly || session.owner.isBlank())return
    val ticket=session.photoTicket()
    key(session,ticket){
        var expanded by remember{mutableStateOf(false)}
        if(!expanded)OutlinedButton(enabled=!busy,modifier=Modifier.testTag("profile-photo"),onClick={expanded=true}){
            Text(t("Photo de profil · facultative","Profile photo · optional"))
        }
        if(!expanded)return@key
        val scope=rememberCoroutineScope()
        var current by remember{mutableStateOf<DeskPhoto?>(null)}
        var draft by remember{mutableStateOf<ByteArray?>(null)}
        var working by remember{mutableStateOf(false)}
        var reading by remember{mutableStateOf(true)}
        var saving by remember{mutableStateOf(false)}
        var retry by remember{mutableIntStateOf(0)}
        var saved by remember{mutableStateOf(false)}
        var failed by remember{mutableStateOf(false)}
        val pending=draft
        DisposableEffect(pending){onDispose{pending?.fill(0)}}
        fun failure(e:Exception){
            if(e is JoblyFailure && e.status==401)expired() else failed=true
        }
        LaunchedEffect(retry){
            reading=true
            failed=false
            try{current=session.profilePhoto(ticket)}
            catch(e:CancellationException){throw e}
            catch(e:Exception){failure(e)}
            finally{reading=false}
        }
        fun update(change:suspend ()->DeskPhoto){
            if(working || busy || saving || reading)return
            saving=true
            failed=false
            saved=false
            scope.launch{
                try{
                    current=change()
                    draft=null
                    saved=true
                }catch(e:CancellationException){throw e}
                catch(e:Exception){current=null;failure(e)}
                finally{saving=false}
            }
        }
        Column(verticalArrangement=Arrangement.spacedBy(10.dp)){
            Text(t("Votre nouvelle photo remplacera la précédente et restera privée, même si votre profil est visible.",
                "Your new photo will replace the previous one and stay private, even if your profile is visible."))
            if(reading || saving || working)LinearProgressIndicator(Modifier.fillMaxWidth())
            if(failed){
                Text(t("État de la photo non confirmé. Vérifiez avant de réessayer.",
                    "Photo status unconfirmed. Check before trying again."),
                    Modifier.semantics{liveRegion=LiveRegionMode.Polite},color=MaterialTheme.colorScheme.error)
                TextButton(enabled=!busy && !saving && !reading,onClick={retry++}){Text(t("Vérifier ma photo","Check my photo"))}
            }
            if(saved)Text(t("Photo enregistrée en privé.","Photo saved privately."),
                Modifier.testTag("photo-saved").semantics{liveRegion=LiveRegionMode.Polite})
            val photo=current
            if(photo!=null){
                Text(when{
                    photo.published->t("Photo actuelle publique","Current photo is public")
                    photo.legacy->t("Ancienne photo privée","Legacy private photo")
                    photo.image!=null->t("Photo actuelle privée","Current photo is private")
                    else->t("Aucune photo enregistrée","No photo saved")
                })
                photo.image?.let{Image(it.asImageBitmap(),t("Photo de profil enregistrée","Saved profile photo"),Modifier.size(104.dp))}
                if(photo.published && pending==null){
                    TextButton(enabled=!busy && !saving && !working,onClick={update{
                        session.hideProfilePhoto(ticket)
                        DeskPhoto(photo.image,false,false)
                    }}){Text(t("Rendre ma photo privée","Make my photo private"))}
                }
                NativeProfilePhotoPicker(ticket.toString(),pending,busy || saving,
                    {draft=it;saved=false},{working=it},t)
                if(pending!=null)key(pending){
                    PrivatePhotoConsent(t,busy || working || saving){consent->
                        update{
                            session.savePrivatePhoto(ticket,pending,consent)
                            DeskPhoto(checkNotNull(BitmapFactory.decodeByteArray(pending,0,pending.size)),false,false)
                        }
                    }
                }
            }
            TextButton(enabled=!busy && !working && !saving,onClick={expanded=false}){
                Text(t("Fermer","Close"))
            }
        }
    }
}
