package com.jobly.android

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.net.URI
import java.text.Normalizer
import java.util.Locale

internal fun referralFrom(value:String,origin:String):String{
    if(value.isBlank())return ""
    if(value.matches(Regex("[A-Za-z0-9_-]{1,128}")))return value
    val url=URI(value)
    val base=URI(origin)
    require(url.scheme=="https" && url.host!=null && url.host.equals(base.host,true) && url.port==base.port)
    require(url.rawUserInfo==null && url.rawFragment==null && url.rawPath=="/join")
    return requireNotNull(Regex("ref=([A-Za-z0-9_-]{1,128})").matchEntire(url.rawQuery.orEmpty())).groupValues[1]
}

/** Accept only a first-party, single-purpose verification link. No redirection or bearer import. */
internal fun proofFromLink(raw:String,recovery:Boolean,base:String=BuildConfig.JOBLY_BASE_URL):String?=runCatching{
    val url=URI(raw.trim())
    val origin=URI(base)
    require(url.scheme=="https"&&url.host!=null&&url.host.equals(origin.host,true)&&url.port==origin.port)
    require(url.rawUserInfo==null&&url.rawFragment==null)
    require(url.rawPath==if(recovery)"/auth/reset-password" else "/auth/callback")
    val parts=url.rawQuery.split("&")
    require(parts.size==2)
    val purpose=parts.single{it.startsWith("type=")}.substringAfter("=")
    require(if(recovery)purpose=="recovery" else purpose in listOf("signup","email"))
    val hash=parts.single{it.startsWith("token_hash=")}.substringAfter("=")
    require(hash.matches(Regex("[a-fA-F0-9]{32,128}")))
    hash
}.getOrNull()

// Match normalizeRecoveryEmail in lib/recovery-policy.ts, including the
// length limit. Never send a truncated version of a pasted email address.
internal fun signupEmail(raw:String):String?{
    val email=raw.trim().lowercase(Locale.ROOT)
    return email.takeIf{it.length<=254 && it.none{ch->ch.isWhitespace() || ch.isISOControl()} &&
        it.matches(Regex("[^@]+@[^@]+[.][^@]+"))}
}

/** Same rules as canonicalJoblyIdentifier, for new registrations only. */
internal fun signupIdentifier(raw:String):String? {
    val name=Normalizer.normalize(raw.trim(),Normalizer.Form.NFKC).uppercase(Locale.ROOT)
    return name.takeIf{it.length in 5..40 && it.matches(Regex("JB-[A-Z0-9]+(?:-[A-Z0-9]+)*"))}
}

internal class Enrolment(private val transport:JoblyTransport=JoblyApi){
    private var email=""
    private var token=""
    private var generation=0
    private data class Receipt(val userId:String,val username:String,val company:String,val phone:String)
    private var receipt:Receipt?=null
    val awaitingReadback get()=receipt!=null
    fun clear(){generation++;email="";token="";receipt=null}
    suspend fun start(address:String){
        clear()
        val ticket=generation
        val normalized=requireNotNull(signupEmail(address))
        val reply=transport.request("/auth/android-signup","POST",JSONObject().put("action","start").put("email",normalized),"")
        check(ticket==generation && reply.opt("requested")==true)
        email=normalized
    }
    suspend fun confirm(otp:String,password:String,referral:String,accepted:Boolean){
        check(email.isNotEmpty() && token.isEmpty())
        val hash=proofFromLink(otp,false)
        require(accepted && (hash!=null || otp.matches(Regex("[0-9]{6,10}"))) && NativeRecoveryContract.password(password) && password.isNotBlank())
        val ticket=generation
        val code=referralFrom(referral.trim(),BuildConfig.JOBLY_BASE_URL)
        val payload=JSONObject().put("action","confirm").put("email",email).put(if(hash!=null)"tokenHash" else "code",hash?:otp)
            .put("password",password).put("referral",code).put("privacyAccepted",true)
        val access=transport.request("/auth/android-signup","POST",payload,"").getString("access_token")
        check(ticket==generation && access.isNotBlank() && access.none{it.isWhitespace()})
        token=access
    }
    suspend fun submitProfile(fields:Map<String,String>):String{
        check(token.isNotBlank() && !awaitingReadback)
        val ticket=generation
        val name=requireNotNull(signupIdentifier(fields["username"].orEmpty()))
        val reply=transport.request("/auth/username/check?username=$name","GET",null,token)
        check(ticket==generation)
        if(reply.opt("available")!=true){
            if(reply.opt("available")==false && reply.field("reason")=="taken")throw JoblyFailure(409)
            throw JoblyFailure(503)
        }
        return complete(fields)
    }
    suspend fun complete(fields:Map<String,String>):String{
        check(token.isNotBlank() && !awaitingReadback)
        val ticket=generation
        val name=requireNotNull(signupIdentifier(fields["username"].orEmpty()))
        val body=JSONObject().put("email",email).put("privacyAccepted",true).put("username",name)
        for(key in listOf("firstName","lastName","phone","country")){
            val value=fields[key].orEmpty().trim()
            require(value.isNotBlank())
            body.put(key,value)
        }
        val ack=transport.request("/auth/complete-signup","POST",body,token)
        check(ticket==generation && ack.opt("ok")==true)
        val id=(ack.opt("userId") as? String)?.trim().orEmpty()
        check(id.isNotEmpty() && signupIdentifier(ack.field("username"))==name)
        receipt=Receipt(id,name,fields["companyName"].orEmpty().trim(),fields["phone"].orEmpty().trim())
        return verifyProfile()
    }
    /** Acknowledged writes are never replayed while checking the identity. */
    suspend fun verifyProfile():String{
        val pending=checkNotNull(receipt)
        val ticket=generation
        val identity=transport.request("/auth/identity-status","GET",null,token)
        check(ticket==generation && identity.opt("userId")==pending.userId &&
            identity.opt("hasUsername")==true && identity.opt("needsSetup")==false)
        if(pending.company.isNotBlank()){
            val result=transport.request("/recruiter/profile","PUT",JSONObject().put("companyName",pending.company).put("phone",pending.phone),token)
            check(ticket==generation && result.getJSONObject("profile").field("companyName")==pending.company)
        }
        clear()
        return pending.username
    }
}

