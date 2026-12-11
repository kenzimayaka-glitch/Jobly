"use client";
import {useEffect,useRef,useState} from "react";
import {useRouter} from "next/navigation";
import {getSupabaseClient} from "@/lib/supabase";
import {useI18n} from "@/lib/i18n";
import {useTheme} from "./ThemeProvider";
import {useAndroidAlphaNavigation} from "@/components/useAndroidAlphaNavigation";

import {useNativeAlphaTabs} from "@/components/useNativeAlphaTabs";
import {providerRoute,providerRoles,providerServiceRoles,fetchProviderCatalog,providerAction,sendProviderAction,providerServiceDraft,publishProviderService,verifyProviderNavigation} from "./native-b6-provider";
import {fetchNativeExtra,nativeExtraRoute,validateEventDraft,socialRequest,sendSocial,mobilityPrefix,validateMobilityDraft} from "./native-b6-actions";
import {mobilitySubmissionId,submitNativeMobilityRequest,verifyNativeMobilityRequest} from "./native-mobility-submission";
import {beginMobilityAttempt,pendingMobilityAttempt,finishMobilityAttempt,clearMobilitySession} from "@/lib/mobility-client-session";
import {signOutJoblyAccount} from "@/lib/account-session-client";
import {commentThreadEndpoint,fetchCommentThread} from "./native-b6-comments";
import {parseCampusPage,type CampusPageRequest} from "@/lib/campus-page";
import {workspaceRoute,fetchWorkspaceCatalog,parsePayoutDraft,saveNativePayout,type WorkspaceRoute} from "./native-b6-workspaces";
import {baRoute,paymentRoute,fetchResidualCatalog,parseBaDraft,parsePaymentDraft,type NativeBaAgreement} from "./native-b6-residual";
import {createPaymentProofTransfer,submitAndroidPaymentProof} from "./native-android-payment-proof";
import {createBaProofTransfer,submitAndroidBaProof} from "./native-android-ba-proof";
import {parseAndroidEvent,createAndroidEvent} from "./native-android-event-create";
import {createProviderKycTransfer,registerAndroidProvider} from "./native-android-provider-registration";
type Route=WorkspaceRoute|"/partner/onboarding"|"/partner/kyc"|`/events/payment/${string}`|`/bons-plans/mobility/partner/${string}`|"/bons-plans/mobility"|"/campus"|"/communities"|"/events"|"/bons-plans"|`/communities/${string}`|`/events/${string}`|`/bons-plans/mobility/talent/${string}`;
type Bridge={postMessage:(message:string)=>void;onmessage:((event:MessageEvent)=>void)|null};
type Row={id:string;category:string;title:string;detail:string;href:string|null;memberCount:number|null;postCount:number|null;reacted?:boolean;saved?:boolean};
type Catalog={route:Route;rows:Row[];truncated:boolean;allowed:boolean;institutionsUnavailable:boolean;heading?:string;summary?:string;membership?:"MEMBER"|"NONE"|"BANNED"|"LOCKED"|"UNAVAILABLE";hasMedia?:boolean;hasRegistration?:boolean;eventRegistrationUrl?:string;qr?:string[];providerRole?:string;campusPage?:{page:number;category:string;hasPrevious:boolean;hasNext:boolean};commentThread?:Awaited<ReturnType<typeof fetchCommentThread>>;payoutDetails?:{provider:string|null;phone:string|null};commissionPage?:{page:number;hasPrevious:boolean;hasNext:boolean};referralKyc?:string;passState?:"LOCKED"|"READY"|"EXHAUSTED"|"UNAVAILABLE";passCode?:string;passUsages?:number;actionNotice?:string;providerPage?:{page:number;hasPrevious:boolean;hasNext:boolean};providerWriteLocked?:boolean;loadFailure?:boolean;loading?:boolean;baAgreement?:NativeBaAgreement};
const idPattern=/^[A-Za-z0-9_-]{1,140}$/;
// State-machine coverage only; does not certify complete Compose parity in the route registry.
const b6ResidualStateRoutes=new Set(["/bons-plans/mobility","/bons-plans/mobility/partner/dashboard","/bons-plans/mobility/talent/request","/bons-plans/mobility/talent/status","/partner/settings","/partner","/partner/payment","/partner/kyc","/partner/onboarding","/institution/mobility"]);
const b6NextReadRoutes=new Set(["/campus","/communities","/events","/institution"]);
const completeB6Route=(route:string)=>route==="/events/create"||paymentRoute(route)||b6NextReadRoutes.has(route)||b6ResidualStateRoutes.has(route)||route==="/partner/profile"||route==="/partner/referral"||route===mobilityPrefix+"programs"||providerRoute(route)&&!route.endsWith("/dashboard");
const clean=(value:unknown,max:number)=>typeof value==="string"?value.replace(/[\x00-\x1f\x7f-\x9f]/g," ").trim().slice(0,max):"";
const count=(value:unknown)=>typeof value==="number"&&Number.isInteger(value)&&value>=0&&value<=2147483647?value:null;
const records=(value:unknown):Record<string,unknown>[]=>Array.isArray(value)?value.filter(x=>x&&typeof x==="object"&&!Array.isArray(x)):[];
function makeCatalog(route:Route,primary:Record<string,unknown>,institutions:Record<string,unknown>|null):Catalog{
 const rows:Row[]=[];const seen=new Set<string>();let dropped=false;
 function add(row:Row){if(!row.title||seen.has(row.id)||rows.length>=200){dropped=true;return;}seen.add(row.id);rows.push(row);}
 if(route==="/campus"){
  for(const item of records(primary.items)){
   const id=typeof item.id==="string"?item.id:"";const source=item.source;const category=item.category;
   if(!idPattern.test(id)||(source!=="discovery"&&source!=="recruiter")||typeof category!=="string"||!["INTERNSHIP","ALTERNANCE","STUDENT_JOB"].includes(category)){dropped=true;continue;}
   add({id:source+"-"+id,category,title:clean(item.title,300),detail:[clean(item.companyName,180),clean(item.location,160),clean(item.contractType,80),clean(item.remoteMode,80),clean(item.description,440)].filter(Boolean).join(" · ").slice(0,1000),href:"/jobs/"+id+"?source="+source,memberCount:null,postCount:null});
  }
  for(const item of records(institutions?.institutions)){
   const id=typeof item.id==="string"?item.id:"";if(!idPattern.test(id)){dropped=true;continue;}
   add({id:"institution-"+id,category:"INSTITUTION",title:clean(item.name,300),detail:[clean(item.city,160),clean(item.type,100),item.isMember===true?"✓":""].filter(Boolean).join(" · "),href:null,memberCount:count(item.memberCount),postCount:null});
  }
 }else if(route==="/communities"){
  for(const item of records(primary.communities)){
   const id=typeof item.id==="string"?item.id:"";if(!idPattern.test(id)){dropped=true;continue;}
   add({id,category:clean(item.category,100),title:clean(item.name,300),detail:[clean(item.description,700),clean(item.city,120),clean(item.country,100)].filter(Boolean).join(" · ").slice(0,1000),href:"/communities/"+id,memberCount:count(item.memberCount),postCount:count(item.postCount)});
  }
 }else if(route==="/events"){
  const featured=records(primary.featured),recommended=records(primary.recommended),all=records(primary.events);
  const featuredIds=new Set(featured.map(x=>x.id)),recIds=new Set(recommended.map(x=>x.id));
  const eventRows=new Map<unknown,Record<string,unknown>>();
  for(const item of [...all,...recommended,...featured])if(item.status==="PUBLISHED")eventRows.set(item.id,item);
  for(const item of eventRows.values()){
   const id=typeof item.id==="string"?item.id:"";if(!idPattern.test(id)){dropped=true;continue;}
   const category=featuredIds.has(id)?"FEATURED":recIds.has(id)?"RECOMMENDED":clean(item.domain,100)||"EVENT";
   add({id,category,title:clean(item.title,300),detail:[clean(item.startAt,40),clean(item.city,160),clean(item.organizerName,180),clean(item.description,580)].filter(Boolean).join(" · ").slice(0,1000),href:"/events/"+id,memberCount:null,postCount:null});
  }
 }else{
  for(const item of records(primary.items)){
   const id=typeof item.id==="string"?item.id:"";if(!idPattern.test(id)){dropped=true;continue;}
   add({id,category:clean(item.category,100),title:clean(item.title,300),detail:[clean(item.description,800),clean(item.city,100),clean(item.country,80)].filter(Boolean).join(" · ").slice(0,1000),href:null,memberCount:count(item.likeCount),postCount:count(item.commentCount),reacted:typeof item.viewerLiked==="boolean"?item.viewerLiked:undefined,saved:typeof item.viewerSaved==="boolean"?item.viewerSaved:undefined});
  }
 }
 const access=primary.access as {allowed?:unknown}|undefined;
 return {route,rows,truncated:dropped||(route==="/campus"&&typeof primary.totalAvailable==="number"&&primary.totalAvailable>records(primary.items).length),allowed:route!=="/communities"||access?.allowed===true,institutionsUnavailable:route==="/campus"&&!institutions};
}
function detailRoute(route:Route){const m=/^\/(communities|events)\/([A-Za-z0-9_-]{1,140})$/.exec(route);return m&&route!=="/events/create"?{kind:m[1],id:m[2]}:null;}
function asRecord(value:unknown):Record<string,unknown>{return value&&typeof value==="object"&&!Array.isArray(value)?value as Record<string,unknown>:{};}
async function fetchDetail(route:Route,detail:{kind:string;id:string},opts:RequestInit):Promise<Catalog>{
 const rows:Row[]=[];let truncated=false;
 const add=(row:Row)=>{if(rows.length>=100||rows.some(r=>r.id===row.id)){truncated=true;return;}rows.push(row);};
 const base={route,rows,truncated:false,allowed:true,institutionsUnavailable:false};
 if(detail.kind==="events"){
  const url="/api/events/"+detail.id;
  const r=await fetch(url,opts);if(!r.ok)throw Error("event unavailable");
  const item=asRecord(asRecord(await r.json()).event);
  if(item.id!==detail.id||item.status!=="PUBLISHED"||!clean(item.title,300))throw Error("invalid event");
  for(const [id,value] of [["date",item.startAt],["end-date",item.endAt],["location",item.venue||item.city||item.mode],["organizer",item.organizerName],["domain",item.domain],["audience",Array.isArray(item.audience)?item.audience.filter(x=>typeof x==="string").join(" · "):""]] as const){
   const text=clean(value,1000);if(text)add({id,category:"EVENT_INFO",title:id,detail:text,href:null,memberCount:null,postCount:null});
  }
  try{const x=await fetch(url+"/ecosystem",opts);if(x.ok){const d=asRecord(await x.json());if(d.eventId===detail.id)for(const item of records(asRecord(d.ecosystem).consumers)){const id=clean(item.key,100);if(!idPattern.test(id)){truncated=true;continue;}add({id:"eco-"+id,category:"ECOSYSTEM",title:id,detail:clean(item.reason,1000),href:null,memberCount:null,postCount:null});}}else truncated=true;}catch{truncated=true;}
  let eventRegistrationUrl:string|undefined;
  if(typeof item.registrationUrl==="string"&&item.registrationUrl.length<=2000&&!/[\x00-\x20\x7f]/.test(item.registrationUrl)){
   try{const u=new URL(item.registrationUrl);if(u.protocol==="https:"&&u.hostname&&!u.username&&!u.password&&!u.hash&&u.port===""&&u.href.length<=2000)eventRegistrationUrl=u.href;}catch{}
  }
  return {...base,truncated:truncated||(typeof item.description==="string"&&item.description.length>4000),heading:clean(item.title,300),summary:clean(item.description,4000),hasMedia:typeof item.mediaUrl==="string"&&!!item.mediaUrl,hasRegistration:typeof item.registrationUrl==="string"&&!!item.registrationUrl,...(eventRegistrationUrl?{eventRegistrationUrl}:{})};
 }
 const r=await fetch("/api/community?id="+encodeURIComponent(detail.id),opts);if(!r.ok)throw Error("community unavailable");
 const data=asRecord(await r.json()),item=records(data.communities).find(x=>x.id===detail.id);
 if(!item||!clean(item.name,300))throw Error("community missing");
 const allowed=asRecord(data.access).allowed===true;
 let membership:NonNullable<Catalog["membership"]>=!allowed?"LOCKED":item.membershipRole==="BANNED"?"BANNED":item.isMember===true?"MEMBER":"NONE";
 if(membership==="MEMBER"){
  const posts=await fetch("/api/community/"+detail.id+"/posts",opts);
  if(!posts.ok){membership="UNAVAILABLE";}else{
   for(const p of records(asRecord(await posts.json()).posts)){
    const id=typeof p.id==="string"?p.id:"";if(!idPattern.test(id)||p.communityId!==detail.id||p.status!=="PUBLISHED"){truncated=true;continue;}
    const author=asRecord(p.author);
    add({id,category:"POST",title:clean(author.displayName||author.username,180)||"Publication",detail:clean(p.content,4000),href:null,memberCount:count(p.reactionCount),postCount:count(p.commentCount),reacted:typeof p.viewerReacted==="boolean"?p.viewerReacted:undefined});
   }
  }
 }
 return {...base,truncated,allowed,heading:clean(item.name,300),summary:clean(item.description,4000),membership};
}
export default function NativeB6CatalogPreview({route,onCommunityChanged,onEventDraft,onMobilityDraft,institutionId,onBaDraft,onPaymentDraft,onInstitutionSelect,onInstitutionLogout,onPayoutSaved,providerOnboarding=false}:{route:Route;providerOnboarding?:boolean;onPayoutSaved?:(draft:{provider:string;phone:string})=>void;onInstitutionSelect?:(id:string)=>void;onInstitutionLogout?:()=>Promise<void>;onBaDraft?:(draft:NonNullable<ReturnType<typeof parseBaDraft>>)=>void;onPaymentDraft?:(draft:NonNullable<ReturnType<typeof parsePaymentDraft>>)=>void;institutionId?:string;onCommunityChanged?:()=>void;onEventDraft?:(draft:NonNullable<ReturnType<typeof validateEventDraft>>)=>void;onMobilityDraft?:(draft:NonNullable<ReturnType<typeof validateMobilityDraft>>,applicationId:string)=>void}){
 const alpha=useAndroidAlphaNavigation(),router=useRouter(),{lang,setLang}=useI18n();
 const {mode:themeMode,setThemeMode}=useTheme();
 const closeRef=useRef<(()=>void)|null>(null),epoch=useRef(0),ownerRef=useRef<string|null>(null),abortRef=useRef<AbortController|null>(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[retrySerial,setRetrySerial]=useState(0);
 const handshakeRetries=useRef(0);
 const inFlight=useRef(false),uncertain=useRef(false),autoOpened=useRef<string|null>(null);
 const detail=detailRoute(route);
 const en=lang==="en";
 const needsShell=providerOnboarding||baRoute(route)||paymentRoute(route)||route==="/events"||route==="/bons-plans"||!!detail||nativeExtraRoute(route);
 const standaloneReady=useNativeAlphaTabs(alpha&&needsShell,providerOnboarding?"mobility-onboarding":baRoute(route)?"partner":"talent",route,lang);
 useEffect(()=>{
  const clear=()=>{epoch.current++;ownerRef.current=null;abortRef.current?.abort();abortRef.current=null;closeRef.current?.();setBusy(false);};
  const sub=getSupabaseClient().auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"||(ownerRef.current&&session?.user.id!==ownerRef.current)){clearMobilitySession();clear();}});
  const offline=()=>{if(inFlight.current&&completeB6Route(route))uncertain.current=true;clear();if(completeB6Route(route)&&!uncertain.current){autoOpened.current=null;setRetrySerial(v=>v+1);}};
  const revoke=()=>{clearMobilitySession();clear();};
  window.addEventListener("jobly:device-session-revoked",revoke);window.addEventListener("pagehide",clear);window.addEventListener("offline",offline);
  return()=>{clear();sub.data.subscription.unsubscribe();window.removeEventListener("jobly:device-session-revoked",revoke);window.removeEventListener("pagehide",clear);window.removeEventListener("offline",offline);};
 },[route,institutionId]);
 async function open(campusRequest:CampusPageRequest={page:1,category:"ALL"},thread?:string,paymentPage=1,payoutNotice?:string,refresh=false,expectedOwner?:string,providerPage=1,providerWriteLocked=false){
  if((busy&&!refresh)||inFlight.current||(uncertain.current&&!providerWriteLocked)||closeRef.current||(!navigator.onLine&&!completeB6Route(route))||(needsShell&&!standaloneReady))return;
  const bridge=(window as unknown as {joblyNativeJobs?:Bridge}).joblyNativeJobs;if(!bridge||location.pathname!==route||location.search||location.hash)return;
  autoOpened.current=route;setBusy(true);setError("");const ticket=++epoch.current;const ctrl=new AbortController();abortRef.current=ctrl;
  const offlineAtStart=!navigator.onLine;
  const active=()=>epoch.current===ticket&&!ctrl.signal.aborted&&(navigator.onLine||offlineAtStart&&completeB6Route(route))&&location.pathname===route&&!location.search&&!location.hash;
  try{
   const session=(await getSupabaseClient().auth.getSession()).data.session;
   if(!active())return;if(!session?.user.id||(expectedOwner&&session.user.id!==expectedOwner))throw Error("session");
   const owner=session.user.id;ownerRef.current=owner;
   const opts={headers:{Authorization:"Bearer "+session.access_token},signal:ctrl.signal,cache:"no-store" as const};
   const started=Date.now();const nonce=crypto.randomUUID();let connected=false;let timer:number|undefined;
   let loadingSent=false;
   if(completeB6Route(route)){
    const loadingClose=()=>{window.clearTimeout(timer);try{bridge.postMessage(JSON.stringify({type:"close",owner,nonce}));}catch{}if(bridge.onmessage===loadingReceive)bridge.onmessage=null;if(closeRef.current===loadingClose)closeRef.current=null;ctrl.abort();};
    const loadingReceive=(event:MessageEvent)=>{try{const msg=JSON.parse(String(event.data));if(msg.nonce!==nonce||!active()||closeRef.current!==loadingClose)return;if(msg.action==="ready"){connected=true;window.clearTimeout(timer);handshakeRetries.current=0;}else if(msg.action==="paymentBack"&&paymentRoute(route)&&msg.value===""){loadingClose();setBusy(false);router.push("/events");}else if(msg.action==="closed"||msg.action==="web"){loadingClose();setBusy(false);}}catch{loadingClose();}};
    closeRef.current=loadingClose;bridge.onmessage=loadingReceive;
    timer=window.setTimeout(()=>{if(closeRef.current!==loadingClose||connected)return;loadingClose();if(handshakeRetries.current<2&&!uncertain.current){handshakeRetries.current++;autoOpened.current=null;setRetrySerial(v=>v+1);}else setError(en?"Native view unavailable. Use the full view.":"Vue native indisponible. Utilisez la vue complète.");setBusy(false);},3000);
    try{bridge.postMessage(JSON.stringify({type:"open",owner,nonce,lang,expiresAt:started+120000,snapshot:{route,rows:[],truncated:false,allowed:false,institutionsUnavailable:false,heading:en?"Loading":"Chargement",summary:"",loading:true}}));loadingSent=true;}catch{loadingClose();return;}
   }
   const endpoint:Record<string,string>={"/campus":"/api/campus/opportunities","/communities":"/api/community","/events":"/api/events","/bons-plans":"/api/bon-plans?limit=50"};
   let snapshot:Catalog;let mobilityRequestId:string|null=null;
   try{
   if(offlineAtStart&&completeB6Route(route)){snapshot={route,rows:[],truncated:false,allowed:false,institutionsUnavailable:false,heading:en?"Offline":"Hors connexion",summary:en?"Reconnect and refresh to verify your information.":"Reconnectez-vous puis actualisez pour vérifier vos informations.",loadFailure:true};}
   else if(baRoute(route)||paymentRoute(route)){snapshot={...await fetchResidualCatalog(route,opts,lang),route};}
   else if(workspaceRoute(route)){snapshot={...await fetchWorkspaceCatalog(route,opts,lang,institutionId,paymentPage,payoutNotice),route};}
   else if(providerRoute(route)){snapshot={...await fetchProviderCatalog(route,opts,providerPage,providerOnboarding),route};}
   // Lock survives authoritative refresh after an uncertain write, including profile and programs.
   else if(nativeExtraRoute(route)){const extra=await fetchNativeExtra(route,opts,route===mobilityPrefix+"programs"?providerPage:undefined,owner);snapshot={...extra.snapshot,route};mobilityRequestId=extra.requestId;}
   else if(detail){snapshot=await fetchDetail(route,detail,opts);}
   else{
    const url=endpoint[route];if(!url)throw Error("route");
    const primary=await fetch(route==="/campus"?url+"?page="+campusRequest.page+"&category="+campusRequest.category:url,opts);if(!primary.ok)throw Error("unavailable");const data=await primary.json();
    if(!active())return;
    let institutions:Record<string,unknown>|null=null;
    if(route==="/campus"){try{const r=await fetch("/api/campus/institutions",opts);if(r.ok)institutions=await r.json();}catch{}}
    snapshot=makeCatalog(route,data,institutions);
    if(route==="/campus"){const pagination=asRecord(data.pagination);if(pagination.page!==campusRequest.page||pagination.category!==campusRequest.category||typeof pagination.hasPrevious!=="boolean"||typeof pagination.hasNext!=="boolean"||pagination.hasPrevious!==(campusRequest.page>1))throw Error("campus-page");snapshot.campusPage={page:campusRequest.page,category:campusRequest.category,hasPrevious:pagination.hasPrevious,hasNext:pagination.hasNext};}
   }
   }catch(error){if(!completeB6Route(route)||!active())throw error;snapshot={route,rows:[],truncated:false,allowed:false,institutionsUnavailable:false,heading:en?"Unable to load":"Chargement indisponible",summary:en?"Refresh to verify your information.":"Actualisez pour vérifier vos informations.",loadFailure:true,...(providerWriteLocked?{providerWriteLocked:true}:{})};}
   if(route===mobilityPrefix+"request"&&!snapshot.loadFailure){
     const pending=pendingMobilityAttempt(owner);
     if(pending){let verified=false;try{verified=await verifyNativeMobilityRequest(pending.id,pending.applicationId,session.access_token);}catch{}
      if(verified&&active()&&(await getSupabaseClient().auth.getSession()).data.session?.user.id===owner){finishMobilityAttempt(owner,pending.id,true);snapshot.allowed=false;snapshot.rows=snapshot.rows.filter(r=>r.category!=="OFFER");snapshot.summary=en?"Request confirmed. Open Mobility status.":"Dossier confirmé. Ouvrez le suivi Mobility.";}
      else{snapshot.providerWriteLocked=true;snapshot.actionNotice=en?"A previous request is unconfirmed. Refresh or contact support.":"Une demande précédente reste à vérifier. Actualisez ou contactez l’assistance.";}
     }
    }
    if(route==="/partner/settings"&&snapshot.allowed&&!snapshot.loadFailure){
    const settingsRow=(id:string,category:string,title:string,detail=""):Row=>({id,category,title,detail,href:null,memberCount:null,postCount:null});
    snapshot.rows.push(settingsRow("native-theme","THEME",en?"Appearance":"Apparence",themeMode),settingsRow("native-language","LANGUAGE",en?"Language":"Langue",lang),settingsRow("native-password","SECURITY",en?"Change password":"Changer mon mot de passe"),settingsRow("native-signout","SIGNOUT",en?"Sign out":"Se déconnecter"));
   }
   if(providerWriteLocked&&completeB6Route(route))snapshot.providerWriteLocked=true;
   if(payoutNotice&&!snapshot.loadFailure&&!["/partner/profile","/partner/payment"].includes(route))snapshot.actionNotice=payoutNotice;
   if(thread)snapshot.commentThread=await fetchCommentThread(route,thread,snapshot,opts);
   if(!active()||(await getSupabaseClient().auth.getSession()).data.session?.user.id!==owner||!active())return;
   const expiresAt=started+(route===mobilityPrefix+"pass"?30000:120000);if(expiresAt<=Date.now())throw Error("expired");
   window.clearTimeout(timer);
   const receiptTransfer=createPaymentProofTransfer(),baTransfer=createBaProofTransfer(),providerTransfer=createProviderKycTransfer();
   const baExpiryTimer=baRoute(route)||providerOnboarding?window.setTimeout(()=>{baTransfer.clear();providerTransfer.clear();},Math.max(0,expiresAt-Date.now())):undefined;
   const close=()=>{receiptTransfer.clear();baTransfer.clear();providerTransfer.clear();window.clearTimeout(baExpiryTimer);window.clearTimeout(timer);try{bridge.postMessage(JSON.stringify({type:"close",owner,nonce}));}catch{}if(bridge.onmessage===receive)bridge.onmessage=null;if(closeRef.current===close)closeRef.current=null;};
   const receive=async(event:MessageEvent)=>{try{
    const msg=JSON.parse(String(event.data));if(closeRef.current!==close||!active()||msg.nonce!==nonce)return;
    if(msg.action==="ready"){connected=true;window.clearTimeout(timer);handshakeRetries.current=0;return;}
    if(msg.action==="web"||msg.action==="closed"){close();if(msg.action==="closed"&&completeB6Route(route)&&!uncertain.current)autoOpened.current=null;return;}
    if(!connected||!navigator.onLine)return;
    if(paymentRoute(route)&&msg.action==="paymentBack"&&msg.value===""&&!inFlight.current){
     const fresh=(await getSupabaseClient().auth.getSession()).data.session;
     if(closeRef.current!==close||!active()||fresh?.user.id!==owner){close();return;}
     close();router.push("/events");return;
    }
    if(expiresAt<=Date.now()&&!(route===mobilityPrefix+"pass"&&msg.action==="passRefresh"&&msg.value==="")&&!(completeB6Route(route)&&msg.action==="catalogRefresh"&&msg.value===""))return;
    if(msg.action==="commentsOpen"||msg.action==="commentsBack"){
     if(inFlight.current||typeof msg.value!=="string"||!(msg.action==="commentsOpen"?commentThreadEndpoint(route,msg.value,snapshot):msg.value===""&&snapshot.commentThread))return;
     inFlight.current=true;try{const fresh=(await getSupabaseClient().auth.getSession()).data.session;if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}close();inFlight.current=false;void open(campusRequest,msg.action==="commentsOpen"?msg.value:undefined);}finally{inFlight.current=false;}return;
    }
    if(route==="/campus"&&msg.action==="campusPage"&&snapshot.campusPage){
     if(inFlight.current||typeof msg.value!=="string"||msg.value.length>60)return;const [page,category,extra]=msg.value.split(":");const next=parseCampusPage(page,category);const current=snapshot.campusPage;
     if(extra!==undefined||!next||!(next.category!==current.category?next.page===1:(next.page===current.page+1&&current.hasNext)||(next.page===current.page-1&&current.hasPrevious)))return;
     inFlight.current=true;try{const fresh=(await getSupabaseClient().auth.getSession()).data.session;if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}close();inFlight.current=false;void open(next);}finally{inFlight.current=false;}return;
    }
    if(route==="/partner/settings"&&["partnerTheme","partnerLanguage","partnerPassword","partnerLogout"].includes(msg.action)){
     if(inFlight.current||uncertain.current||!snapshot.allowed||snapshot.providerWriteLocked||typeof msg.value!=="string")return;
     const category=msg.action==="partnerTheme"?"THEME":msg.action==="partnerLanguage"?"LANGUAGE":msg.action==="partnerPassword"?"SECURITY":"SIGNOUT";
     if(!snapshot.rows.some(r=>r.category===category)||(category==="THEME"?!["light","dark","system"].includes(msg.value):category==="LANGUAGE"?!["fr","en"].includes(msg.value):msg.value!==""))return;
     inFlight.current=true;
     try{
      const fresh=(await getSupabaseClient().auth.getSession()).data.session;if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}
      if(msg.action==="partnerTheme"){setThemeMode(msg.value as "light"|"dark"|"system");return;}
      close();
      if(msg.action==="partnerLanguage"){setLang(msg.value as "fr"|"en");window.location.reload();return;}
      if(msg.action==="partnerPassword"){router.push("/auth/reset-password");return;}
      const {error}=await signOutJoblyAccount();if(error){setError(en?"Sign out failed. Try again.":"Déconnexion impossible. Réessayez.");return;}
      router.replace("/");
     }catch{if(active()){close();setError(en?"Action unavailable.":"Action indisponible.");}}finally{inFlight.current=false;}
     return;
    }
    if(route==="/institution"&&(msg.action==="institutionSelect"||msg.action==="institutionLogout")){
     if(inFlight.current||!snapshot.allowed)return;
     const selection=msg.action==="institutionSelect";const selected=typeof msg.value==="string"?msg.value:"";
     if(selection?(!onInstitutionSelect||!snapshot.rows.some(r=>r.category==="INSTITUTION_SELECT"&&r.id==="institution-"+selected)):(!onInstitutionLogout||selected!==""||!snapshot.rows.some(r=>r.category==="SIGNOUT")))return;
     inFlight.current=true;
     try{const fresh=(await getSupabaseClient().auth.getSession()).data.session;if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}
      if(selection){const check=await fetchWorkspaceCatalog("/institution",{headers:{Authorization:"Bearer "+fresh.access_token},cache:"no-store",signal:ctrl.signal},lang,selected);if(!check.allowed||closeRef.current!==close||!active()||(await getSupabaseClient().auth.getSession()).data.session?.user.id!==owner)return;close();onInstitutionSelect?.(selected);}
      else{close();await onInstitutionLogout?.();}
     }catch{if(active()){close();setError(en?"Action unavailable.":"Action indisponible.");}}finally{inFlight.current=false;}
     return;
    }
    if(route==="/partner/payment"&&msg.action==="commissionPage"&&snapshot.commissionPage){
     const page=typeof msg.value==="string"&&/^[1-9][0-9]{0,2}$/.test(msg.value)&&Number(msg.value)<=400?Number(msg.value):0;const p=snapshot.commissionPage;
     if(inFlight.current||!((page===p.page-1&&p.hasPrevious)||(page===p.page+1&&p.hasNext)))return;
     inFlight.current=true;try{const fresh=(await getSupabaseClient().auth.getSession()).data.session;if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}close();inFlight.current=false;void open(campusRequest,undefined,page,undefined,true,owner,1,providerWriteLocked);}finally{inFlight.current=false;}return;
    }
    if(msg.action==="providerPage"&&(providerRoute(route)||route===mobilityPrefix+"programs")&&snapshot.providerPage){
     const current=snapshot.providerPage;const next=typeof msg.value==="string"&&/^[1-9][0-9]{0,4}$/.test(msg.value)?Number(msg.value):0;
     if(inFlight.current||!((next===current.page+1&&current.hasNext)||(next===current.page-1&&current.hasPrevious)))return;
     inFlight.current=true;try{const fresh=(await getSupabaseClient().auth.getSession()).data.session;if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}close();inFlight.current=false;void open(campusRequest,undefined,1,undefined,true,owner,next,providerWriteLocked);}finally{inFlight.current=false;}return;
    }
    if(msg.action==="providerNavigate"&&providerRoute(route)&&!route.endsWith("/dashboard")&&typeof msg.value==="string"&&snapshot.allowed&&!snapshot.loadFailure){
     const prefix="/bons-plans/mobility/partner/";const key=route.slice(prefix.length);const role=snapshot.providerRole||providerRoles[key]||providerServiceRoles[key];
     const targets=role==="FINANCE"?["dashboard","dossiers","financements","rapports"]:role==="HOUSING"?["dashboard","demandes","logements","rapports"]:role==="TRANSPORT"?["dashboard","trajets","validations","rapports"]:[];
     if(msg.value===route||!targets.some(x=>prefix+x===msg.value))return;
     if(inFlight.current)return;
     inFlight.current=true;try{
      const fresh=(await getSupabaseClient().auth.getSession()).data.session;
      if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}
      if(!await verifyProviderNavigation(route,msg.value,role,{headers:{Authorization:"Bearer "+fresh.access_token},signal:ctrl.signal})){close();setError(en?"Provider access unavailable. Refresh to verify your access.":"Accès prestataire indisponible. Actualisez pour vérifier vos droits.");return;}
      if(closeRef.current!==close||!active()||(await getSupabaseClient().auth.getSession()).data.session?.user.id!==owner||!active()||expiresAt<=Date.now()){close();return;}
      close();router.push(msg.value);
     }catch{if(active()){close();setError(en?"Unable to verify provider access.":"Vérification des droits prestataire indisponible.");}}finally{inFlight.current=false;}return;
    }
    if(msg.action==="referralNavigate"&&route==="/partner/referral"&&snapshot.allowed&&["/partner/profile","/partner/payment","/partner/settings"].includes(msg.value)){
     const fresh=(await getSupabaseClient().auth.getSession()).data.session;if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}close();router.push(msg.value);return;
    }
    if(msg.action==="providerBack"&&providerRoute(route)&&!route.endsWith("/dashboard")&&msg.value===""){
     const fresh=(await getSupabaseClient().auth.getSession()).data.session;if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}close();router.push("/bons-plans/mobility/partner/dashboard");return;
    }
    if(msg.action==="catalogRefresh"&&msg.value===""&&route!==mobilityPrefix+"pass"){
     if(inFlight.current||(uncertain.current&&!providerWriteLocked))return;
     inFlight.current=true;try{const fresh=(await getSupabaseClient().auth.getSession()).data.session;if(closeRef.current!==close||!active()||fresh?.user.id!==owner||(expiresAt<=Date.now()&&!completeB6Route(route))){close();return;}close();inFlight.current=false;void open(campusRequest,thread,paymentPage,undefined,true,owner,completeB6Route(route)?1:providerPage,providerWriteLocked);}finally{inFlight.current=false;}return;
    }
    if(msg.action==="passRefresh"&&route===mobilityPrefix+"pass"&&msg.value===""){
     if(inFlight.current)return;
     inFlight.current=true;try{const fresh=(await getSupabaseClient().auth.getSession()).data.session;if(closeRef.current!==close||!active()||fresh?.user.id!==owner){close();return;}close();inFlight.current=false;void open(campusRequest,undefined,1,undefined,true,owner);}finally{inFlight.current=false;}return;
    }
    if(msg.action==="referralBack"&&route==="/partner/referral"&&msg.value===""){
     const fresh=(await getSupabaseClient().auth.getSession()).data.session;if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}close();router.push("/partner");return;
    }
    if(msg.action==="payoutSave"&&(route==="/partner/profile"||route==="/partner/payment")){
     const d=typeof msg.value==="string"?parsePayoutDraft(msg.value):null;if(!d||!snapshot.allowed||snapshot.providerWriteLocked||!snapshot.rows.some(r=>r.category==="PAYOUT_EDIT")||inFlight.current||uncertain.current)return;
     inFlight.current=true;
     try{const fresh=(await getSupabaseClient().auth.getSession()).data.session;if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}
      close();setBusy(true);setError("");setNotice("");const result=await saveNativePayout(d,fresh.access_token);if(!active())return;
      if(result.ok){const confirmed=(await getSupabaseClient().auth.getSession()).data.session;if(!active()||confirmed?.user.id!==owner)return;onPayoutSaved?.(d);const success=en?"Payment details saved. No transfer performed.":"Coordonnées enregistrées. Aucun transfert effectué.";setNotice(success);inFlight.current=false;void open(campusRequest,undefined,paymentPage,success,true,owner);}else if(result.uncertain){const message=en?"Result uncertain. Reload and verify.":"Résultat incertain. Rechargez et vérifiez.";uncertain.current=true;setError(message);if(route==="/partner/profile"||route==="/partner/payment"){inFlight.current=false;void open(campusRequest,undefined,paymentPage,message,true,owner,1,true);}}else {const refused=en?"Update refused. No transfer performed.":"Modification refusée. Aucun transfert effectué.";setError(refused);inFlight.current=false;void open(campusRequest,undefined,paymentPage,refused,true,owner);}
      onCommunityChanged?.();
     }catch{if(active()){const message=en?"Result uncertain. Reload and verify.":"Résultat incertain. Rechargez et vérifiez.";uncertain.current=true;setError(message);if(route==="/partner/profile"||route==="/partner/payment"){inFlight.current=false;void open(campusRequest,undefined,paymentPage,message,true,owner,1,true);}}}
     finally{inFlight.current=false;if(active())setBusy(false);}
     return;
    }
    if(paymentRoute(route)&&msg.action==="paymentOpenEvent"&&typeof msg.value==="string"&&idPattern.test(msg.value)&&snapshot.allowed&&snapshot.rows.some(r=>r.category==="PAYMENT_EVENT"&&r.detail===msg.value)&&!inFlight.current){
     const fresh=(await getSupabaseClient().auth.getSession()).data.session;
     if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}
     close();router.push("/events/"+msg.value);return;
    }
    if(baRoute(route)&&msg.action==="baBack"&&msg.value===""&&snapshot.allowed&&!inFlight.current){
     const fresh=(await getSupabaseClient().auth.getSession()).data.session;
     if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}
     close();router.push("/partner");return;
    }
    if(providerOnboarding&&route==="/bons-plans/mobility/partner/dashboard"&&["providerKycBegin","providerKycChunk","providerKycSubmit"].includes(msg.action)){
     if(typeof msg.value!=="string"||!snapshot.allowed||snapshot.providerWriteLocked||inFlight.current||uncertain.current||!snapshot.rows.some(r=>r.category==="PROVIDER_REGISTER"))return;
     let proof:ReturnType<typeof providerTransfer.receive>=null;
     try{proof=providerTransfer.receive(msg.action,msg.value);}catch{close();void open(campusRequest,undefined,1,en?"Document incomplete. Refresh.":"Document incomplet. Actualisez.",true,owner);return;}
     if(!proof)return;
     inFlight.current=true;
     try{
      const fresh=(await getSupabaseClient().auth.getSession()).data.session;
      const current=async()=>closeRef.current===close&&active()&&expiresAt>Date.now()&&(await getSupabaseClient().auth.getSession()).data.session?.user.id===owner;
      if(!fresh||fresh.user.id!==owner||!await current()){close();return;}
      const result=await registerAndroidProvider(proof,fresh.access_token,current,ctrl.signal);
      if(!active()||closeRef.current!==close)return;
      if(result==="uncertain")uncertain.current=true;
      const notice=result==="confirmed"?(en?"Application recorded. Review pending.":"Dossier enregistré. Examen en attente."):result==="refused"?(en?"Application refused.":"Dossier refusé."):(en?"Result uncertain. Verify before retrying.":"Résultat incertain. Vérifiez avant de réessayer.");
      close();inFlight.current=false;void open(campusRequest,undefined,1,notice,true,owner,1,result==="uncertain");
     }catch{if(active()&&closeRef.current===close){uncertain.current=true;close();inFlight.current=false;void open(campusRequest,undefined,1,en?"Result uncertain. Verify before retrying.":"Résultat incertain. Vérifiez avant de réessayer.",true,owner,1,true);}}finally{inFlight.current=false;}
     return;
    }
    if(baRoute(route)&&["baProofBegin","baProofChunk","baProofSubmit"].includes(msg.action)){
     if(typeof msg.value!=="string"||!snapshot.allowed||snapshot.providerWriteLocked||inFlight.current||uncertain.current||!snapshot.rows.some(r=>r.category==="BA_DRAFT"))return;
     let proof:ReturnType<typeof baTransfer.receive>=null;
     try{proof=baTransfer.receive(msg.action,msg.value);}catch{close();void open(campusRequest,undefined,1,en?"Identity transfer incomplete. Refresh before retrying.":"Transfert incomplet. Actualisez avant toute nouvelle tentative.",true,owner);return;}
     if(!proof)return;
     inFlight.current=true;
     try{
      const fresh=(await getSupabaseClient().auth.getSession()).data.session;
      const current=async()=>closeRef.current===close&&active()&&expiresAt>Date.now()&&(await getSupabaseClient().auth.getSession()).data.session?.user.id===owner;
      if(!fresh||fresh.user.id!==owner||!await current()){close();return;}
      const result=await submitAndroidBaProof(route,fresh.access_token,proof,current,ctrl.signal);
      if(!active()||closeRef.current!==close)return;
      const notice=result==="confirmed"?(en?"Application recorded. Human review pending.":"Dossier enregistré. Vérification humaine en attente."):result==="refused"?(en?"Application refused. Check your current status.":"Dossier refusé. Vérifiez votre statut."):(en?"Result uncertain. Verify before retrying.":"Résultat incertain. Vérifiez avant de réessayer.");
      if(result==="uncertain")uncertain.current=true;
      close();inFlight.current=false;void open(campusRequest,undefined,1,notice,true,owner,1,result==="uncertain");
     }catch{if(active()&&closeRef.current===close){uncertain.current=true;close();inFlight.current=false;void open(campusRequest,undefined,1,en?"Result uncertain. Verify before retrying.":"Résultat incertain. Vérifiez avant de réessayer.",true,owner,1,true);}}finally{inFlight.current=false;}
     return;
    }
    if(paymentRoute(route)&&["paymentProofBegin","paymentProofChunk","paymentProofSubmit"].includes(msg.action)){
     if(typeof msg.value!=="string"||!snapshot.allowed||snapshot.providerWriteLocked||inFlight.current||uncertain.current||!snapshot.rows.some(r=>r.category==="PAYMENT_DRAFT"))return;
     let proof:ReturnType<typeof receiptTransfer.receive>=null;
     try{proof=receiptTransfer.receive(msg.action,msg.value);}catch{
      const notice=en?"Receipt incomplete. Refresh before sending.":"Justificatif incomplet. Actualisez avant l’envoi.";
      close();void open(campusRequest,undefined,1,notice,true,owner);return;
     }
     if(!proof)return;
     inFlight.current=true;
     try{
      const fresh=(await getSupabaseClient().auth.getSession()).data.session;
      const current=async()=>closeRef.current===close&&active()&&expiresAt>Date.now()&&(await getSupabaseClient().auth.getSession()).data.session?.user.id===owner;
      if(!fresh||fresh.user.id!==owner||!await current()){close();return;}
      const result=await submitAndroidPaymentProof(route,fresh.access_token,proof,current,ctrl.signal);
      if(!active()||closeRef.current!==close)return;
      const notice=result==="confirmed"?(en?"Receipt recorded by JOBLY. Check the Finance status.":"Justificatif enregistré par JOBLY. Consultez le statut Finance."):result==="refused"?(en?"Receipt refused. Verify the current payment.":"Justificatif refusé. Vérifiez le paiement actuel."):(en?"Result uncertain. Verify before sending again.":"Résultat incertain. Vérifiez avant un nouvel envoi.");
      if(result==="uncertain")uncertain.current=true;
      close();inFlight.current=false;void open(campusRequest,undefined,1,notice,true,owner,1,result==="uncertain");
     }catch{
      if(active()&&closeRef.current===close){uncertain.current=true;close();inFlight.current=false;void open(campusRequest,undefined,1,en?"Result uncertain. Verify before sending again.":"Résultat incertain. Vérifiez avant un nouvel envoi.",true,owner,1,true);}
     }finally{inFlight.current=false;}
     return;
    }
    if((msg.action==="baDraft"&&baRoute(route))||(msg.action==="paymentDraft"&&paymentRoute(route))){
     if(typeof msg.value!=="string"||!snapshot.allowed||snapshot.providerWriteLocked||inFlight.current||uncertain.current||!snapshot.rows.some(r=>r.category===(msg.action==="baDraft"?"BA_DRAFT":"PAYMENT_DRAFT")))return;
     const fresh=(await getSupabaseClient().auth.getSession()).data.session;
     if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}
     if(msg.action==="baDraft"){const d=parseBaDraft(msg.value);if(!d||!onBaDraft)return;close();onBaDraft(d);}
     else {const d=parsePaymentDraft(msg.value);if(!d||!onPaymentDraft)return;close();onPaymentDraft(d);}
     return;
    }
    if(msg.action==="providerPublish"&&providerRoute(route)&&typeof msg.value==="string"){
     const draft=providerServiceDraft(route,msg.value);if(!draft||!snapshot.allowed||snapshot.providerWriteLocked||inFlight.current||uncertain.current)return;
     inFlight.current=true;
     try{
      const fresh=(await getSupabaseClient().auth.getSession()).data.session;
      if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}
      close();setBusy(true);setNotice("");setError("");
      const result=await publishProviderService(route,draft,fresh.access_token);
      if(!active())return;
      if(result.ok){const message=en?"Service published.":"Service publié.";setNotice(message);onCommunityChanged?.();inFlight.current=false;void open(campusRequest,undefined,paymentPage,message,true,owner);return;}
      else if(result.uncertain){const message=en?"Result uncertain. Verify before retrying.":"Résultat incertain. Vérifiez avant de réessayer.";uncertain.current=true;setError(message);inFlight.current=false;void open(campusRequest,undefined,1,message,true,owner,1,true);return;}
      else {const message=en?"Action rejected by Jobly.":"Action refusée par JOBLY.";setError(message);inFlight.current=false;void open(campusRequest,undefined,1,message,true,owner);return;}
      onCommunityChanged?.();
     }catch{if(active()){const message=en?"Result uncertain. Verify before retrying.":"Résultat incertain. Vérifiez avant de réessayer.";uncertain.current=true;setError(message);onCommunityChanged?.();inFlight.current=false;void open(campusRequest,undefined,1,message,true,owner,1,true);}}
     finally{inFlight.current=false;if(active())setBusy(false);}
     return;
    }
    if(msg.action==="providerAction"&&providerRoute(route)&&typeof msg.value==="string"){
     const req=providerAction(route,msg.value,snapshot);if(!req||snapshot.providerWriteLocked||inFlight.current||uncertain.current)return;
     inFlight.current=true;
     try{
      const fresh=(await getSupabaseClient().auth.getSession()).data.session;
      if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}
      close();setBusy(true);setNotice("");setError("");
      const result=await sendProviderAction(req,fresh.access_token);
      if(!active())return;
      if(result.ok){const usage=result as {remaining?:number;reused?:boolean};const message=req.method==="POST"?(usage.reused?(en?"Usage already confirmed.":"Usage déjà confirmé."):(en?"Pass usage confirmed.":"Usage du Pass confirmé."))+(typeof usage.remaining==="number"?(en?" Remaining: ":" Restant : ")+usage.remaining:""):(en?"Assignment updated.":"Affectation mise à jour.");setNotice(message);onCommunityChanged?.();inFlight.current=false;void open(campusRequest,undefined,paymentPage,message,true,owner);return;}
      else if(result.uncertain){const message=en?"Result uncertain. Verify before retrying.":"Résultat incertain. Vérifiez avant de réessayer.";uncertain.current=true;setError(message);inFlight.current=false;void open(campusRequest,undefined,1,message,true,owner,1,true);return;}
      else {const message=en?"Action rejected by Jobly.":"Action refusée par JOBLY.";setError(message);inFlight.current=false;void open(campusRequest,undefined,1,message,true,owner);return;}
      onCommunityChanged?.();
     }catch{if(active()){const message=en?"Result uncertain. Verify before retrying.":"Résultat incertain. Vérifiez avant de réessayer.";uncertain.current=true;setError(message);onCommunityChanged?.();inFlight.current=false;void open(campusRequest,undefined,1,message,true,owner,1,true);}}
     finally{inFlight.current=false;if(active())setBusy(false);}
     return;
    }
    if(msg.action==="mobilitySubmit"&&route===mobilityPrefix+"request"&&typeof msg.value==="string"){
     const draft=validateMobilityDraft(msg.value),offer=snapshot.rows.filter(r=>r.category==="OFFER");
     if(!draft||!snapshot.allowed||snapshot.providerWriteLocked||inFlight.current||uncertain.current||offer.length!==1)return;
     inFlight.current=true;
     try{
      const fresh=(await getSupabaseClient().auth.getSession()).data.session;
      if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}
      const applicationId=offer[0].id,requestId=await mobilitySubmissionId(owner,applicationId,draft);
       if(closeRef.current!==close||!active()||(await getSupabaseClient().auth.getSession()).data.session?.user.id!==owner)return;
       if(!beginMobilityAttempt(owner,{id:requestId,applicationId})){close();inFlight.current=false;void open(campusRequest,undefined,1,undefined,true,owner);return;}
      close();setBusy(true);
      const result=await submitNativeMobilityRequest(draft,applicationId,requestId,fresh.access_token,async()=>active()&&(await getSupabaseClient().auth.getSession()).data.session?.user.id===owner);
      if(!active()||(await getSupabaseClient().auth.getSession()).data.session?.user.id!==owner)return;
      if(result.state==="confirmed"){
       finishMobilityAttempt(owner,requestId,true);router.push(mobilityPrefix+"status");return;
      }
      if(result.state==="refused"){finishMobilityAttempt(owner,requestId,false);setError(en?"Request refused. Check the accepted offer and employer agreement.":"Demande refusée. Vérifiez l’offre acceptée et la convention employeur.");}
      else setError(en?"Request not confirmed. Refresh to reconcile; do not submit again.":"Demande non confirmée. Actualisez pour vérifier, sans nouvelle soumission.");
      inFlight.current=false;void open(campusRequest,undefined,1,undefined,true,owner);
     }catch{if(active()){setError(en?"Request not confirmed. Refresh to reconcile.":"Demande non confirmée. Actualisez pour vérifier.");inFlight.current=false;void open(campusRequest,undefined,1,undefined,true,owner);}}
     finally{inFlight.current=false;if(active())setBusy(false);}
     return;
    }
    if(msg.action==="mobilityDraft"&&route===mobilityPrefix+"request"&&typeof msg.value==="string"){
     const draft=validateMobilityDraft(msg.value);if(!draft||!onMobilityDraft||!snapshot.allowed||snapshot.providerWriteLocked||inFlight.current||uncertain.current||snapshot.rows.filter(row=>row.category==="OFFER").length!==1)return;
     const fresh=(await getSupabaseClient().auth.getSession()).data.session;
     if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}
     const applicationId=snapshot.rows.find(row=>row.category==="OFFER")!.id;
     close();onMobilityDraft(draft,applicationId);return;
    }
    if(msg.action==="eventCreateSubmit"&&route==="/events/create"&&typeof msg.value==="string"){
     if(inFlight.current||uncertain.current||snapshot.providerWriteLocked||!snapshot.allowed)return;
     const draft=parseAndroidEvent(msg.value);if(!draft||!snapshot.rows.some(r=>r.category==="DOMAIN"&&r.id===draft.domain))return;
     inFlight.current=true;
     try{
      const fresh=(await getSupabaseClient().auth.getSession()).data.session;
      const current=async()=>closeRef.current===close&&active()&&expiresAt>Date.now()&&(await getSupabaseClient().auth.getSession()).data.session?.user.id===owner;
      if(!fresh||fresh.user.id!==owner||!await current()){close();return;}
      const result=await createAndroidEvent(draft,fresh.access_token,current,ctrl.signal);
      if(!active()||closeRef.current!==close)return;
      if(result.state==="confirmed"){close();router.push(result.target);return;}
      if(result.state==="uncertain")uncertain.current=true;
      const notice=result.state==="uncertain"?(en?"Creation uncertain. Verify before attempting again.":"Création incertaine. Vérifiez avant toute nouvelle tentative."):(en?"Creation refused. Review your details.":"Création refusée. Vérifiez vos informations.");
      close();inFlight.current=false;void open(campusRequest,undefined,1,notice,true,owner,1,result.state==="uncertain");
     }catch{if(active()&&closeRef.current===close){uncertain.current=true;close();inFlight.current=false;void open(campusRequest,undefined,1,en?"Creation uncertain. Verify before retrying.":"Création incertaine. Vérifiez avant de réessayer.",true,owner,1,true);}}finally{inFlight.current=false;}
     return;
    }
    if(msg.action==="eventDraft"&&route==="/events/create"&&typeof msg.value==="string"){
     const draft=validateEventDraft(msg.value);if(!draft||!onEventDraft||!snapshot.rows.some(row=>row.category==="DOMAIN"&&row.id===draft.domain))return;
     const fresh=(await getSupabaseClient().auth.getSession()).data.session;
     if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}
     close();onEventDraft(draft);return;
    }
    if(msg.action==="social"&&typeof msg.value==="string"){
     const req=socialRequest(route,msg.value,snapshot,mobilityRequestId);if(!req||snapshot.providerWriteLocked||inFlight.current||uncertain.current)return;
     inFlight.current=true;
     try{
      const fresh=(await getSupabaseClient().auth.getSession()).data.session;
      if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}
      close();setBusy(true);setNotice("");setError("");
      const result=await sendSocial(req,fresh.access_token);
      if(!active())return;
      if(result.ok){const message=req.kind==="apply"?(en?"Application submitted, not funding approval.":"Candidature transmise, sans accord de financement."):(en?"Action confirmed by Jobly.":"Action confirmée par JOBLY.");setNotice(message);onCommunityChanged?.();inFlight.current=false;void open(campusRequest,undefined,paymentPage,message,true,owner);return;}
      else if(result.uncertain){const message=en?"Result uncertain. Reload and verify before retrying.":"Résultat incertain. Rechargez et vérifiez avant de réessayer.";uncertain.current=true;setError(message);if(route===mobilityPrefix+"programs"){inFlight.current=false;void open(campusRequest,undefined,1,message,true,owner,1,true);return;}}
      else {const message=en?"Action rejected by Jobly.":"Action refusée par JOBLY.";setError(message);if(route===mobilityPrefix+"programs"){inFlight.current=false;void open(campusRequest,undefined,1,message,true,owner);return;}}
      onCommunityChanged?.();
     }catch{if(active()){const message=en?"Result uncertain. Reload and verify before retrying.":"Résultat incertain. Rechargez et vérifiez avant de réessayer.";uncertain.current=true;setError(message);if(route===mobilityPrefix+"programs"){inFlight.current=false;void open(campusRequest,undefined,1,message,true,owner,1,true);return;}onCommunityChanged?.();}}
     finally{inFlight.current=false;if(active())setBusy(false);}
     return;
    }
    if(detail?.kind==="communities"&&(msg.action==="join"||msg.action==="publish")){
     const join=msg.action==="join";
     const value=typeof msg.value==="string"?msg.value:"";
     if(inFlight.current||uncertain.current||!snapshot.allowed||(join?(snapshot.membership!=="NONE"||value!==""):(snapshot.membership!=="MEMBER"||!value.trim()||value.length>4000||/[\x00-\x08\x0b-\x1f\x7f-\x9f]/.test(value))))return;
     inFlight.current=true;
     try{
      const fresh=(await getSupabaseClient().auth.getSession()).data.session;
      if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}
      close();setBusy(true);setNotice("");setError("");
      const response=await fetch("/api/community/"+detail.id+(join?"/membership":"/posts"),{method:"POST",cache:"no-store",headers:{Authorization:"Bearer "+fresh.access_token,...(join?{}:{"Content-Type":"application/json"})},...(join?{}:{body:JSON.stringify({content:value.trim()})})});
      if(!active())return;
      const body=asRecord(await response.json().catch(()=>null));
      if(!response.ok){if(response.status>=500){uncertain.current=true;setError(en?"Result uncertain. Check the community before retrying.":"Résultat incertain. Vérifiez la communauté avant toute nouvelle tentative.");}else setError(en?"Action rejected by Jobly.":"Action refusée par JOBLY.");onCommunityChanged?.();return;}
      const confirmed=join?asRecord(body.membership):asRecord(body.post);
      const confirmedIdentity=typeof confirmed.id==="string"&&idPattern.test(confirmed.id)&&(join?confirmed.role!=="BANNED"&&(confirmed.communityId===detail.id||body.alreadyMember===true):confirmed.communityId===detail.id&&confirmed.status==="PUBLISHED");
      if(!confirmedIdentity){uncertain.current=true;setError(en?"Result uncertain. Check the community before retrying.":"Résultat incertain. Vérifiez la communauté avant toute nouvelle tentative.");onCommunityChanged?.();return;}
      const message=join?(en?"Membership confirmed by Jobly.":"Adhésion confirmée par JOBLY."):(en?"Publication confirmed by Jobly.":"Publication confirmée par JOBLY.");setNotice(message);
      onCommunityChanged?.();inFlight.current=false;void open(campusRequest,undefined,paymentPage,message,true,owner);
     }catch{if(active()){uncertain.current=true;setError(en?"Result uncertain. Check the community before retrying.":"Résultat incertain. Vérifiez la communauté avant toute nouvelle tentative.");onCommunityChanged?.();}}
     finally{inFlight.current=false;if(active())setBusy(false);}
     return;
    }
    let target:string|undefined;
    if(msg.action==="navigate"&&typeof msg.value==="string"&&snapshot.allowed&&snapshot.rows.some(r=>r.href===msg.value))target=msg.value;
    if(msg.value===""){if(route==="/campus"){if(msg.action==="cv")target="/talent/cvs";if(msg.action==="community")target="/communities";if(msg.action==="jobs")target="/jobs";}else if(route==="/communities"&&msg.action==="subscribe"&&!snapshot.allowed)target="/abonnement";else if(route==="/events"&&msg.action==="createEvent")target="/events/create";else if(route==="/bons-plans"){if(msg.action==="campus")target="/campus";if(msg.action==="community")target="/communities";if(msg.action==="events")target="/events";if(msg.action==="mobility")target="/bons-plans/mobility";}}
    if(detail&&msg.value===""){if(msg.action==="backCatalog")target=detail.kind==="events"?"/events":"/communities";if(msg.action==="subscribe"&&detail.kind==="communities"&&!snapshot.allowed)target="/abonnement";}
    if((route.startsWith(mobilityPrefix)||route==="/bons-plans/mobility")&&nativeExtraRoute(route)&&msg.value===""){const destinations:Record<string,string>={mobilityStatus:mobilityPrefix+"status",mobilityPrograms:mobilityPrefix+"programs",mobilityPass:mobilityPrefix+"pass",mobilityRequest:mobilityPrefix+"request"};target=destinations[msg.action];}
    if(!target)return;
    const fresh=(await getSupabaseClient().auth.getSession()).data.session;
    if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}
    if(providerRoute(route)){
     const key=route.slice("/bons-plans/mobility/partner/".length),role=snapshot.providerRole||providerRoles[key]||providerServiceRoles[key];
     if(inFlight.current)return;
     inFlight.current=true;try{
      if(!await verifyProviderNavigation(route,target,role,{headers:{Authorization:"Bearer "+fresh.access_token},signal:ctrl.signal})){close();setError(en?"Provider access unavailable. Refresh to verify your access.":"Accès prestataire indisponible. Actualisez pour vérifier vos droits.");return;}
      if(closeRef.current!==close||!active()||(await getSupabaseClient().auth.getSession()).data.session?.user.id!==owner||!active()||expiresAt<=Date.now()){close();return;}
      close();router.push(target);
     }catch{if(active()){close();setError(en?"Unable to verify provider access.":"Vérification des droits prestataire indisponible.");}}finally{inFlight.current=false;}return;
    }
    close();router.push(target);
   }catch{close();}};
   closeRef.current=close;bridge.onmessage=receive;timer=window.setTimeout(()=>{close();if(loadingSent&&handshakeRetries.current<2&&!uncertain.current){handshakeRetries.current++;autoOpened.current=null;setRetrySerial(v=>v+1);}else setError(en?"Native view unavailable. Use the full view.":"Vue native indisponible. Utilisez la vue complète.");},3000);
   try{bridge.postMessage(JSON.stringify({type:loadingSent?"update":"open",owner,nonce,lang,snapshot,expiresAt}));}catch{close();throw Error("bridge");}
  }catch{if(active())setError(en?"Native view unavailable. Use the full view.":"Vue native indisponible. Utilisez la vue complète.");}
  finally{if(epoch.current===ticket)setBusy(false);}
 }
 useEffect(()=>{
  if(!alpha||autoOpened.current===route||(needsShell&&!standaloneReady))return;
  const attempt=()=>{if(autoOpened.current===route||location.pathname!==route||location.search||location.hash||(!navigator.onLine&&!completeB6Route(route))||busy||inFlight.current||uncertain.current||closeRef.current)return;void open();};
  const timer=window.setTimeout(attempt,800);
  window.addEventListener("jobly:alpha-native-ready",attempt);
  window.addEventListener("online",attempt);
  window.addEventListener("focus",attempt);
  return()=>{window.clearTimeout(timer);window.removeEventListener("jobly:alpha-native-ready",attempt);window.removeEventListener("online",attempt);window.removeEventListener("focus",attempt);};
  // Automatic presentation only; exact owner/route/nonce still checked by both bridges.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[alpha,route,needsShell,standaloneReady,busy,retrySerial]);
 if(!alpha)return null;
 return <div className="mb-4"><button type="button" disabled={busy||uncertain.current||(needsShell&&!standaloneReady)} onClick={()=>void open()} className="min-h-12 rounded-xl border border-jobly-blue px-4 text-sm font-bold text-jobly-blue">{busy?(en?"Loading…":"Chargement…"):(en?"Open native Android view":"Ouvrir la vue Android native")}</button>{notice&&<p role="status" className="mt-2 text-sm">{notice}</p>}{error&&<p role="alert" className="mt-2 text-sm">{error}</p>}{uncertain.current&&<button type="button" onClick={()=>window.location.reload()} className="min-h-12 underline">{en?"Reload and verify":"Recharger et vérifier"}</button>}</div>;
}
