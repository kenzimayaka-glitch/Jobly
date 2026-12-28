package com.jobly.android

import android.content.Context
import android.content.Intent
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.URL
import javax.net.ssl.HttpsURLConnection

internal class JoblyFailure(val status:Int):Exception()
internal fun JSONObject.field(name:String):String =
    if(isNull(name)) "" else optString(name).trim()
internal fun JSONObject.rows(name:String):List<JSONObject> {
    val array=getJSONArray(name)
    return List(array.length()){array.getJSONObject(it)}
}
internal fun JSONObject.strings(name:String):List<String> {
    val array=optJSONArray(name)?:JSONArray()
    return List(array.length()){array.optString(it)}.filter { it.isNotBlank() && it!="null" }
}
internal fun localId(value:String):String {
    require(value.matches(Regex("[A-Za-z0-9_-]{1,160}")))
    return value
}
internal const val PDF_LIMIT=3*1024*1024
internal fun checkCv(bytes:ByteArray){
    require(bytes.size in 6..PDF_LIMIT && String(bytes,0,5,Charsets.US_ASCII)=="%PDF-")
}
internal class PartnerKycUpload(
    val fields:Map<String,String>,
    val front:Pair<String,ByteArray>,
    val back:Pair<String,ByteArray>
){
    fun writeTo(connection:javax.net.ssl.HttpsURLConnection){
        require(front.second.isNotEmpty() && back.second.isNotEmpty() && !front.second.contentEquals(back.second))
        require(front.second.size<=2_097_152 && back.second.size<=2_097_152)
        val boundary="jobly-"+java.util.UUID.randomUUID()
        val text=fields.entries.joinToString(""){(name,value)->
            require(name.matches(Regex("[a-zA-Z]+")))
            "--$boundary\r\nContent-Disposition: form-data; name=\"$name\"\r\n\r\n$value\r\n"
        }
        fun header(name:String,mime:String):String{
            val suffix=when(mime){"image/jpeg"->"jpg";"image/png"->"png";"application/pdf"->"pdf";else->error("Format")}
            return "--$boundary\r\nContent-Disposition: form-data; name=\"$name\"; filename=\"$name.$suffix\"\r\nContent-Type: $mime\r\n\r\n"
        }
        val first=(text+header("identityFront",front.first)).toByteArray()
        val next=("\r\n"+header("identityBack",back.first)).toByteArray()
        val end="\r\n--$boundary--\r\n".toByteArray()
        connection.doOutput=true
        connection.setFixedLengthStreamingMode(first.size+front.second.size+next.size+back.second.size+end.size)
        connection.setRequestProperty("Content-Type","multipart/form-data; boundary=$boundary")
        connection.outputStream.use{it.write(first);it.write(front.second);it.write(next);it.write(back.second);it.write(end)}
    }
}

internal interface JoblyTransport {
    suspend fun submitKyc(form:PartnerKycUpload,bearer:String):JSONObject=error("KYC transport unavailable")
    suspend fun storePhoto(jpeg:ByteArray,bearer:String):JSONObject=error("No profile photo transport")
    suspend fun loadPhoto(link:java.net.URI):android.graphics.Bitmap=error("No signed photo transport")
    suspend fun recruiterPdf(job:String,reference:String,owner:String,bearer:String):ByteArray=error("No recruiter PDF transport")
    suspend fun extractCv(bytes:ByteArray,bearer:String):JSONObject=error("No CV import transport")
    suspend fun exportCv(payload:JSONObject,bearer:String):ByteArray=error("No CV export transport")
    suspend fun downloadOriginal(link:java.net.URI):ByteArray=error("No private CV transport")
    suspend fun upload(bytes:ByteArray,bearer:String):JSONObject=error("No upload transport")
    suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject
    suspend fun authenticated(path:String,method:String,body:JSONObject?,bearer:String,time:JoblyServerTime):JSONObject =
        request(path,method,body,bearer)
}

