"use client";
import {useEffect,useRef,useState} from "react";
import {useRouter} from "next/navigation";
import {getSupabaseClient} from "@/lib/supabase";
import {useI18n} from "@/lib/i18n";
import {useAndroidAlphaNavigation} from "@/components/useAndroidAlphaNavigation";

type Route="/campus"|"/communities";
type Bridge={postMessage:(message:string)=>void;onmessage:((event:MessageEvent)=>void)|null};
type Row={id:string;category:string;title:string;detail:string;href:string|null;memberCount:number|null;postCount:number|null};
type Catalog={route:Route;rows:Row[];truncated:boolean;allowed:boolean;institutionsUnavailable:boolean};
const idPattern=/^[A-Za-z0-9_-]{1,140}$/;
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
 }else{
  for(const item of records(primary.communities)){
   const id=typeof item.id==="string"?item.id:"";if(!idPattern.test(id)){dropped=true;continue;}
   add({id,category:clean(item.category,100),title:clean(item.name,300),detail:[clean(item.description,700),clean(item.city,120),clean(item.country,100)].filter(Boolean).join(" · ").slice(0,1000),href:"/communities/"+id,memberCount:count(item.memberCount),postCount:count(item.postCount)});
  }
 }
 const access=primary.access as {allowed?:unknown}|undefined;
 return {route,rows,truncated:dropped||(route==="/campus"&&typeof primary.totalAvailable==="number"&&primary.totalAvailable>records(primary.items).length),allowed:route==="/campus"||access?.allowed===true,institutionsUnavailable:route==="/campus"&&!institutions};
}
export default function NativeB6CatalogPreview({route}:{route:Route}){
 const alpha=useAndroidAlphaNavigation(),router=useRouter(),{lang}=useI18n();
 const closeRef=useRef<(()=>void)|null>(null),epoch=useRef(0),ownerRef=useRef<string|null>(null),abortRef=useRef<AbortController|null>(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 const en=lang==="en";
 useEffect(()=>{
  const clear=()=>{epoch.current++;ownerRef.current=null;abortRef.current?.abort();abortRef.current=null;closeRef.current?.();setBusy(false);};
  const sub=getSupabaseClient().auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"||(ownerRef.current&&session?.user.id!==ownerRef.current))clear();});
  window.addEventListener("jobly:device-session-revoked",clear);window.addEventListener("pagehide",clear);window.addEventListener("offline",clear);
  return()=>{clear();sub.data.subscription.unsubscribe();window.removeEventListener("jobly:device-session-revoked",clear);window.removeEventListener("pagehide",clear);window.removeEventListener("offline",clear);};
 },[route]);
 async function open(){
  if(busy||closeRef.current||!navigator.onLine)return;
  const bridge=(window as unknown as {joblyNativeJobs?:Bridge}).joblyNativeJobs;if(!bridge||location.pathname!==route||location.search||location.hash)return;
  setBusy(true);setError("");const ticket=++epoch.current;const ctrl=new AbortController();abortRef.current=ctrl;
  const active=()=>epoch.current===ticket&&!ctrl.signal.aborted&&navigator.onLine&&location.pathname===route&&!location.search&&!location.hash;
  try{
   const session=(await getSupabaseClient().auth.getSession()).data.session;
   if(!active())return;if(!session?.user.id)throw Error("session");
   const owner=session.user.id;ownerRef.current=owner;
   const opts={headers:{Authorization:"Bearer "+session.access_token},signal:ctrl.signal,cache:"no-store" as const};
   const started=Date.now();
   const primary=await fetch(route==="/campus"?"/api/campus/opportunities":"/api/community",opts);
   if(!primary.ok)throw Error("unavailable");const data=await primary.json();
   if(!active())return;
   let institutions:Record<string,unknown>|null=null;
   if(route==="/campus"){try{const r=await fetch("/api/campus/institutions",opts);if(r.ok)institutions=await r.json();}catch{}}
   if(!active()||(await getSupabaseClient().auth.getSession()).data.session?.user.id!==owner||!active())return;
   const snapshot=makeCatalog(route,data,institutions);const expiresAt=started+120000;if(expiresAt<=Date.now())throw Error("expired");
   const nonce=crypto.randomUUID();let connected=false;let timer:number|undefined;
   const close=()=>{window.clearTimeout(timer);try{bridge.postMessage(JSON.stringify({type:"close",owner,nonce}));}catch{}if(bridge.onmessage===receive)bridge.onmessage=null;if(closeRef.current===close)closeRef.current=null;};
   const receive=async(event:MessageEvent)=>{try{
    const msg=JSON.parse(String(event.data));if(closeRef.current!==close||!active()||msg.nonce!==nonce)return;
    if(msg.action==="ready"){connected=true;window.clearTimeout(timer);return;}
    if(msg.action==="web"||msg.action==="closed"){close();return;}
    if(!connected||expiresAt<=Date.now())return;
    let target:string|undefined;
    if(msg.action==="navigate"&&typeof msg.value==="string"&&snapshot.allowed&&snapshot.rows.some(r=>r.href===msg.value))target=msg.value;
    if(msg.value===""){if(route==="/campus"){if(msg.action==="cv")target="/talent/cvs";if(msg.action==="community")target="/communities";if(msg.action==="jobs")target="/jobs";}else if(msg.action==="subscribe"&&!snapshot.allowed)target="/abonnement";}
    if(!target)return;
    const fresh=(await getSupabaseClient().auth.getSession()).data.session;
    if(closeRef.current!==close||!active()||fresh?.user.id!==owner||expiresAt<=Date.now()){close();return;}
    close();router.push(target);
   }catch{close();}};
   closeRef.current=close;bridge.onmessage=receive;timer=window.setTimeout(close,3000);
   try{bridge.postMessage(JSON.stringify({type:"open",owner,nonce,lang,snapshot,expiresAt}));}catch{close();throw Error("bridge");}
  }catch{if(active())setError(en?"Native view unavailable. Use the full view.":"Vue native indisponible. Utilisez la vue complète.");}
  finally{if(epoch.current===ticket)setBusy(false);}
 }
 if(!alpha)return null;
 return <div className="mb-4"><button type="button" disabled={busy} onClick={()=>void open()} className="min-h-12 rounded-xl border border-jobly-blue px-4 text-sm font-bold text-jobly-blue">{busy?(en?"Loading…":"Chargement…"):(en?"Open native Android view":"Ouvrir la vue Android native")}</button>{error&&<p role="alert" className="mt-2 text-sm">{error}</p>}</div>;
}
