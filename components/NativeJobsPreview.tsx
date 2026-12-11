"use client";
import {useEffect,useRef,useState,useMemo} from "react";
import {useRouter} from "next/navigation";
import {getSupabaseClient} from "@/lib/supabase";
import {useI18n} from "@/lib/i18n";
import {cleanCompanyName} from "@/lib/jobContent";
import {requestNativeDetail} from "@/lib/job-detail-match-handoff";
type Job={id:string;source:string;title:string;company:{name:string}|null;location:string|null;contractType:string|null;remoteMode:string|null;matchPercent:number;deadlineExpired?:boolean;applicationReady:boolean};
type Bridge={postMessage:(s:string)=>void;onmessage:((e:MessageEvent)=>void)|null};
const MAX=400;
const text=(v:unknown,n:number)=>typeof v==="string"?v.replace(/[\u0000-\u001f\u007f-\u009f]/g," ").slice(0,n):null;
const count=(v:unknown,max:number)=>typeof v==="number"&&Number.isInteger(v)&&v>=0&&v<=max?v:null;
const exact=()=>location.pathname==="/jobs"&&!location.search&&!location.hash;
type Props={owner:string|null;jobs:Job[];total:number|null;loading:boolean;error:boolean;hasMore:boolean;saved:Set<string>|null;basket:Set<string>|null;applied:Set<string>|null;prepared:Set<string>|null;basketCount:number;onFavorite:(job:Job,desired:boolean)=>boolean;onBasket:(job:Job,desired:boolean)=>boolean;onMore:()=>Promise<void>};
export default function NativeJobsPreview({owner,jobs,total,loading,error,hasMore,saved,basket,applied,prepared,basketCount,onFavorite,onBasket,onMore}:Props){
 const router=useRouter(),{lang}=useI18n(),[available,setAvailable]=useState(false),[connected,setConnected]=useState(false);
 const live=useRef(false),epoch=useRef(0),opening=useRef(false),channel=useRef<{bridge:Bridge;nonce:string;owner:string;allowed:Set<string>;ready:boolean;timer:number}|null>(null);
 const snapshot=useMemo(()=>{
   const seen=new Set<string>();
   const offers=jobs.flatMap(j=>{
      if(!/^[A-Za-z0-9_-]{1,160}$/.test(j.id)||!["discovery","recruiter"].includes(j.source)||!j.title?.trim())return [];
      const key=j.source+":"+j.id;if(seen.has(key))return [];seen.add(key);
      return [{id:j.id,source:j.source,title:text(j.title,240),company:text(cleanCompanyName(j.company?.name),180),location:text(j.location,180),contract:text(j.contractType,80),remote:text(j.remoteMode,80),match:count(j.matchPercent,100),expired:typeof j.deadlineExpired==="boolean"?j.deadlineExpired:null,saved:saved?saved.has(key):null,inBasket:basket?basket.has(key):null,canBasket:!!(basket&&applied&&prepared&&j.applicationReady&&j.deadlineExpired!==true&&!applied.has(key)&&!prepared.has(key)),applicationStatus:applied&&prepared?(applied.has(key)?"submitted":prepared.has(key)?"prepared":null):null}];
   }).slice(0,MAX);
   return {offers,total:count(total,2147483647),loading,error,hasMore:hasMore&&jobs.length<MAX,truncated:jobs.length>MAX||(hasMore&&jobs.length>=MAX),favoritesReady:saved!==null,basketCount:basket?basketCount:null};
 },[jobs,total,loading,error,hasMore,saved,basket,applied,prepared,basketCount]);
 const latest=useRef({snapshot,onMore,owner,jobs,onFavorite,onBasket});latest.current={snapshot,onMore,owner,jobs,onFavorite,onBasket};
 function close(notify=true){epoch.current++;const ch=channel.current;channel.current=null;setConnected(false);if(ch){window.clearTimeout(ch.timer);ch.bridge.onmessage=null;if(notify)try{ch.bridge.postMessage(JSON.stringify({type:"close",nonce:ch.nonce,owner:ch.owner}));}catch{}}}
 useEffect(()=>{
   live.current=true;const b=(window as unknown as {joblyNativeJobs?:Bridge}).joblyNativeJobs;
   setAvailable(Boolean(b&&typeof crypto.randomUUID==="function"&&exact()));
   const {data:{subscription}}=getSupabaseClient().auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"||session?.user.id!==owner)close();});
   const revoke=()=>close();window.addEventListener("jobly:device-session-revoked",revoke);window.addEventListener("pagehide",revoke);
   return()=>{live.current=false;close();subscription.unsubscribe();window.removeEventListener("jobly:device-session-revoked",revoke);window.removeEventListener("pagehide",revoke);};
 },[owner]);
 async function send(ch:NonNullable<typeof channel.current>,type:"open"|"update"){
   const {data}=await getSupabaseClient().auth.getSession();
   if(!live.current||channel.current!==ch||latest.current.owner!==ch.owner||data.session?.user.id!==ch.owner||!exact()){if(channel.current===ch)close();return;}
   const snap=latest.current.snapshot;
   ch.allowed=new Set(snap.offers.map(j=>"/jobs/"+j.id+"?source="+j.source));
   const raw=JSON.stringify({type,nonce:ch.nonce,owner:ch.owner,lang,snapshot:snap});
   if(raw.length>600000){close();return;}
   ch.bridge.postMessage(raw);
 }
 useEffect(()=>{const ch=channel.current;if(connected&&ch?.ready)void send(ch,"update").catch(()=>{if(channel.current===ch)close();});},[snapshot,connected,lang]);
 async function open(){
   if(!owner||opening.current||!exact())return;
   const bridge=(window as unknown as {joblyNativeJobs?:Bridge}).joblyNativeJobs;if(!bridge)return;
   opening.current=true;close();const generation=epoch.current;
   try{
      const {data}=await getSupabaseClient().auth.getSession();
      if(!live.current||epoch.current!==generation||data.session?.user.id!==owner||latest.current.owner!==owner||!exact())return;
      const ch={bridge,nonce:crypto.randomUUID(),owner,allowed:new Set<string>(),ready:false,timer:0};channel.current=ch;
      ch.timer=window.setTimeout(()=>{if(channel.current===ch&&!ch.ready)close();},5000);
      bridge.onmessage=async event=>{
         let body;try{body=JSON.parse(event.data);}catch{return;}
         if(channel.current!==ch||body.nonce!==ch.nonce||typeof body.value!=="string")return;
         if(body.action==="closed"){close(false);return;}
         const session=await getSupabaseClient().auth.getSession().catch(()=>null);
         if(channel.current!==ch)return;
         if(!live.current||session?.data.session?.user.id!==ch.owner||latest.current.owner!==ch.owner||!exact()){close();return;}
         if(body.action==="ready"){ch.ready=true;window.clearTimeout(ch.timer);setConnected(true);return;}
         if(!ch.ready)return;
         if(body.action==="more"&&body.value===""){if(latest.current.snapshot.hasMore&&!latest.current.snapshot.loading)await latest.current.onMore();else await send(ch,"update").catch(()=>{if(channel.current===ch)close();});return;}
         if(["save","unsave","basketAdd","basketRemove"].includes(body.action)&&ch.allowed.has(body.value)){
           const current=latest.current;const row=current.snapshot.offers.find(j=>"/jobs/"+j.id+"?source="+j.source===body.value);
           const job=row&&current.jobs.find(j=>j.source===row.source&&j.id===row.id);if(!row||!job)return;
           const isFavorite=body.action==="save"||body.action==="unsave";
           const allowed=isFavorite?row.saved!==null:row.inBasket!==null&&(body.action==="basketRemove"||row.canBasket);
           const ok=allowed&&(isFavorite?current.onFavorite(job,body.action==="save"):current.onBasket(job,body.action==="basketAdd"));
           if(!ok){close();}return;
         }
         if(body.action==="navigate"&&ch.allowed.has(body.value)){requestNativeDetail(ch.owner,body.value);close(false);router.push(body.value);return;}
         if(body.action==="web"&&body.value==="")close(false);
      };
      await send(ch,"open");
   }catch{close();}finally{opening.current=false;}
 }
 if(!available||!owner)return null;
 return <button type="button" onClick={()=>void open()} className="mx-auto my-2 block min-h-12 rounded-xl border border-line px-4 text-sm font-semibold">{({fr:"Aperçu du catalogue natif",en:"Preview native jobs",ar:"معاينة الوظائف الأصلية",pt:"Pré-visualizar vagas nativas",es:"Vista previa de empleos nativos",sw:"Hakiki katalogi ya kazi"} as Record<string,string>)[lang]??"Aperçu du catalogue natif"}</button>;
}
