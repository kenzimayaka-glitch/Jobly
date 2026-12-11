package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.SecureFlagPolicy
import org.json.JSONObject

internal data class NativeB6Row(val id:String,val category:String,val title:String,val detail:String,val href:String?,val memberCount:Int?,val postCount:Int?,val reacted:Boolean?=null,val saved:Boolean?=null)
internal data class NativeB6Catalog(val route:String,val rows:List<NativeB6Row>,val truncated:Boolean,val allowed:Boolean,val institutionsUnavailable:Boolean,val heading:String?=null,val summary:String?=null,val membership:String?=null,val hasMedia:Boolean=false,val hasRegistration:Boolean=false,val qr:List<String>?=null,val providerRole:String?=null,val campusPage:NativeCampusPage?=null,val commentThread:NativeB6CommentThread?=null,val payoutDetails:NativePayoutDetails?=null,val commissionPage:NativeCommissionPage?=null,val referralKyc:String?=null,val passState:String?=null,val passCode:String?=null,val passUsages:Int?=null,val actionNotice:String?=null,val providerPage:NativeProviderPage?=null,val providerWriteLocked:Boolean=false,val loadFailure:Boolean=false,val loading:Boolean=false,val baAgreement:NativeBaAgreement?=null,val eventRegistrationUrl:String?=null)
internal data class NativeBaAgreement(val id:String,val version:String,val document:String,val kycStatus:String)
internal data class NativeProviderPage(val page:Int,val hasPrevious:Boolean,val hasNext:Boolean)
internal data class NativePayoutDetails(val provider:String?,val phone:String?)
internal data class NativeCommissionPage(val page:Int,val hasPrevious:Boolean,val hasNext:Boolean)
internal data class NativeB6Comment(val id:String,val author:String,val content:String,val date:String)
internal data class NativeB6CommentThread(val id:String,val comments:List<NativeB6Comment>,val truncated:Boolean)
internal data class NativeCampusPage(val page:Int,val category:String,val hasPrevious:Boolean,val hasNext:Boolean)
internal object NativeB6CatalogContract {
    val campusCategories=setOf("ALL","INTERNSHIP","ALTERNANCE","STUDENT_JOB")
    fun campusPageAction(data:NativeB6Catalog,value:String):Boolean{val current=data.campusPage?:return false;val parts=value.split(":");if(data.route!="/campus"||!data.allowed||parts.size!=2||!Regex("[1-9][0-9]{0,3}").matches(parts[0])||parts[1] !in campusCategories)return false;val page=parts[0].toInt();return if(parts[1]!=current.category)page==1 else (page==current.page+1&&current.hasNext)||(page==current.page-1&&current.hasPrevious)}
    val routes=setOf("/campus","/communities","/events","/bons-plans")
    fun communityDetail(route:String)=Regex("^/communities/[A-Za-z0-9_-]{1,140}$").matches(route)
    fun eventDetail(route:String)=route!="/events/create"&&Regex("^/events/[A-Za-z0-9_-]{1,140}$").matches(route)
    val mobilityRoutes=setOf("/bons-plans/mobility","/bons-plans/mobility/talent/request","/bons-plans/mobility/talent/status","/bons-plans/mobility/talent/programs","/bons-plans/mobility/talent/pass")
    val partnerRoutes=setOf("/partner","/partner/referral","/partner/payment","/partner/profile","/partner/settings","/partner/onboarding","/partner/kyc")
    fun baRoute(route:String)=route in setOf("/partner/onboarding","/partner/kyc")
    fun paymentRoute(route:String)=Regex("^/events/payment/[A-Za-z0-9_-]{1,140}$").matches(route)
    val institutionRoutes=setOf("/institution","/institution/mobility")
    val workspaceRoutes=partnerRoutes+institutionRoutes
    fun acceptsRoute(route:String)=paymentRoute(route)||route in workspaceRoutes||route in routes||communityDetail(route)||eventDetail(route)||route in mobilityRoutes||route in NativeB6ProviderContract.routes||route in NativeB6ProviderContract.workspaceRoutes||route=="/events/create"
    // State-machine coverage only; the route register separately tracks full Compose construction.
    private val b6ResidualStateRoutes=setOf("/bons-plans/mobility","/bons-plans/mobility/partner/dashboard","/bons-plans/mobility/talent/request","/bons-plans/mobility/talent/status","/partner/settings","/partner","/partner/payment","/partner/kyc","/partner/onboarding","/institution/mobility")
    private val b6NextReadRoutes=setOf("/campus","/communities","/events","/institution")
    fun completeB6Route(route:String)=route=="/events/create"||paymentRoute(route)||route in b6NextReadRoutes||route in b6ResidualStateRoutes||route in setOf("/partner/profile","/partner/referral","/bons-plans/mobility/talent/programs")||route in NativeB6ProviderContract.routes||route in NativeB6ProviderContract.serviceRoles||route=="/bons-plans/mobility/partner/rapports"
    private val idPattern=Regex("[A-Za-z0-9_-]{1,160}")
    private val jobsPattern=Regex("^/jobs/[A-Za-z0-9_-]{1,160}\\?source=(discovery|recruiter)$")
    fun parse(o:JSONObject,route:String):NativeB6Catalog?=runCatching{
        require(acceptsRoute(route) && o.getString("route")==route)
        require(o.keys().asSequence().all{it in setOf("route","rows","truncated","allowed","institutionsUnavailable","heading","summary","membership","hasMedia","hasRegistration","qr","providerRole","campusPage","commentThread","payoutDetails","commissionPage","referralKyc","passState","passCode","passUsages","actionNotice","providerPage","providerWriteLocked","loadFailure","loading","baAgreement","eventRegistrationUrl")})
        fun txt(obj:JSONObject,k:String,max:Int):String {val v=obj.get(k);require(v is String&&v.length<=max&&v.none{it.isISOControl()});return v}
        fun count(obj:JSONObject,k:String):Int? {val v=obj.opt(k);if(v==null||v==JSONObject.NULL)return null;require(v is Number&&v.toDouble()==v.toInt().toDouble()&&v.toInt()>=0);return v.toInt()}
        fun bool(k:String):Boolean {val v=o.get(k);require(v is Boolean);return v}
        val arr=o.getJSONArray("rows");require(arr.length()<=200)
        if(o.has("loading")){require(completeB6Route(route)&&o.get("loading")==true&&arr.length()==0&&!bool("allowed")&&!bool("truncated")&&!bool("institutionsUnavailable"));require(o.keys().asSequence().toSet()==setOf("route","rows","truncated","allowed","institutionsUnavailable","heading","summary","loading"));return@runCatching NativeB6Catalog(route,emptyList(),false,false,false,txt(o,"heading",300),txt(o,"summary",4000),loading=true)}
        if(o.has("loadFailure")){require(completeB6Route(route)&&o.get("loadFailure")==true&&arr.length()==0&&!bool("allowed")&&!bool("truncated")&&!bool("institutionsUnavailable"));require(o.keys().asSequence().all{it in setOf("route","rows","truncated","allowed","institutionsUnavailable","heading","summary","loadFailure","providerWriteLocked")});val locked=if(o.has("providerWriteLocked")){require(completeB6Route(route)&&route!="/partner/referral"&&o.get("providerWriteLocked") is Boolean);o.getBoolean("providerWriteLocked")}else false;return@runCatching NativeB6Catalog(route,emptyList(),false,false,false,txt(o,"heading",300),txt(o,"summary",4000),providerWriteLocked=locked,loadFailure=true)}
        val seen=mutableSetOf<String>()
        val rows=(0 until arr.length()).map{i->
            val row=arr.getJSONObject(i)
            require(row.keys().asSequence().all{it in setOf("id","category","title","detail","href","memberCount","postCount","reacted","saved")})
            val id=txt(row,"id",180);require(idPattern.matches(id)&&seen.add(id))
            val category=txt(row,"category",100);val title=txt(row,"title",300);require(title.isNotBlank())
            val detail=txt(row,"detail",if(communityDetail(route)||eventDetail(route))4000 else 1000)
            val h=row.opt("href");val href=if(h==null||h==JSONObject.NULL)null else {require(h is String&&h.length<=250);h}
            if(route=="/campus") {
                require(category in setOf("INTERNSHIP","ALTERNANCE","STUDENT_JOB","INSTITUTION"))
                if(category=="INSTITUTION")require(href==null&&id.startsWith("institution-")) else {require(href!=null&&jobsPattern.matches(href));val job=href.substringAfter("/jobs/").substringBefore("?");val source=href.substringAfter("source=");require(id==source+"-"+job)}
            }else if(route=="/communities")require(href=="/communities/"+id)
            else if(route=="/events")require(href=="/events/"+id)
            else if(route in NativeB6ProviderContract.workspaceRoutes&&category=="NAV")require(href!=null)
            else if(route in workspaceRoutes&&category=="NAV")require(href!=route&&href in (if(route in partnerRoutes)partnerRoutes+setOf("/partner/kyc") else institutionRoutes))
            else require(href==null)
            fun flag(k:String):Boolean? {val v=row.opt(k);if(v==null||v==JSONObject.NULL)return null;require(v is Boolean);return v}
            val reacted=flag("reacted");val saved=flag("saved");require(reacted==null||communityDetail(route)||route=="/bons-plans");require(saved==null||route=="/bons-plans")
            NativeB6Row(id,category,title,detail,href,count(row,"memberCount"),count(row,"postCount"),reacted,saved)
        }
        val detail=paymentRoute(route)||route in workspaceRoutes||communityDetail(route)||eventDetail(route)||route in mobilityRoutes||route in NativeB6ProviderContract.routes||route in NativeB6ProviderContract.workspaceRoutes||route=="/events/create"
        val allowed=bool("allowed")
        val heading=if(detail)txt(o,"heading",300).also{require(it.isNotBlank())}else null
        val summary=if(detail)txt(o,"summary",4000)else null
        val membership=if(communityDetail(route))txt(o,"membership",20).also{require(it in setOf("MEMBER","NONE","BANNED","LOCKED","UNAVAILABLE"));require((it=="LOCKED")==!allowed);require(it=="MEMBER"||rows.isEmpty())}else null
        if(route in workspaceRoutes||paymentRoute(route)){
            val special=if(baRoute(route))setOf("BA_DRAFT") else if(paymentRoute(route))setOf("PAYMENT_DRAFT","PAYMENT_EVENT") else if(route in setOf("/partner/profile","/partner/payment"))(if(route=="/partner/payment")setOf("PAYOUT_EDIT","COMMISSION") else setOf("PAYOUT_EDIT")) else if(route=="/institution")setOf("INSTITUTION_SELECT","SIGNOUT") else if(route=="/partner/settings")setOf("THEME","LANGUAGE","SECURITY","SIGNOUT") else emptySet()
            require(allowed&&rows.all{it.memberCount==null&&it.postCount==null&&it.category in (setOf("INFO","NAV","REFERRAL")+special)})
            if(route=="/partner/settings"){require(rows.filter{it.category=="THEME"}.all{it.id=="native-theme"&&it.detail in setOf("light","dark","system")&&it.href==null}&&rows.filter{it.category=="LANGUAGE"}.all{it.id=="native-language"&&it.detail in setOf("fr","en")&&it.href==null});require(rows.filter{it.category=="SECURITY"}.all{it.id=="native-password"&&it.href==null}&&rows.filter{it.category=="SIGNOUT"}.all{it.id=="native-signout"&&it.href==null})}
            if(route=="/institution")require(rows.filter{it.category=="INSTITUTION_SELECT"}.all{it.id.startsWith("institution-")&&it.id.length>12&&it.href==null}&&rows.count{it.category=="SIGNOUT"}<=1)
            if(route in setOf("/partner/profile","/partner/payment"))require(rows.count{it.category=="PAYOUT_EDIT"}<=1)
            if(baRoute(route)||paymentRoute(route))require(rows.all{it.href==null&&it.category!="NAV"}&&rows.count{it.category in special}<=1)
            if(paymentRoute(route))require(rows.filter{it.category=="PAYMENT_EVENT"}.all{it.id=="event-approved"&&idPattern.matches(it.detail)})
            if(route=="/partner/referral"){val row=rows.single();require(row.category=="REFERRAL"&&row.id=="referral"&&NativePartnerReferralContract.parse(JSONObject().put("route",route).put("code",row.title).put("link",row.detail),route)!=null)}
            else require(rows.none{it.category=="REFERRAL"})
        }
        if(eventDetail(route))require(allowed&&rows.all{it.category=="EVENT_INFO"||it.category=="ECOSYSTEM"})
        if(communityDetail(route))require(rows.all{it.category=="POST"})
        if(!detail)require(listOf("heading","summary","membership","hasMedia","hasRegistration","qr").none{o.has(it)})
        if(route=="/events/create")require(allowed&&rows.all{it.category=="DOMAIN"})
        if(route.endsWith("/talent/programs"))require(rows.all{it.category in setOf("AVAILABLE","APPLIED","LOCKED")})
        if(route.endsWith("/talent/status"))require(rows.all{it.category in setOf("DONE","STEP","REPAYMENT","ROUTE_POINT")}&&rows.filter{it.category=="ROUTE_POINT"}.all{it.id in setOf("route-depart","route-arrivee")&&NativeB6MobilityFormContract.point(it)!=null})
        if(route.endsWith("/talent/pass"))require(rows.isEmpty())
        if(route in NativeB6ProviderContract.routes)require(allowed&&rows.all{NativeB6ProviderContract.validRow(route,it)})
        if(route=="/bons-plans/mobility")require(allowed&&rows.all{it.category=="CITY"})
        if(route.endsWith("/talent/request"))require(rows.all{it.category in setOf("CITY","OFFER")}&&rows.count{it.category=="OFFER"}==(if(allowed)1 else 0))
        val registrationWorkspace=route==NativeProviderRegistrationContract.ROUTE&&!o.has("providerRole")
        if(registrationWorkspace)require(allowed&&rows.all{it.href==null&&it.category in setOf("INFO","PROVIDER_REGISTER")}&&rows.count{it.category=="PROVIDER_REGISTER"}<=1&&rows.filter{it.category=="PROVIDER_REGISTER"}.all{it.id=="provider-register"&&it.detail==NativeProviderRegistrationContract.TERMS})
        val providerRole=if(route in NativeB6ProviderContract.workspaceRoutes&&!registrationWorkspace)txt(o,"providerRole",20).also{require(allowed&&NativeB6ProviderContract.validWorkspace(route,it,rows))}else null
        if(providerRole==null)require(!o.has("providerRole"))
        val hasMedia=if(eventDetail(route))bool("hasMedia")else false
        val hasRegistration=if(eventDetail(route))bool("hasRegistration")else false
        val eventRegistrationUrl=if(o.has("eventRegistrationUrl")){require(eventDetail(route)&&allowed&&hasRegistration);txt(o,"eventRegistrationUrl",2000).also{require(NativeEventRegistrationContract.host(it)!=null)}}else null
        val qr=if(o.has("qr")){require(route.endsWith("/talent/pass")&&allowed);val arr=o.getJSONArray("qr");val n=arr.length();require(n in 21..177&&(n-21)%4==0);(0 until n).map{arr.getString(it).also{line->require(line.length==n&&line.all{ch->ch=='0'||ch=='1'})}}}else null
        val campusPage=if(o.has("campusPage")){require(route=="/campus"&&allowed);val p=o.getJSONObject("campusPage");require(p.keys().asSequence().toSet()==setOf("page","category","hasPrevious","hasNext"));val page=p.get("page");val category=p.getString("category");val prev=p.get("hasPrevious");val next=p.get("hasNext");require(page is Number&&page.toDouble()==page.toInt().toDouble()&&page.toInt() in 1..9999&&category in campusCategories&&prev is Boolean&&next is Boolean&&prev==(page.toInt()>1));require(rows.all{it.category=="INSTITUTION"||category=="ALL"||it.category==category});NativeCampusPage(page.toInt(),category,prev,next)}else null
        val commentThread=if(o.has("commentThread")){require(allowed&&(route=="/bons-plans"||communityDetail(route)&&membership=="MEMBER"));val t=o.getJSONObject("commentThread");require(t.keys().asSequence().toSet()==setOf("id","comments","truncated"));val id=txt(t,"id",140);require(idPattern.matches(id)&&rows.any{it.id==id&&(route=="/bons-plans"||it.category=="POST")});val list=t.getJSONArray("comments");require(list.length()<=100);val ids=mutableSetOf<String>();val cs=(0 until list.length()).map{i->val c=list.getJSONObject(i);require(c.keys().asSequence().toSet()==setOf("id","author","content","date"));val cid=txt(c,"id",140);require(idPattern.matches(cid)&&ids.add(cid));NativeB6Comment(cid,txt(c,"author",180),txt(c,"content",1000),txt(c,"date",50))};val truncated=t.get("truncated");require(truncated is Boolean);NativeB6CommentThread(id,cs,truncated)}else null
        val payoutDetails=if(o.has("payoutDetails")){
            require(allowed&&route in setOf("/partner/profile","/partner/payment")&&rows.count{it.category=="PAYOUT_EDIT"}==1)
            val d=o.getJSONObject("payoutDetails");require(d.keys().asSequence().toSet()==setOf("provider","phone"))
            val provider=if(d.isNull("provider"))null else d.get("provider") as String
            val phone=if(d.isNull("phone"))null else d.get("phone") as String
            require(provider==null||provider in setOf("MTN_MOMO","ORANGE_MONEY"))
            require(phone==null||phone.length<=30&&phone.all{it in '0'..'9'||it in "+ -"})
            NativePayoutDetails(provider,phone)
        }else null
        val commissionPage=if(o.has("commissionPage")){
            require(allowed&&route=="/partner/payment")
            val p=o.getJSONObject("commissionPage");require(p.keys().asSequence().toSet()==setOf("page","hasPrevious","hasNext"))
            val n=p.get("page");val prev=p.get("hasPrevious");val next=p.get("hasNext")
            require(n is Number&&n.toDouble()==n.toInt().toDouble()&&n.toInt() in 1..400&&prev is Boolean&&next is Boolean&&prev==(n.toInt()>1)&&(!next||n.toInt()<400))
            require(rows.count{it.category=="COMMISSION"}<=50&&rows.filter{it.category=="COMMISSION"}.all{it.id.startsWith("commission-")})
            NativeCommissionPage(n.toInt(),prev,next)
        }else null
        require(rows.none{it.category=="COMMISSION"}||commissionPage!=null)
        val referralKyc=if(o.has("referralKyc")){require(allowed&&route=="/partner/referral");txt(o,"referralKyc",20).also{require(it in setOf("PENDING","SUBMITTED","VERIFIED","REJECTED","UNAVAILABLE"))}}else null
        val passState=if(o.has("passState")){require(route.endsWith("/talent/pass"));txt(o,"passState",20).also{require(it in setOf("LOCKED","READY","EXHAUSTED","UNAVAILABLE"))}}else null
        val passCode=if(o.has("passCode"))txt(o,"passCode",42).also{require(Regex("JOBLY-MOB-[0-9a-f]{32}").matches(it))}else null
        val passUsages=count(o,"passUsages")
        if(route.endsWith("/talent/pass")){
            require(passState!=null&&allowed==(passState=="READY"))
            when(passState){
                "READY"->require(passCode!=null&&passUsages!=null&&passUsages>0&&qr!=null)
                "EXHAUSTED"->require(passCode==null&&passUsages==0&&qr==null)
                else->require(passCode==null&&passUsages==null&&qr==null)
            }
        }else require(passState==null&&passCode==null&&passUsages==null&&!o.has("passState")&&!o.has("passCode")&&!o.has("passUsages"))
        val actionNotice=if(o.has("actionNotice")){require(route!="/partner/referral"&&!route.endsWith("/talent/pass"));txt(o,"actionNotice",220).also{require(it.isNotBlank())}}else null
        val isProviderList=route in NativeB6ProviderContract.routes||route in NativeB6ProviderContract.serviceRoles||route=="/bons-plans/mobility/partner/rapports"
        val providerPage=if(o.has("providerPage")){
            require(allowed&&(isProviderList||route=="/bons-plans/mobility/talent/programs")&&rows.size<=50)
            val p=o.getJSONObject("providerPage");require(p.keys().asSequence().toSet()==setOf("page","hasPrevious","hasNext"))
            val page=p.get("page");val prev=p.get("hasPrevious");val next=p.get("hasNext")
            require(page is Number&&page.toDouble()==page.toInt().toDouble()&&page.toInt() in 1..99999&&prev is Boolean&&next is Boolean&&prev==(page.toInt()>1))
            NativeProviderPage(page.toInt(),prev,next)
        }else null
        val providerWriteLocked=if(o.has("providerWriteLocked")){require(completeB6Route(route)&&route!="/partner/referral"&&o.get("providerWriteLocked") is Boolean);o.getBoolean("providerWriteLocked")}else false
        val baAgreement=if(o.has("baAgreement")){
            require(baRoute(route)&&allowed&&rows.none{it.category=="BA_DRAFT"})
            val a=o.getJSONObject("baAgreement")
            require(a.keys().asSequence().toSet()==setOf("id","version","document","kycStatus"))
            val id=txt(a,"id",140).also{require(idPattern.matches(it))}
            val version=txt(a,"version",100).also{require(Regex("[A-Za-z0-9_.-]{1,100}").matches(it))}
            val document=a.get("document") as String
            require(document.isNotBlank()&&document.length<=16000&&document.none{it.isISOControl()&&it!='\n'&&it!='\t'})
            val status=txt(a,"kycStatus",20).also{require(it in setOf("SUBMITTED","VERIFIED","APPROVED"))}
            NativeBaAgreement(id,version,document,status)
        }else null
        NativeB6Catalog(route,rows,bool("truncated"),allowed,bool("institutionsUnavailable"),heading,summary,membership,hasMedia,hasRegistration,qr,providerRole,campusPage,commentThread,payoutDetails,commissionPage,referralKyc,passState,passCode,passUsages,actionNotice,providerPage,providerWriteLocked,baAgreement=baAgreement,eventRegistrationUrl=eventRegistrationUrl)
    }.getOrNull()
    fun permits(data:NativeB6Catalog,action:String,value:String):Boolean=if(paymentRoute(data.route)&&action=="paymentBack")value.isEmpty() else if(data.loading)value.isEmpty()&&action=="web" else if(data.loadFailure)value.isEmpty()&&action in setOf("catalogRefresh","web") else when(action){
        "commentsOpen"->data.allowed&&idPattern.matches(value)&&data.rows.any{it.id==value&&(data.route=="/bons-plans"||communityDetail(data.route)&&data.membership=="MEMBER"&&it.category=="POST")}
        "commentsBack"->value.isEmpty()&&data.commentThread!=null
        "campusPage"->campusPageAction(data,value)
        "partnerTheme"->data.route=="/partner/settings"&&data.allowed&&!data.providerWriteLocked&&value in setOf("light","dark","system")&&data.rows.any{it.category=="THEME"}
        "partnerLanguage"->data.route=="/partner/settings"&&data.allowed&&!data.providerWriteLocked&&value in setOf("fr","en")&&data.rows.any{it.category=="LANGUAGE"}
        "partnerPassword","partnerLogout"->data.route=="/partner/settings"&&data.allowed&&!data.providerWriteLocked&&value.isEmpty()&&data.rows.any{it.category==(if(action=="partnerPassword")"SECURITY" else "SIGNOUT")}
        "institutionSelect"->data.route=="/institution"&&data.allowed&&value.matches(Regex("[A-Za-z0-9_-]{1,140}"))&&data.rows.any{it.category=="INSTITUTION_SELECT"&&it.id=="institution-"+value}
        "institutionLogout"->data.route=="/institution"&&data.allowed&&value.isEmpty()&&data.rows.any{it.category=="SIGNOUT"}
        "providerNavigate"->data.allowed&&completeB6Route(data.route)&&data.route.startsWith("/bons-plans/mobility/partner/")&&value!=data.route&&(value=="/bons-plans/mobility/partner/dashboard"||value in NativeB6ProviderContract.workspaceLinks(data.providerRole?:NativeB6ProviderContract.routes[data.route]?:NativeB6ProviderContract.serviceRoles[data.route]?:""))
        "referralNavigate"->data.allowed&&data.route=="/partner/referral"&&value in setOf("/partner/profile","/partner/payment","/partner/settings")
        "providerBack"->completeB6Route(data.route)&&data.route.startsWith("/bons-plans/mobility/partner/")&&!data.route.endsWith("/dashboard")&&value.isEmpty()
        "providerPage"->data.allowed&&data.providerPage?.let{p->value.toIntOrNull()?.let{n->value==n.toString()&&((n==p.page-1&&p.hasPrevious)||(n==p.page+1&&p.hasNext))}==true}==true
        "catalogRefresh"->acceptsRoute(data.route)&&!data.route.endsWith("/talent/pass")&&value.isEmpty()
        "passRefresh"->data.route=="/bons-plans/mobility/talent/pass"&&data.passState!=null&&value.isEmpty()
        "referralBack"->data.route=="/partner/referral"&&data.allowed&&value.isEmpty()
        "shareReferral"->data.route=="/partner/referral"&&data.allowed&&data.rows.singleOrNull()?.detail==value
        "commissionPage"->data.route=="/partner/payment"&&data.allowed&&data.commissionPage?.let{p->value.toIntOrNull()?.let{n->value==n.toString()&&((n==p.page-1&&p.hasPrevious)||(n==p.page+1&&p.hasNext))}==true}==true
        "payoutSave"->!data.providerWriteLocked&&data.route in setOf("/partner/profile","/partner/payment")&&data.allowed&&data.rows.any{it.category=="PAYOUT_EDIT"}&&NativeB6ResidualContract.payout(value)
        "baBack"->baRoute(data.route)&&data.allowed&&value.isEmpty()
        "baProofBegin","baProofChunk","baProofSubmit"->baRoute(data.route)&&data.allowed&&!data.providerWriteLocked&&data.rows.any{it.category=="BA_DRAFT"}&&NativeBaProofContract.valid(action,value)
        "baDraft"->!data.providerWriteLocked&&baRoute(data.route)&&data.allowed&&data.rows.any{it.category=="BA_DRAFT"}&&NativeB6ResidualContract.ba(value)
        "paymentOpenEvent"->paymentRoute(data.route)&&data.allowed&&idPattern.matches(value)&&data.rows.any{it.category=="PAYMENT_EVENT"&&it.detail==value}
        "paymentProofBegin","paymentProofChunk","paymentProofSubmit"->paymentRoute(data.route)&&data.allowed&&!data.providerWriteLocked&&data.rows.any{it.category=="PAYMENT_DRAFT"}&&NativePaymentProofContract.valid(action,value)
        "paymentDraft"->paymentRoute(data.route)&&data.allowed&&!data.providerWriteLocked&&data.rows.any{it.category=="PAYMENT_DRAFT"}&&NativeB6ResidualContract.payment(value)
        "copyReferral"->data.route=="/partner/referral"&&data.allowed&&data.rows.singleOrNull()?.detail==value
        "providerKycBegin","providerKycChunk","providerKycSubmit"->data.route==NativeProviderRegistrationContract.ROUTE&&data.providerRole==null&&data.allowed&&!data.providerWriteLocked&&data.rows.any{it.category=="PROVIDER_REGISTER"}&&NativeProviderRegistrationContract.valid(action,value)
        "providerPublish"->!data.providerWriteLocked&&NativeB6ProviderContract.serviceDraft(data,value)
        "providerAction"->!data.providerWriteLocked&&NativeB6ProviderContract.permits(data,value)
        "mobilityDraft"->!data.providerWriteLocked&&NativeB6MobilityFormContract.valid(data,value)
        "mobilitySubmit"->!data.providerWriteLocked&&NativeB6MobilityFormContract.valid(data,value)
        "social"->!data.providerWriteLocked&&NativeB6SocialContract.permits(data,value)
        "eventCreateSubmit"->NativeEventCreateContract.valid(data,value)
        "eventDraft"->data.route=="/events/create"&&data.allowed&&!data.providerWriteLocked&&NativeB6EventDraft.valid(value)&&data.rows.any{it.category=="DOMAIN"&&it.id==runCatching{JSONObject(value).getString("domain")}.getOrNull()}
        "mobilityStatus","mobilityPrograms","mobilityPass","mobilityRequest"->data.route in mobilityRoutes&&value.isEmpty()
        "web"->value.isEmpty()
        "navigate"->data.rows.any{it.href==value&&it.href!=null}&&(data.route!="/communities"||data.allowed)
        "cv"->data.route=="/campus"&&value.isEmpty()
        "community"->data.route in setOf("/campus","/bons-plans")&&value.isEmpty()
        "campus","events","mobility"->data.route=="/bons-plans"&&value.isEmpty()
        "createEvent"->data.route=="/events"&&value.isEmpty()
        "jobs"->data.route=="/campus"&&value.isEmpty()
        "subscribe"->(data.route=="/communities"||communityDetail(data.route))&&!data.allowed&&value.isEmpty()
        "eventRegistrationOpen"->eventDetail(data.route)&&data.allowed&&!data.providerWriteLocked&&data.hasRegistration&&data.eventRegistrationUrl==value&&NativeEventRegistrationContract.host(value)!=null
        "backCatalog"->(communityDetail(data.route)||eventDetail(data.route))&&value.isEmpty()
        "join"->communityDetail(data.route)&&data.allowed&&data.membership=="NONE"&&value.isEmpty()
        "publish"->communityDetail(data.route)&&data.allowed&&data.membership=="MEMBER"&&value.isNotBlank()&&value.length<=4000&&value.none{it.isISOControl()&&it!='\n'&&it!='\t'}
        else->false
    }
}
@Composable internal fun NativeB6CatalogScreen(data:NativeB6Catalog,lang:String,onAction:(String,String)->Unit){
    if(NativeB6CatalogContract.paymentRoute(data.route)){NativeEventPaymentScreen(data,lang,onAction);return}
    if(data.loading){
        val en=lang=="en"
        Dialog(onDismissRequest={onAction("web","")},properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn,usePlatformDefaultWidth=false,dismissOnClickOutside=false)){
            Surface(Modifier.fillMaxSize().safeDrawingPadding()){
                Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp),verticalArrangement=Arrangement.spacedBy(16.dp)){
                    Text(data.heading.orEmpty(),style=MaterialTheme.typography.headlineMedium)
                    repeat(3){AlphaSkeletonCard()}
                    TextButton(onClick={onAction("web","")}){Text(if(en)"Cancel" else "Annuler")}
                }
            }
        };return
    }
    if(data.loadFailure){
        val en=lang=="en"
        Dialog(onDismissRequest={onAction("web","")},properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn,usePlatformDefaultWidth=false,dismissOnClickOutside=false)){
            Surface(Modifier.fillMaxSize().safeDrawingPadding()){
                Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp),verticalArrangement=Arrangement.spacedBy(16.dp)){
                    Text(data.heading.orEmpty(),style=MaterialTheme.typography.headlineMedium);Text(data.summary.orEmpty());
                    if(data.providerWriteLocked)Text(if(en)"Actions locked until verification." else "Actions verrouillées jusqu’à vérification.")
                    Button(onClick={onAction("catalogRefresh","")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(if(en)"Retry reading" else "Actualiser")}
                    TextButton(onClick={onAction("web","")}){Text(if(en)"Other options" else "Autres options")}
                }
            }
        };return
    }
    if(data.route=="/partner/referral"){
        val row=data.rows.singleOrNull()
        val referral=row?.let{NativePartnerReferralContract.parse(JSONObject().put("route",data.route).put("code",it.title).put("link",it.detail),data.route)}
        Dialog(onDismissRequest={onAction("web","")},properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn,usePlatformDefaultWidth=false,dismissOnClickOutside=false)){
            Surface(Modifier.fillMaxSize().safeDrawingPadding()){NativePartnerReferralScreen(referral,lang,{onAction("copyReferral",it)},{onAction("web","")},{onAction("shareReferral",it)},data.referralKyc,{onAction("referralBack","")},{onAction("catalogRefresh","")},{onAction("referralNavigate",it)})}
        }
        return
    }
    val en=lang=="en"
    fun label(fr:String,english:String)=if(en)english else fr
    if(data.route=="/bons-plans/mobility/talent/pass"){
        Dialog(onDismissRequest={onAction("web","")},properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn,usePlatformDefaultWidth=false,dismissOnClickOutside=false)){
            Surface(Modifier.fillMaxSize(),color=MaterialTheme.colorScheme.background){
                LazyColumn(Modifier.fillMaxSize().safeDrawingPadding().padding(20.dp).testTag("native-mobility-pass"),verticalArrangement=Arrangement.spacedBy(16.dp)){
                    item{Text(label("Mon Mobility Pass","My Mobility Pass"),Modifier.semantics{heading()},style=MaterialTheme.typography.headlineMedium)}
                    item{Card(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
                        when(data.passState){
                            "READY"->{Text(data.passCode.orEmpty(),style=MaterialTheme.typography.titleLarge);data.qr?.let{NativeB6Qr(it)};Text((data.passUsages?:0).toString()+" "+label("usage(s) disponible(s)","use(s) remaining"));Text(label("Présentez ce QR au prestataire. Vérification en ligne requise.","Present this QR to your provider. Online verification required."))}
                            "EXHAUSTED"->Text(label("Pass épuisé — aucun usage disponible.","Pass exhausted — no uses remaining."))
                            "LOCKED"->Text(label("Pass verrouillé. Il sera généré après vérification du financement.","Pass locked. It will be generated after funding verification."))
                            "STALE"->Text(label("Vérification expirée. Actualisez le pass.","Verification expired. Refresh the pass."))
                            else->Text(label("Impossible de vérifier votre pass.","Unable to verify your pass."))
                        }
                    }}}
                    item{Button(onClick={onAction("passRefresh","")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("native-pass-refresh")){Text(label("Actualiser le pass","Refresh pass"))}}
                    item{OutlinedButton(onClick={onAction("mobilityStatus","")},enabled=data.passState!="STALE",modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("Suivi de ma mobilité","Mobility status"))}}
                    item{TextButton(onClick={onAction("web","")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("Autres options","Other options"))}}
                }
            }
        };return
    }
    var query by remember(data.route){mutableStateOf("")}
    var category by remember(data.route,data.campusPage?.category){mutableStateOf(data.campusPage?.category?:"ALL")}
    LaunchedEffect(data.rows,category,data.campusPage){if(data.campusPage==null&&category!="ALL"&&data.rows.none{it.category==category})category="ALL"}
    if(data.commentThread!=null){val thread=data.commentThread;Dialog(onDismissRequest={onAction("commentsBack","")},properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn,usePlatformDefaultWidth=false,dismissOnClickOutside=false)){Surface(Modifier.fillMaxSize().safeDrawingPadding()){LazyColumn(Modifier.fillMaxSize().padding(16.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){item{Text(label("Commentaires","Comments"),style=MaterialTheme.typography.headlineMedium);OutlinedButton(onClick={onAction("commentsBack","")}){Text(label("Retour","Back"))}};if(thread.comments.isEmpty())item{Text(label("Aucun commentaire","No comments"))};items(thread.comments,key={it.id}){c->Card(Modifier.fillMaxWidth()){Column(Modifier.padding(12.dp)){Text(c.author,style=MaterialTheme.typography.titleMedium);Text(c.content);Text(c.date,style=MaterialTheme.typography.bodySmall)}}};if(thread.truncated)item{Text(label("Historique partiel : utilisez la vue complète.","Partial history: use the full view."))};item{NativeB6ThreadComposer(data,lang,onAction)};item{OutlinedButton(onClick={onAction("web","")}){Text(label("Vue complète","Full view"))}}}}};return}
    val categories=if(data.campusPage!=null)listOf("ALL","INTERNSHIP","ALTERNANCE","STUDENT_JOB","INSTITUTION") else listOf("ALL")+data.rows.map{it.category}.distinct().sorted()
    fun categoryLabel(c:String)=when(c.substringAfterLast(":")){"ALL"->label("Tous","All");"INTERNSHIP"->label("Stages","Internships");"ALTERNANCE"->label("Alternance","Apprenticeships");"STUDENT_JOB"->label("Jobs étudiants","Student jobs");"INSTITUTION"->label("Institutions","Institutions");"PROPOSED"->label("Proposée","Proposed");"ACCEPTED"->label("Acceptée","Accepted");"DECLINED"->label("Refusée","Declined");"IN_PROGRESS"->label("En cours","In progress");"COMPLETED"->label("Terminée","Completed");"CANCELLED"->label("Annulée","Cancelled");"SERVICE"->label("Service","Service");"REPORT"->label("Rapport","Report");"AVAILABLE"->label("Disponible","Available");"APPLIED"->label("Candidature transmise","Application submitted");"LOCKED"->label("Non accessible","Unavailable");else->c}
    val communityDetail=NativeB6CatalogContract.communityDetail(data.route)
    val eventDetail=NativeB6CatalogContract.eventDetail(data.route)
    val providerList=data.providerPage!=null
    val detail=NativeB6CatalogContract.paymentRoute(data.route)||data.route in NativeB6CatalogContract.workspaceRoutes||communityDetail||eventDetail||data.route in NativeB6CatalogContract.mobilityRoutes||data.route in NativeB6ProviderContract.routes||data.route in NativeB6ProviderContract.workspaceRoutes||data.route=="/events/create"
    var draft by remember(data){mutableStateOf("")}
    var confirm by remember(data){mutableStateOf(false)}
    val mobilityForm=data.route=="/bons-plans/mobility"||data.route.endsWith("/talent/request")
    val visible=if(data.route=="/events/create"||mobilityForm)emptyList() else data.rows.filter{it.category!="PAYOUT_EDIT"&&it.category!="ROUTE_POINT"&&(category=="ALL"||it.category==category)&&(it.title+" "+it.detail).contains(query.trim(),ignoreCase=true)}
    Dialog(onDismissRequest={onAction("web","")},properties=DialogProperties(securePolicy=SecureFlagPolicy.SecureOn,usePlatformDefaultWidth=false,dismissOnClickOutside=false)){
        Surface(Modifier.fillMaxSize(),color=MaterialTheme.colorScheme.background){
            LazyColumn(Modifier.fillMaxSize().safeDrawingPadding().padding(horizontal=alphaContentGutter()).testTag("native-b6-catalog"),verticalArrangement=Arrangement.spacedBy(12.dp),contentPadding=PaddingValues(vertical=16.dp)){
                item{AlphaImmersiveHeading(data.heading?:when(data.route){"/campus"->"JOBLY Campus";"/communities"->"JOBLY Community";"/events"->"JOBLY Events";else->"JOBLY Bons Plans"})
                    data.summary?.let{Text(it)}
                    data.actionNotice?.let{Text(it,modifier=Modifier.semantics{ liveRegion=LiveRegionMode.Polite },style=MaterialTheme.typography.bodyLarge)}
                    data.qr?.let{NativeB6Qr(it)}
                    if(!detail||providerList)OutlinedTextField(value=query,onValueChange={query=it.take(200)},label={Text(label("Rechercher","Search"))},modifier=Modifier.fillMaxWidth(),singleLine=true)}
                if(data.providerWriteLocked)item{Text(label("Vérification requise avant toute nouvelle opération. Les actions sont verrouillées.","Verification required before another operation. Actions are locked."))}
                if(data.route==NativeProviderRegistrationContract.ROUTE&&data.providerRole==null)item{NativeProviderRegistrationForm(data,lang,onAction)}
                if(data.route in NativeB6ProviderContract.serviceRoles&&!data.providerWriteLocked)item{NativeB6ProviderServiceForm(data,lang,onAction)}
                if(mobilityForm&&!data.providerWriteLocked)item{NativeB6MobilityForm(data,lang,onAction)}
                if(data.route.endsWith("/talent/status")){val from=data.rows.firstOrNull{it.id=="route-depart"};val to=data.rows.firstOrNull{it.id=="route-arrivee"};if(from!=null&&to!=null)item{NativeMobilityRouteDiagram(from,to,lang)}}
                if(data.route=="/events/create")item{NativeEventCreateForm(data,lang,onAction)}
                if(!detail)item{LazyRow(horizontalArrangement=Arrangement.spacedBy(8.dp),contentPadding=PaddingValues(horizontal=2.dp)){
                    items(categories,key={it}){c->FilterChip(selected=category==c,onClick={val page=data.campusPage;if(page!=null&&c!="INSTITUTION"&&c!=page.category)onAction("campusPage","1:"+c)else category=c},label={Text(categoryLabel(c))},modifier=Modifier.heightIn(min=48.dp))}
                }}
                if((data.route=="/communities"||communityDetail)&&!data.allowed)item{Text(label("Abonnement actif requis pour accéder aux communautés.","An active subscription is required to access communities."));Button(onClick={onAction("subscribe","")}){Text(label("Abonnement","Subscription"))}}
                if(communityDetail&&data.allowed)item{
                    when(data.membership){
                        "NONE"->Button(onClick={onAction("join","")}){Text(label("Rejoindre la communauté","Join community"))}
                        "BANNED"->Text(label("Accès à cette communauté suspendu.","Community access suspended."))
                        "UNAVAILABLE"->Text(label("Discussions indisponibles. Consultez la vue complète.","Discussions unavailable. See full view."))
                        "MEMBER"->{Text(label("Membre de la communauté","Community member"));OutlinedTextField(value=draft,onValueChange={draft=it.take(4000);confirm=false},label={Text(label("Publication","Post"))},modifier=Modifier.fillMaxWidth())
                            if(confirm){Text(label("Confirmer la publication de ce message ?","Confirm publication of this message?"));Button(onClick={onAction("publish",draft.trim())},enabled=draft.isNotBlank()){Text(label("Confirmer","Confirm"))};TextButton(onClick={confirm=false}){Text(label("Annuler","Cancel"))}}
                            else Button(onClick={confirm=true},enabled=draft.isNotBlank()){Text(label("Publier","Publish"))}}
                    }
                }
                if(eventDetail&&data.hasMedia)item{Text(label("Média disponible dans la vue complète.","Media available in full view."))}
                if(eventDetail&&data.hasRegistration)item{NativeEventRegistrationCard(data,lang,onAction)}
                if(data.institutionsUnavailable)item{Text(label("Annuaire institutionnel indisponible.","Institution directory unavailable."))}
                if(visible.isEmpty()&&(!communityDetail||data.membership=="MEMBER")&&!eventDetail&&data.route!="/events/create"&&data.qr==null&&!mobilityForm)item{Text(when{data.route.endsWith("/validations")->label("Aucun trajet en cours à valider.","No active journey to validate.");data.route in NativeB6ProviderContract.routes->label("Aucune affectation enregistrée.","No assignments recorded.");data.route in NativeB6ProviderContract.serviceRoles->label("Aucun service publié.","No services published.");data.route.endsWith("/rapports")->label("Aucun dossier rattaché.","No linked cases.");data.route.endsWith("/programs")->label("Aucun programme financé ouvert.","No funded program is open.");else->label("Aucun résultat","No results")})}
                items(visible,key={it.id}){row->AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
                    if(data.route !in setOf("/partner/profile","/partner/payment"))Text(categoryLabel(row.category),style=MaterialTheme.typography.labelMedium);Text(row.title,style=MaterialTheme.typography.titleMedium);Text(row.detail)
                    row.memberCount?.let{Text((if(communityDetail||data.route=="/bons-plans")label("Réactions","Reactions")else label("Membres","Members"))+" : "+it)}
                    row.postCount?.let{Text((if(communityDetail||data.route=="/bons-plans")label("Commentaires","Comments")else label("Publications","Posts"))+" : "+it)}
                    if(data.route in NativeB6ProviderContract.routes&&!data.providerWriteLocked)NativeB6ProviderActions(data,row,lang,onAction)
                    if((communityDetail&&data.membership=="MEMBER")||data.route=="/bons-plans"){NativeB6SocialActions(data,row,lang,onAction);OutlinedButton(onClick={onAction("commentsOpen",row.id)},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("Lire les commentaires","Read comments"))}}
                    if(data.route.endsWith("/talent/programs")&&row.category=="AVAILABLE"&&!data.providerWriteLocked){var confirmApply by remember(row.id){mutableStateOf(false)};if(confirmApply){Text(label("La candidature ne vaut pas accord de financement.","Applying does not approve funding."));Button(onClick={onAction("social",JSONObject().put("id",row.id).put("kind","apply").toString())}){Text(label("Confirmer la candidature","Confirm application"))};TextButton(onClick={confirmApply=false}){Text(label("Annuler","Cancel"))}}else OutlinedButton(onClick={confirmApply=true}){Text(label("Candidater","Apply"))}}
                    if(row.category=="INSTITUTION_SELECT")OutlinedButton(onClick={onAction("institutionSelect",row.id.removePrefix("institution-"))},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("Sélectionner","Select"))}
                    if(row.category=="THEME"&&!data.providerWriteLocked){listOf("light","dark","system").forEach{value->FilterChip(selected=row.detail==value,onClick={onAction("partnerTheme",value)},label={Text(when(value){"light"->label("Jour","Light");"dark"->label("Nuit","Dark");else->label("Système","System")})})}}
                    if(row.category=="LANGUAGE"&&!data.providerWriteLocked){listOf("fr","en").forEach{value->FilterChip(selected=row.detail==value,onClick={onAction("partnerLanguage",value)},label={Text(if(value=="fr")"Français" else "English")})}}
                    if(row.category=="SECURITY"&&!data.providerWriteLocked)OutlinedButton(onClick={onAction("partnerPassword","")}){Text(label("Changer mon mot de passe","Change password"))}
                    if(row.category=="SIGNOUT"&&!data.providerWriteLocked){var confirmLogout by remember(row.id){mutableStateOf(false)};if(confirmLogout){Button(onClick={if(data.route=="/partner/settings")onAction("partnerLogout","") else onAction("institutionLogout","")}){Text(label("Confirmer la déconnexion","Confirm sign out"))};TextButton(onClick={confirmLogout=false}){Text(label("Annuler","Cancel"))}}else OutlinedButton(onClick={confirmLogout=true}){Text(label("Se déconnecter","Sign out"))}}
                    if(row.href!=null&&data.allowed)AlphaImmersiveButton(onClick={onAction("navigate",row.href)},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("Consulter","View"))}
                }}}
                if(data.rows.any{it.category=="PAYOUT_EDIT"}&&!data.providerWriteLocked)item{NativeB6PayoutForm(lang,onAction,data.payoutDetails)}
                if(data.rows.any{it.category=="BA_DRAFT"}&&!data.providerWriteLocked)item{NativeBaProofForm(data,lang,onAction)}
                if(NativeB6CatalogContract.baRoute(data.route)){
                    data.baAgreement?.let{agreement->item{NativeBaAgreementCard(agreement,lang)}}
                    item{OutlinedButton(onClick={onAction("baBack","")},enabled=data.allowed,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("Retour à mon espace Partner","Back to my Partner workspace"))}}
                }
                data.providerPage?.let{p->item{Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.SpaceBetween){OutlinedButton(enabled=p.hasPrevious,onClick={onAction("providerPage",(p.page-1).toString())}){Text(label("Précédent","Previous"))};Text(label("Page ","Page ")+p.page);OutlinedButton(enabled=p.hasNext&&p.page<99999,onClick={onAction("providerPage",(p.page+1).toString())}){Text(label("Suivant","Next"))}}}}
                data.commissionPage?.let{p->item{Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.SpaceBetween){OutlinedButton(enabled=p.hasPrevious,onClick={onAction("commissionPage",(p.page-1).toString())}){Text(label("Précédent","Previous"))};Text(label("Page ","Page ")+p.page);OutlinedButton(enabled=p.hasNext,onClick={onAction("commissionPage",(p.page+1).toString())}){Text(label("Suivant","Next"))}}}}
                data.campusPage?.let{p->item{Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.SpaceBetween){OutlinedButton(enabled=p.hasPrevious,onClick={onAction("campusPage","${p.page-1}:${p.category}")}){Text(label("Précédent","Previous"))};Text(label("Page ","Page ")+p.page);OutlinedButton(enabled=p.hasNext&&p.page<9999,onClick={onAction("campusPage","${p.page+1}:${p.category}")}){Text(label("Suivant","Next"))}}}}
                if(data.truncated&&data.campusPage?.hasNext!=true)item{Text(label("Résultats partiels. Consultez la vue complète.","Partial results. See full view."))}
                if(data.route=="/campus"){item{OutlinedButton(onClick={onAction("cv","")}){Text(label("Mes CV","My CVs"))}};item{OutlinedButton(onClick={onAction("community","")}){Text(label("Communautés","Communities"))}};item{OutlinedButton(onClick={onAction("jobs","")}){Text(label("Toutes les offres","All jobs"))}}}
                if(data.route=="/events")item{OutlinedButton(onClick={onAction("createEvent","")}){Text(label("Créer un événement","Create an event"))}}
                if(data.route=="/bons-plans"){item{OutlinedButton(onClick={onAction("campus","")}){Text("Campus")}};item{OutlinedButton(onClick={onAction("community","")}){Text("Community")}};item{OutlinedButton(onClick={onAction("mobility","")}){Text("Mobility")}};item{OutlinedButton(onClick={onAction("events","")}){Text("Events")}}}
                if(providerList&&data.route.startsWith("/bons-plans/mobility/partner/")){
                    val role=data.providerRole?:NativeB6ProviderContract.routes[data.route]?:NativeB6ProviderContract.serviceRoles[data.route]?:""
                    val links=(setOf("/bons-plans/mobility/partner/dashboard")+NativeB6ProviderContract.workspaceLinks(role)).filter{it!=data.route}
                    items(links,key={it}){path->OutlinedButton(onClick={onAction("providerNavigate",path)},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(when(path.substringAfterLast("/")){"dashboard"->label("Tableau de bord","Dashboard");"dossiers"->label("Dossiers","Cases");"financements"->label("Financements","Funding");"rapports"->label("Rapports","Reports");"demandes"->label("Demandes","Requests");"logements"->label("Logements","Housing");"trajets"->label("Trajets","Journeys");else->label("Validations","Validations")})}}
                }
                if(data.route in NativeB6CatalogContract.mobilityRoutes){item{OutlinedButton(onClick={onAction("mobilityStatus","")}){Text(label("Suivi","Status"))}};item{OutlinedButton(onClick={onAction("mobilityPrograms","")}){Text(label("Programmes","Programs"))}};item{OutlinedButton(onClick={onAction("mobilityPass","")}){Text("Pass")}};item{OutlinedButton(onClick={onAction("mobilityRequest","")}){Text(label("Demande","Request"))}}}
                if(communityDetail||eventDetail)item{OutlinedButton(onClick={onAction("backCatalog","")}){Text(label("Retour au catalogue","Back to catalog"))}}
                item{OutlinedButton(onClick={onAction("catalogRefresh","")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("Actualiser","Refresh"))}}
                item{Button(onClick={onAction("web","")},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("Vue complète","Full view"))}}
            }
        }
    }
}