/** No redirect is followed by the transport. Only a validated Google consent URL can be handed to the system. */
internal object JoblyApi:JoblyTransport {
    override suspend fun submitKyc(form:PartnerKycUpload,bearer:String)=send("/partner/ba-onboarding","POST",null,bearer,null,kyc=form)
    override suspend fun storePhoto(jpeg:ByteArray,bearer:String)=send(PHOTO_API,"POST",null,bearer,null,photo=jpeg)
    override suspend fun loadPhoto(link:java.net.URI)=fetchDeskPhoto(link)
    override suspend fun recruiterPdf(job:String,reference:String,owner:String,bearer:String)=fetchRecruiterPdf(job,reference,owner,bearer)
    override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String)=send(path,method,body,bearer,null)
    override suspend fun authenticated(path:String,method:String,body:JSONObject?,bearer:String,time:JoblyServerTime):JSONObject {
        require(bearer.isNotBlank())
        return send(path,method,body,bearer,null,time=time)
    }
    override suspend fun upload(bytes:ByteArray,bearer:String)=send("/talent/cv/original","POST",null,bearer,bytes)
    override suspend fun extractCv(bytes:ByteArray,bearer:String)=send("/talent/cv/import","POST",null,bearer,bytes)
    override suspend fun exportCv(payload:JSONObject,bearer:String)=fetchDeskPdf(null,payload,bearer)
    override suspend fun downloadOriginal(link:java.net.URI)=fetchDeskPdf(link,null,"")
    private suspend fun send(path:String,method:String,body:JSONObject?,bearer:String,pdf:ByteArray?,photo:ByteArray?=null,kyc:PartnerKycUpload?=null,time:JoblyServerTime?=null)=withContext(Dispatchers.IO) {
        require(path.startsWith("/") && !path.contains("..") && !path.contains("//") && !path.contains('\\'))
        val target=URL(BuildConfig.JOBLY_BASE_URL+"/api"+path)
        require(target.protocol=="https" && target.userInfo==null)
        val sent=time?.tick()
        val c=target.openConnection() as HttpsURLConnection
        try{
            c.instanceFollowRedirects=false
            c.connectTimeout=12000
            c.readTimeout=if(path=="/admin/jia/chat" || path=="/talent/cv/import")65000 else 25000
            c.useCaches=false
            c.requestMethod=method
            if(path=="/subscription" && method=="POST"){
                val requestId=requireNotNull(body).getString("requestId")
                c.setRequestProperty("Idempotency-Key",java.util.UUID.fromString(requestId).toString())
            }
            if(path=="/partner/profile" && method=="PUT")c.setRequestProperty("x-jobly-native-payout","1")
            c.setRequestProperty("Accept","application/json")
            c.setRequestProperty("Cache-Control","no-store")
            c.setRequestProperty("Cookie","")
            if(bearer.isNotBlank())c.setRequestProperty("Authorization","Bearer "+bearer)
            if(path=="/recruiter/jobs")c.setRequestProperty("x-jobly-android-metrics","1")
            if(kyc!=null){
                check(path=="/partner/ba-onboarding" && method=="POST" && bearer.isNotBlank() && pdf==null && body==null && photo==null)
                kyc.writeTo(c)
            }else if(photo!=null){
                check(path==PHOTO_API && method=="POST" && bearer.isNotBlank() && pdf==null && body==null)
                val boundary="jobly-"+java.util.UUID.randomUUID()
                val form=deskPhotoForm(boundary,photo)
                try{
                    c.doOutput=true
                    c.setFixedLengthStreamingMode(form.size)
                    c.setRequestProperty("Content-Type","multipart/form-data; boundary="+boundary)
                    c.outputStream.use{it.write(form)}
                }finally{form.fill(0)}
            }else if(pdf!=null){
                checkCv(pdf)
                val boundary="jobly-"+java.util.UUID.randomUUID()
                val prefix=("--"+boundary+"\r\nContent-Disposition: form-data; name=\"file\"; filename=\"CV.pdf\"\r\nContent-Type: application/pdf\r\n\r\n").toByteArray()
                val suffix=("\r\n--"+boundary+"--\r\n").toByteArray()
                c.doOutput=true
                c.setFixedLengthStreamingMode(prefix.size+pdf.size+suffix.size)
                c.setRequestProperty("Content-Type","multipart/form-data; boundary="+boundary)
                c.outputStream.use{it.write(prefix);it.write(pdf);it.write(suffix)}
            }else if(body!=null){
                val data=body.toString().toByteArray()
                c.doOutput=true
                c.setFixedLengthStreamingMode(data.size)
                c.setRequestProperty("Content-Type","application/json")
                c.outputStream.use{it.write(data)}
            }
            val status=c.responseCode
            val received=time?.tick()
            if(path=="/talent/gmail/connect" && method=="GET" && status in setOf(302,303,307)){
                val consent=checkedGmailConsent(c.getHeaderField("Location").orEmpty())
                return@withContext JSONObject().put("consent",consent)
            }
            if(status !in 200..299 && !(path.startsWith("/jobs/") && method=="POST" && status in setOf(409,410,422,429)))throw JoblyFailure(status)
            val raw=(if(status>=400)c.errorStream else c.inputStream) ?: throw JoblyFailure(status)
            val value=raw.bufferedReader().use { stream->
                val out=StringBuilder()
                val buf=CharArray(8192)
                while(true){
                    val count=stream.read(buf)
                    if(count<0)break
                    require(out.length+count<=4_194_304)
                    out.append(buf,0,count)
                }
                JSONObject(out.toString())
            }
            if(status>=400 && value.field("state") !in setOf("CV_REQUIRED","CLOSED","EXISTING","STALE","QUOTA","CLASSIC"))throw JoblyFailure(status)
            if(status==200 && method=="GET" && bearer.isNotBlank() && time!=null &&
                sent!=null && received!=null && c.url.toExternalForm()==target.toExternalForm()){
                time.observe(sent,received,c.date,c.getHeaderField("Age"),
                    c.getHeaderField("Cache-Control"),c.getHeaderField("X-Vercel-Cache"))
            }
            value
        }finally{c.disconnect()}
    }
}