@Composable internal fun JoinJobly(t:DeskLanguage,transport:JoblyTransport=JoblyApi,initialReferral:String="",profile:String="talent",
    language:((String)->Unit)?=null,google:JoblySession?=null,onGoogleReady:suspend (TermsReceipt)->Unit={},close:()->Unit){
    val enrollment=remember(transport){Enrolment(transport)}
    val scope=rememberCoroutineScope()
    val focus=androidx.compose.ui.platform.LocalFocusManager.current
    val keyboard=androidx.compose.ui.platform.LocalSoftwareKeyboardController.current
    val finishInput=KeyboardActions(onDone={focus.clearFocus(force=true);keyboard?.hide()})
    val context=androidx.compose.ui.platform.LocalContext.current
    val lang=if(t.arabic)"ar" else if(t.english)"en" else "fr"
    fun l(fr:String,en:String,ar:String)=authLabel(lang,fr,en,ar)
    var email by remember{mutableStateOf(google?.googleEmail.orEmpty())}
    var referral by remember{mutableStateOf(initialReferral)}
    var otp by remember{mutableStateOf("")}
    var password by remember{mutableStateOf("")}
    var confirmation by remember{mutableStateOf("")}
    var consent by remember{mutableStateOf(false)}
    var agreement by remember(enrollment,email,lang){mutableStateOf<TermsReceipt?>(null)}
    var stage by remember{mutableIntStateOf(0)}
    var busy by remember{mutableStateOf(false)}
    var issue by remember{mutableStateOf("")}
    var account by remember{mutableStateOf("")}
    val fields=remember{mutableStateMapOf<String,String>()}
    var document by remember{mutableStateOf("")}
    DisposableEffect(enrollment){onDispose{enrollment.clear()}}
    BackHandler{if(document.isNotEmpty())document="" else if(!busy)close()}
    if(document.isNotEmpty()){NativePublicPage(document,{document=""},Modifier.fillMaxSize(),t.english);return}
    fun runTask(block:suspend ()->Unit){
        if(busy)return
        focus.clearFocus(force=true)
        busy=true;issue=""
        scope.launch{
            try{block()}
            catch(e:CancellationException){throw e}
            catch(e:Exception){issue=if(enrollment.awaitingReadback){
                if(e is JoblyFailure && e.status in setOf(401,403))t.error(e)
                else t("Vérification indisponible. Réessayez sans renvoyer votre profil.",
                    "Verification unavailable. Try again without resubmitting your profile.")
            }else when(e){
                is IllegalArgumentException->t("Vérifiez les champs et le lien de parrainage.","Check your entries and referral link.")
                is JoblyFailure->when {
                    stage==2 && e.status==409->t("Identifiant indisponible. Essayez un autre identifiant.","Username unavailable. Try another username.")
                    e.status==409->t(
                        "Si vous avez déjà défini un mot de passe, demandez un nouveau code et saisissez ce même mot de passe. Si le compte est finalisé, revenez à la connexion.",
                        "If you already chose a password, request a new code and use that same password. If setup is complete, return to sign in.")
                    else->t.error(e)
                }
                else->t("Enregistrement non confirmé.","Could not confirm registration.")
            }}finally{busy=false}
        }
    }
    if(stage==0){
        EntrySheet(lang,{language?.invoke(it)},signup=true){
            Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically){
                Text(l("Créer un compte","Create account","إنشاء حساب"),Modifier.weight(1f).semantics{heading()},
                    style=MaterialTheme.typography.titleLarge)
                Text(if(profile=="recruiter")l("Recruteur","Recruiter","مسؤول توظيف") else l("Talent","Talent","موهبة"),
                    style=MaterialTheme.typography.labelMedium)
            }
            val labels=linkedMapOf("lastName" to l("Nom","Last name","اسم العائلة"),
                "firstName" to l("Prénom","First name","الاسم الأول"),"phone" to l("Contact","Phone number","رقم الهاتف"))
            val item:@Composable (String,Modifier)->Unit={key,field->
                val label=labels.getValue(key)
                OutlinedTextField(fields[key].orEmpty(),{if(it.length<=100){fields[key]=it;issue=""}},
                    field.keepFieldVisible().testTag("native-signup-"+key),
                    singleLine=true,label={Text(label)},shape=androidx.compose.foundation.shape.RoundedCornerShape(14.dp),
                    keyboardOptions=KeyboardOptions(keyboardType=if(key=="phone")KeyboardType.Phone else KeyboardType.Text,
                        imeAction=ImeAction.Next))
            }
            val validEmail=signupEmail(email)!=null
            val address:@Composable (Modifier)->Unit={field->
            OutlinedTextField(email,{email=it;issue="";consent=false},field.keepFieldVisible().testTag("native-signup-email"),
                readOnly=google!=null,label={Text(l("Adresse mail","Email address","البريد الإلكتروني"))},singleLine=true,
                shape=androidx.compose.foundation.shape.RoundedCornerShape(14.dp),
                keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Email,imeAction=ImeAction.Done),keyboardActions=finishInput,
                isError=email.isNotBlank() && !validEmail)
            }
            if(LocalEntryWide.current){
                Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(8.dp)){
                    item("lastName",Modifier.weight(1f));item("firstName",Modifier.weight(1f))
                }
                Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(8.dp)){
                    item("phone",Modifier.weight(1f));address(Modifier.weight(1f))
                }
            }else{
                for(key in labels.keys)item(key,Modifier.fillMaxWidth())
                address(Modifier.fillMaxWidth())
            }
            TextButton(onClick={document="/legal/terms"},modifier=Modifier.fillMaxWidth().testTag("terms-document")){
                Text(l("En continuant, j’accepte les conditions générales d’utilisation","By continuing, I accept the terms of use",
                    "بالمتابعة، أوافق على شروط الاستخدام (بالفرنسية)"),textDecoration=androidx.compose.ui.text.style.TextDecoration.Underline)
            }
            val valid=labels.keys.all{!fields[it].isNullOrBlank()} &&
                fields["phone"].orEmpty().filterNot{it in " -()"}.matches(Regex("[+]?[0-9]{6,15}"))
            if(issue.isNotEmpty())Text(issue,Modifier.semantics{liveRegion=LiveRegionMode.Polite},color=MaterialTheme.colorScheme.error)
            EntryButton(l("Continuer","Continue","متابعة"),"join-continue",true,false,authAccent(profile!="recruiter")){
                if(valid&&validEmail){
                    focus.clearFocus(force=true);keyboard?.hide()
                    agreement=TermsReceipt.accepted(t.english);stage=-1
                }else issue=l("Vérifiez le nom, le prénom, le numéro et l’adresse mail.","Check your name, phone and email.","تحقق من الاسم والهاتف والبريد الإلكتروني.")
            }
        }
        return
    }
    IdentityPanel(t,stage,enabled=!busy,openDocument={ document=it }){
        TextButton(enabled=!busy,onClick=close,modifier=Modifier.testTag("native-signup-close")){Text(t("Retour à la connexion","Back to sign in"))}
        Text(when(stage){1->t("Vérifiez votre e-mail","Verify your email");2->t("Votre profil","Your profile");3->t("Compte créé","Account created");4->t("Vérification du profil","Profile check");else->l("Confidentialité","Privacy","الخصوصية")},Modifier.semantics{heading()},style=MaterialTheme.typography.headlineSmall)
        if(stage in 1..2)Text(t("Étape ${stage+1} sur 3","Step ${stage+1} of 3"),style=MaterialTheme.typography.labelMedium,color=MaterialTheme.colorScheme.primary)
        if(stage in 1..2)LinearProgressIndicator(progress={(stage+1)/3f},modifier=Modifier.fillMaxWidth())
        if(issue.isNotBlank())Text(issue,Modifier.semantics{liveRegion=LiveRegionMode.Polite},color=MaterialTheme.colorScheme.error)
        if(busy)LinearProgressIndicator()
        when(stage){
            -1->{
                Text(email)
                if(google==null) OutlinedTextField(referral,{referral=it.trim().take(512)},Modifier.fillMaxWidth().keepFieldVisible().testTag("native-signup-referral"),singleLine=true,keyboardOptions=KeyboardOptions(imeAction=ImeAction.Done),keyboardActions=finishInput,label={Text(t("Lien ou code de parrainage facultatif","Optional referral link or code"))},enabled=!busy)
                Row(Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-signup-consent")
                    .toggleable(value=consent,enabled=!busy,role=Role.Checkbox,onValueChange={consent=it}),
                    verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(12.dp)){
                    Checkbox(consent,null,enabled=!busy)
                    Text(l("J’accepte la politique de confidentialité.","I accept the privacy policy.","أوافق على سياسة الخصوصية."))
                }
                TextButton(onClick={document="/legal/privacy"}){Text(l("Lire la politique de confidentialité","Read privacy policy","سياسة الخصوصية"))}
                TextButton(onClick={stage=0;agreement=null;consent=false},enabled=!busy){Text(l("Modifier","Edit","تعديل"))}
                Button(colors=authCtaColors(authAccent(profile!="recruiter")),modifier=Modifier.fillMaxWidth().heightIn(min=48.dp),enabled=!busy && consent && agreement!=null && signupEmail(email)!=null,onClick={runTask{
                    checkNotNull(agreement)
                    referralFrom(referral,BuildConfig.JOBLY_BASE_URL)
                    if(google==null){enrollment.start(email);stage=1}else stage=2
                }}){Text(if(google==null)l("Recevoir mon code","Send my code","إرسال الرمز") else l("Continuer","Continue","متابعة"))}
            }
            1->{
                Text(email)
                IdentitySecret(otp,{otp=it.trim().take(512)},Modifier.fillMaxWidth().keepFieldVisible(),!busy,
                    t("Code ou lien de confirmation","Code or confirmation link"),t,"native-signup-proof",code=true,
                    options=KeyboardOptions(keyboardType=KeyboardType.Password,imeAction=ImeAction.Next))
                ProofProgress(otp)
                Text(t("Saisissez les 6 à 10 chiffres reçus par e-mail ou collez le lien de confirmation.",
                    "Enter the 6–10 digits from the email or paste the confirmation link."),style=MaterialTheme.typography.bodySmall)
                IdentitySecret(password,{password=it},Modifier.fillMaxWidth().keepFieldVisible(),!busy,
                    t("Mot de passe","Password"),t,"signup-password",invalid=password.isNotEmpty() && !NativeRecoveryContract.password(password),
                    options=KeyboardOptions(keyboardType=KeyboardType.Password,imeAction=ImeAction.Next))
                IdentitySecret(confirmation,{confirmation=it},Modifier.fillMaxWidth().keepFieldVisible(),!busy,
                    t("Confirmer le mot de passe","Confirm password"),t,"signup-confirm",invalid=confirmation.isNotEmpty() && confirmation!=password,
                    options=KeyboardOptions(keyboardType=KeyboardType.Password,imeAction=ImeAction.Done),actions=finishInput)
                if (password.isNotEmpty() && !NativeRecoveryContract.password(password))
                    Text(t("Utilisez de 8 à 64 caractères, dans la limite de 72 octets.","Use 8 to 64 characters, up to 72 bytes."),modifier=Modifier.semantics{liveRegion=LiveRegionMode.Polite},color=MaterialTheme.colorScheme.error)
                if (confirmation.isNotEmpty() && confirmation != password)
                    Text(t("Les mots de passe diffèrent.","Passwords do not match."),modifier=Modifier.semantics{liveRegion=LiveRegionMode.Polite},color=MaterialTheme.colorScheme.error)
                val validProof=NativeRecoveryContract.code(otp) || proofFromLink(otp,false)!=null
                Button(colors=authCtaColors(authAccent(profile!="recruiter")),modifier=Modifier.fillMaxWidth().heightIn(min=48.dp),enabled=!busy && password==confirmation && password.isNotBlank() && NativeRecoveryContract.password(password) && validProof,onClick={runTask{
                    checkNotNull(agreement)
                    try{enrollment.confirm(otp,password,referral,consent)}finally{otp=""}
                    password="";confirmation="";stage=2
                }}){Text(t("Vérifier mon adresse","Verify email"))}
                TextButton(enabled=!busy,onClick={stage=0;otp="";password="";confirmation="";agreement=null;consent=false;enrollment.clear()}){Text(t("Changer d’adresse ou renvoyer","Change email or resend"))}
            }
            2->{
                NativeOtpSuccess(authMotion(),Modifier.align(Alignment.CenterHorizontally).testTag("signup-success"))
                val labels=linkedMapOf("country" to l("Code pays","Country code","رمز البلد"),"username" to l("Identifiant JB-…","JB-… username","معرّف JB-…"))
                if(profile=="recruiter")labels["companyName"]=l("Entreprise","Company","الشركة")
                val username=fields["username"].orEmpty()
                val validName=signupIdentifier(username)!=null
                labels.forEach{(key,label)->
                    OutlinedTextField(fields[key].orEmpty(),{
                        fields[key]=it.take(100)
                        issue=""
                    },Modifier.fillMaxWidth().keepFieldVisible().testTag("native-signup-$key"),label={Text(label)},enabled=!busy,singleLine=true,
                        keyboardOptions=KeyboardOptions(
                            keyboardType=if(key=="phone") KeyboardType.Phone else KeyboardType.Text,
                            imeAction=if(key=="username") ImeAction.Done else ImeAction.Next
                        ),keyboardActions=finishInput,
                        isError=key=="username" && username.isNotEmpty() && !validName)
                }
                if(!validName)Text(t(
                    "Après JB-, utilisez de 2 à 37 caractères (A–Z, 0–9), avec des tirets simples entre les groupes. Exemple JB-ALICE.",
                    "Use 2 to 37 characters after JB- (A–Z, 0–9), with single hyphens between groups. Example JB-ALICE."
                ))
                Button(colors=authCtaColors(authAccent(profile!="recruiter")),modifier=Modifier.fillMaxWidth().heightIn(min=48.dp),enabled=!busy && validName && labels.keys.all{!fields[it].isNullOrBlank()},onClick={runTask{
                    val values=fields.toMap()
                    if(google!=null){
                        val body=JSONObject(values).put("email",email).put("privacyAccepted",true)
                        if(google.role.isBlank())google.completeGoogle(context,body)
                        if(profile=="recruiter")google.call("/recruiter/profile","PUT",JSONObject().put("companyName",values["companyName"]).put("phone",values["phone"]))
                        fields.clear();onGoogleReady(checkNotNull(agreement))
                        return@runTask
                    }
                    try{
                        account=enrollment.submitProfile(values)
                        fields.clear()
                        stage=3
                    }finally{
                        if(enrollment.awaitingReadback){fields.clear();stage=4}
                    }
                }}){Text(t("Finaliser mon profil","Complete profile"))}
            }
            4->{
                Text(t("Profil enregistré. La vérification de votre compte reste à confirmer.",
                    "Profile saved. Account verification is still pending."))
                Button(colors=authCtaColors(authAccent(profile!="recruiter")),enabled=!busy,modifier=Modifier.testTag("native-signup-readback"),onClick={runTask{
                    account=enrollment.verifyProfile()
                    stage=3
                }}){Text(t("Vérifier mon profil","Check my profile"))}
            }
            3->{
                Text(t("Profil confirmé","Profile confirmed")+" · "+account,Modifier.testTag("native-account-confirmed"))
                Text(t("Après connexion, vous pourrez ajouter une photo privée dans Profil professionnel. C’est facultatif.",
                    "After signing in, you can add a private photo in Professional profile. This is optional."))
            }
        }
    }
}