internal class JoblySession(private val transport:JoblyTransport=JoblyApi){
    internal var serverTime=JoblyServerTime { android.os.SystemClock.elapsedRealtime() }
        private set
    var pendingOffer:JSONObject?=null
    var pendingTalent:String?=null
    // Persist only unsent text. Never restore publication or CV consent.
    var recruiterDraft:Triple<String,String,String>?=null
    private var jobOperation=0L
    fun hasDraftStore()=offline!=null && role=="recruiter" && !institutionOnly
    suspend fun storeRecruiterDraft(value:Triple<String,String,String>?){
        check(role=="recruiter" && !institutionOnly && owner.isNotBlank())
        val storage=offline
        val order=++jobOperation
        val ticket=generation
        if(storage!=null)withContext(Dispatchers.IO){storage.writeJob(value,order)}
        check(ticket==generation && storage===offline)
        if(order==jobOperation)recruiterDraft=value
    }
    var eventDraft:String?=null
    private var eventOperation=0L
    fun hasEventStore()=offline!=null && !institutionOnly && role in setOf("talent","recruiter")
    suspend fun storeEventDraft(value:String?){
        check(!institutionOnly && owner.isNotBlank() && role in setOf("talent","recruiter"))
        val storage=offline
        val order=++eventOperation
        val ticket=generation
        if(storage!=null)withContext(Dispatchers.IO){storage.writeEvent(value,order)}
        check(ticket==generation && storage===offline)
        if(order==eventOperation)eventDraft=value
    }
    data class CoachNote(val fields:Map<String,String>,val response:String,val context:String,
                         val difficulty:String,val credits:String?)
    val coachNotes=mutableMapOf<Desk,CoachNote>()
    val listOffsets=mutableMapOf<Desk,Pair<Int,Int>>()
    internal var appliedPeopleSearch=""
    val positions=mutableMapOf<Desk,Triple<Int,String,String>>()
    var institutionOnly=false; private set
    var canBootstrap=false; private set
    val recent=mutableMapOf<Desk,Pair<Long,List<String>>>()
    private var bearer=""
    @Volatile private var generation=0L
    var role=""; private set
    var owner=""; private set
    var name=""; private set
    private var offline:DeskOffline?=null
    suspend fun restoreLists(context:android.content.Context){
        if(institutionOnly || owner.isBlank() || role.isBlank())return
        val ticket=generation
        val id=owner
        val scope=role
        val storage=withContext(Dispatchers.IO){
            runCatching{DeskOffline(context.applicationContext,id,scope)}.getOrNull()
        }?:return
        val lists=withContext(Dispatchers.IO){storage.load()}
        val draft=if(scope=="recruiter")withContext(Dispatchers.IO){runCatching{storage.loadJob()}.getOrNull()} else null
        val event=if(scope in setOf("talent","recruiter"))withContext(Dispatchers.IO){runCatching{storage.loadEvent()}.getOrNull()} else null
        check(generation==ticket)
        eventDraft=event
        recruiterDraft=draft
        offline=storage
        recent.putAll(lists)
    }
    suspend fun persistLists(){
        val storage=offline?:return
        val copy=recent.toMap()
        withContext(Dispatchers.IO){runCatching{storage.save(copy)}}
    }
    private val syncing=java.util.concurrent.atomic.AtomicBoolean()
    fun queuedReads()=offline?.pending().orEmpty()
    fun canDeferRead()=offline!=null && Desk.ALERTS in Desk.allowed(role)
    suspend fun deferRead(id:String,add:Boolean){
        val storage=checkNotNull(offline)
        val copy=recent.toMap()
        withContext(Dispatchers.IO){storage.queue(id,add,copy)}
    }
    suspend fun reconcileReads(){
        val storage=checkNotNull(offline)
        check(syncing.compareAndSet(false,true))
        try{
            val pending=storage.pending()
            if(pending.isEmpty())return
            val notifications=call("/notifications").rows("notifications").associateBy{it.field("id")}
            for(id in pending){
                check(offline===storage)
                val row=notifications[id]?:continue
                if(row.isNull("readAt")){
                    val receipt=call("/notifications","PATCH",JSONObject().put("id",id)).getJSONObject("notification")
                    check(receipt.field("id")==id && receipt.field("readAt").isNotBlank())
                }else check(row.field("readAt").isNotBlank())
                check(offline===storage)
                deferRead(id,false)
            }
        }finally{syncing.set(false)}
    }
    suspend fun forgetLists(){
        val storage=offline
        recruiterDraft=null
        eventDraft=null
        offline=null
        recent.clear()
        if(storage!=null)withContext(Dispatchers.IO+kotlinx.coroutines.NonCancellable){runCatching{storage.erase()}}
    }
    var termsReceipt:TermsReceipt?=null
        private set
    suspend fun loginWithTerms(username:String,password:String,scope:String,accepted:TermsReceipt){
        require(accepted.revision==TermsReceipt.revision(accepted.language=="en"))
        login(username,password,scope)
        termsReceipt=accepted
    }
    fun close(){incomplete=null;googlePending=false;keepGoogle=false;googleEmail="";serverTime=JoblyServerTime { android.os.SystemClock.elapsedRealtime() };termsReceipt=null;eventDraft=null;recruiterDraft=null;coachNotes.clear();offline=null;pendingOffer=null;pendingTalent=null;positions.clear();listOffsets.clear();appliedPeopleSearch="";institutionOnly=false;canBootstrap=false;recent.clear();generation++;bearer="";role="";owner="";name=""}
    private var incomplete:JSONObject?=null
    private var keepGoogle=false
    var googlePending=false
        private set
    var googleEmail=""
        private set
    fun acceptTerms(receipt:TermsReceipt) {
        require(receipt.revision==TermsReceipt.revision(receipt.language=="en"))
        termsReceipt=receipt
    }
    suspend fun login(username:String,password:String,scope:String=""){
        close()
        authenticatePassword(null,username,password,scope,false)
    }
    suspend fun passwordLogin(context:Context,login:String,pass:String,access:String,rememberMe:Boolean) {
        close()
        JoblyGoogle.cancel(context)
        JoblyCredentials.clear(context,JoblyCredentials.REFRESH)
        authenticatePassword(context,login,pass,access,rememberMe)
    }
    private suspend fun authenticatePassword(context:Context?,username:String,password:String,scope:String,remember:Boolean) {
        val input=username.trim()
        val extended='@' in input || remember
        require(password.isNotEmpty() && (NativeLoginContract.validIdentifier(input) ||
            ('@' in input && input.length in 3..254 && input.none { it.isWhitespace() || it.isISOControl() })))
        val ticket=generation
        val endpoint=if(extended)"/auth/android-login" else "/auth/username/login"
        val reply=transport.request(endpoint,"POST",JSONObject().put("username",input).put("password",password),"")
        authorize(ticket,reply,scope,context,remember)
    }
    private suspend fun auth(body:JSONObject,access:String="")=
        transport.request("/auth/android-session","POST",body,access)

    suspend fun restoreRemembered(context:Context):Boolean {
        if(role.isNotEmpty() || JoblyGoogle.callbackReady || googlePending || incomplete!=null)return false
        val ticket=generation
        val saved=JoblyCredentials.read(context,JoblyCredentials.REFRESH)?:return false
        try {
            val reply=auth(JSONObject().put("action","refresh").put("refresh_token",saved.getString("refresh")))
            authorize(ticket,reply,saved.getString("role"),context,true,saved.getString("owner"))
            return true
        } catch(e:kotlinx.coroutines.CancellationException) { throw e }
        catch(e:Exception) {
            if(ticket==generation && e is JoblyFailure && e.status in setOf(400,401,403))
                JoblyCredentials.clear(context,JoblyCredentials.REFRESH)
            return false
        }
    }
    suspend fun logout(context:Context) {
        val previous=bearer
        close()
        JoblyCredentials.clear(context,JoblyCredentials.REFRESH)
        JoblyGoogle.cancel(context)
        if(previous.isNotBlank()) kotlinx.coroutines.withTimeoutOrNull(3000L) {
            try { auth(JSONObject().put("action","logout"),previous) }
            catch(e:kotlinx.coroutines.CancellationException){throw e}
            catch(_:Exception){ /* local key and credentials have already been removed */ }
        }
    }
    fun cancelGoogle(context:Context) {
        if(googlePending || incomplete!=null)close()
        JoblyGoogle.cancel(context)
    }
    suspend fun startGoogle(context:Context,access:String,rememberMe:Boolean) {
        val target=prepareGoogle(context,access,rememberMe)
        try {
            val intent=Intent(Intent.ACTION_VIEW,target).addCategory(Intent.CATEGORY_BROWSABLE)
            if(context !is android.app.Activity)intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(intent)
        } catch(e:Exception) {cancelGoogle(context);throw e}
    }
    internal suspend fun prepareGoogle(context:Context,access:String,rememberMe:Boolean):android.net.Uri {
        require(access in setOf("","talent","recruiter"))
        close()
        JoblyCredentials.clear(context,JoblyCredentials.REFRESH)
        JoblyGoogle.cancel(context)
        val ticket=generation
        val verifier=JoblyGoogle.nonce()
        val state=JoblyGoogle.nonce()
        val challenge=JoblyGoogle.challenge(verifier)
        val reply=auth(JSONObject().put("action","start").put("state",state).put("challenge",challenge))
        val url=JoblyGoogle.checkedUrl(reply.getString("url"),state,challenge)
        check(ticket==generation)
        JoblyGoogle.prepare(context,state,verifier,access,rememberMe)
        googlePending=true
        return url
    }
    suspend fun finishGoogle(context:Context):Boolean {
        check(role.isBlank())
        val ticket=generation
        googlePending=false
        val pending=JoblyGoogle.consume(context)
        val result=auth(JSONObject().put("action","exchange").put("code",pending.getString("code"))
            .put("verifier",pending.getString("verifier")))
        check(ticket==generation)
        val token=result.getString("access_token")
        require(token.isNotBlank() && token.none{it.isWhitespace()})
        val identity=transport.request("/auth/android-google","POST",JSONObject(),token)
        check(ticket==generation)
        val remember=pending.getBoolean("remember")
        if(identity.getBoolean("needsSetup")) {
            val verified=identity.getString("email").trim()
            require('@' in verified && verified.length<=254)
            googleEmail=verified
            incomplete=result
            keepGoogle=remember
            return false
        }
        authorize(ticket,result,pending.getString("scope"),context,remember)
        return true
    }
    suspend fun completeGoogle(context:Context,payload:JSONObject) {
        val ticket=generation
        val result=checkNotNull(incomplete)
        require(payload.opt("privacyAccepted")==true)
        require(payload.getString("email").trim().equals(googleEmail,true))
        val body=JSONObject().put("email",googleEmail).put("privacyAccepted",true)
        for(field in listOf("firstName","lastName","phone","country","username")){
            val value=payload.getString(field).trim()
            require(value.isNotBlank())
            body.put(field,value)
        }
        val reply=transport.request("/auth/complete-signup","POST",body,result.getString("access_token"))
        check(generation==ticket && reply.opt("ok")==true)
        authorize(ticket,result,"",context,keepGoogle)
        incomplete=null
        keepGoogle=false
        googleEmail=""
    }
    private suspend fun authorize(ticket:Long,reply:JSONObject,scope:String,context:Context?,remember:Boolean,previousOwner:String?=null){
        val access=reply.getString("access_token")
        require(access.isNotBlank() && access.none { it.isWhitespace() })
        check(generation==ticket)
        val loginTime=JoblyServerTime { android.os.SystemClock.elapsedRealtime() }
        val response=transport.authenticated("/me","GET",null,access,loginTime)
        val me=response.getJSONObject("user")
        val next=me.field("role").lowercase(java.util.Locale.ROOT)
        if(next !in setOf("talent","recruiter","admin","partner"))throw JoblyFailure(403)
        val uid=localId(me.getString("authUserId"))
        check(generation==ticket)
        when(scope){
            "partner","talent","recruiter"->if(next!=scope)throw JoblyFailure(403)
            "institution"->{
                if(Desk.INSTITUTE !in Desk.allowed(next))throw JoblyFailure(403)
                val membership=transport.request(Desk.INSTITUTE.api,"GET",null,access)
                if((membership.optJSONArray("institutions")?.length()?:0)<1)throw JoblyFailure(403)
            }
            ""->Unit
            else->throw JoblyFailure(403)
        }
        check(generation==ticket)
        if(previousOwner!=null && uid!=previousOwner)throw JoblyFailure(403)
        val privileged=response.optJSONObject("capabilities")?.let{it.optBoolean("canBootstrap")||it.optBoolean("canSwitchAdmin")}==true
        val canPersist=!privileged && scope!="institution" && next in setOf("talent","recruiter")
        if(previousOwner!=null && !canPersist)throw JoblyFailure(403)
        if(remember && context!=null && canPersist) {
            val token=reply.getString("refresh_token")
            require(token.length in 1..4096 && token.none{it.isWhitespace()})
            JoblyCredentials.write(context,JoblyCredentials.REFRESH,JSONObject()
                .put("refresh",token).put("owner",uid).put("role",next))
        }
        institutionOnly=scope=="institution"
        canBootstrap=response.optJSONObject("capabilities")?.optBoolean("canBootstrap")==true
        serverTime=loginTime
        owner=uid
        name=me.field("firstName").ifBlank{me.field("displayName")}
        role=next
        bearer=access
    }
    suspend fun submitKyc(resolver:android.content.ContentResolver,front:android.net.Uri,back:android.net.Uri,fields:Map<String,String>){
        val ticket=generation
        check(role=="partner" && bearer.isNotBlank())
        val token=bearer
        withContext(Dispatchers.IO){
            fun read(uri:android.net.Uri):Pair<String,ByteArray>{
                require(uri.scheme=="content")
                val mime=requireNotNull(resolver.getType(uri))
                require(mime in listOf("image/jpeg","image/png","application/pdf"))
                val buffer=ByteArray(2_097_153)
                try{
                    var size=0
                    requireNotNull(resolver.openInputStream(uri)).use{input->
                        while(size<buffer.size){
                            val count=input.read(buffer,size,buffer.size-size)
                            if(count<0)break
                            require(count>0)
                            size+=count
                        }
                    }
                    require(size in 1..2_097_152)
                    return mime to buffer.copyOf(size)
                }finally{buffer.fill(0)}
            }
            val a=read(front)
            try{
                val b=read(back)
                try{
                    check(ticket==generation)
                    val reply=transport.submitKyc(PartnerKycUpload(fields,a,b),token)
                    check(ticket==generation && reply.getJSONObject("kyc").field("status")=="SUBMITTED")
                }finally{b.second.fill(0)}
            }finally{a.second.fill(0)}
        }
    }
    suspend fun call(path:String,method:String="GET",body:JSONObject?=null):JSONObject {
        check(bearer.isNotEmpty())
        val ticket=generation
        val value=transport.authenticated(path,method,body,bearer,serverTime)
        check(generation==ticket)
        return value
    }
    fun photoTicket():Long{
        check(role=="talent" && !institutionOnly && owner.isNotBlank() && bearer.isNotBlank())
        return generation
    }
    suspend fun profilePhoto(ticket:Long):DeskPhoto{
        check(ticket==photoTicket())
        val reply=call(PHOTO_API)
        check(ticket==photoTicket())
        val link=deskPhotoLink(reply,owner)
        val image=link?.let{transport.loadPhoto(it)}
        check(ticket==photoTicket())
        return DeskPhoto(image,reply.opt("visibility")=="PUBLIC",reply.opt("legacy")==true)
    }
    suspend fun savePrivatePhoto(ticket:Long,jpeg:ByteArray,consent:Boolean){
        require(consent && NativeProfilePhoto.valid(jpeg))
        check(ticket==photoTicket())
        val copy=jpeg.copyOf()
        val result=try{transport.storePhoto(copy,bearer)}finally{copy.fill(0)}
        checkPrivatePhoto(ticket,result)
    }
    suspend fun hideProfilePhoto(ticket:Long){
        check(ticket==photoTicket())
        val result=call(PHOTO_API,"PATCH",JSONObject().put("visibility","PRIVATE"))
        checkPrivatePhoto(ticket,result)
    }
    private suspend fun checkPrivatePhoto(ticket:Long,result:JSONObject){
        check(ticket==photoTicket() && result.opt("visibility")=="PRIVATE")
        val expected=checkNotNull(deskPhotoLink(result,owner))
        val current=call(PHOTO_API)
        check(ticket==photoTicket() && current.opt("visibility")=="PRIVATE")
        check(deskPhotoLink(current,owner)?.rawPath==expected.rawPath)
    }
    suspend fun gmailConsent():String{
        require(role=="talent" && !institutionOnly)
        return checkedGmailConsent(call("/talent/gmail/connect").getString("consent"))
    }
    suspend fun disconnectGmail(){
        require(role=="talent" && !institutionOnly)
        check(call("/talent/gmail/status","DELETE").opt("connected")==false)
        check(call("/talent/gmail/status").opt("connected")==false)
    }
    suspend fun extractDraft(pdf:ByteArray):Map<String,String>{
        require(role=="talent" && !institutionOnly && bearer.isNotBlank())
        checkCv(pdf)
        val ticket=generation
        val result=transport.extractCv(pdf,bearer)
        check(ticket==generation && result.opt("ok")==true && result.optJSONObject("originalCv")?.opt("stored")==false)
        return extractedDeskCv(result.getJSONObject("cv"))
    }
    suspend fun exportDraft(fields:Map<String,String>,service:String,paymentId:String=""):ByteArray{
        require(role=="talent" && !institutionOnly && bearer.isNotBlank())
        val ticket=generation
        val payload=deskCvPayload(fields,service,paymentId)
        return checkedDocument(ticket,transport.exportCv(payload,bearer))
    }
    suspend fun originalDocument():ByteArray{
        require(role=="talent" && !institutionOnly && bearer.isNotBlank())
        val ticket=generation
        val reply=call("/talent/cv/original")
        check(reply.opt("ok")==true && reply.optInt("expiresIn") in 1..60)
        val link=privateOriginalLink(reply.getString("url"),owner)
        return checkedDocument(ticket,transport.downloadOriginal(link))
    }
    fun reportGeneration(admin:Boolean):Long{
        check(role==(if(admin)"admin" else "partner") && !institutionOnly && bearer.isNotBlank())
        return generation
    }
    suspend fun executiveReport(ticket:Long):ByteArray{
        check(ticket==reportGeneration(true))
        return checkedDocument(ticket,downloadExecutiveReport(bearer))
    }
    fun recruiterTicket():Long {
        check(role=="recruiter" && !institutionOnly && owner.isNotBlank() && bearer.isNotBlank())
        return generation
    }
    suspend fun recruiterDocument(row:JSONObject,ticket:Long):ByteArray{
        check(ticket==recruiterTicket())
        val (job,reference)=requireNotNull(recruiterAttachment(row))
        return checkedDocument(ticket,transport.recruiterPdf(job,reference,localId(owner),bearer))
    }
    private fun checkedDocument(ticket:Long,bytes:ByteArray):ByteArray{
        try {
            check(ticket==generation)
            checkCv(bytes)
            return bytes
        } catch(e:Exception){bytes.fill(0);throw e}
    }
    suspend fun uploadCv(pdf:ByteArray){
        check(role=="talent" && bearer.isNotBlank())
        checkCv(pdf)
        val ticket=generation
        val result=transport.upload(pdf,bearer)
        check(ticket==generation && result.getBoolean("ok") && result.getBoolean("stored") && result.field("fileName").isNotBlank())
    }
    suspend fun internalOffer(id:String,action:String,ready:JSONObject?=null):JSONObject {
        require(role=="talent")
        val body=JSONObject().put("owner",owner).put("source","recruiter").put("action",action)
        when(action){
            "prepare" -> Unit
            "render" -> body.put("rendered",true).put("revision",requireNotNull(ready).getString("revision"))
            "apply" -> {
                require(ready!=null && ready.field("state")=="READY" && ready.field("file").isNotBlank())
                require(ready.field("offerId")==id && ready.field("version").isNotBlank() && ready.field("revision").isNotBlank())
                body.put("consent",true).put("revision",ready.getString("revision")).put("version",ready.getString("version"))
            }
            else -> error("Unsupported action")
        }
        val reply=call("/jobs/"+localId(id),"POST",body)
        if(reply.field("state")=="RECEIVED")require(reply.field("reference").isNotBlank() && reply.field("submittedAt").isNotBlank())
        return reply.put("offerId",id)
    }
}
