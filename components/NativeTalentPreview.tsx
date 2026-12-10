"use client";
import {useEffect,useRef,useState} from "react";
import {useRouter} from "next/navigation";
import {getSupabaseClient} from "@/lib/supabase";
import {useI18n} from "@/lib/i18n";

type Offer={id:string;source:string;title:string;company:{name:string}|null;location:string|null;matchPercent:number};
type Snapshot={firstName:string;offers:number|null;applications:number|null;completion:number|null;recommendations:Offer[]|null;welcomeBonus:string|null};
type Bridge={postMessage:(s:string)=>void;onmessage:((e:MessageEvent)=>void)|null};
const routes=new Set(["/jobs","/candidatures","/career-os","/ai/companion","/talent/cvs","/ai/learning","/career-gps","/career-gap","/opportunity-radar","/jobly-id","/market-intelligence","/communities","/campus","/events","/talent/profile","/talent/settings","/settings","/notifications","/support","/jobs?focus=match","/ecosystem?mode=switcher"]);
const safeText=(value:unknown,max:number)=>typeof value==="string"?value.replace(/[\u0000-\u001f\u007f]/g," ").slice(0,max):null;
const safeInt=(value:unknown,max=2147483647)=>typeof value==="number"&&Number.isInteger(value)&&value>=0&&value<=max?value:null;
export default function NativeTalentPreview({owner,snapshot,onDismissBonus}:{owner:string|null;snapshot:Snapshot;onDismissBonus:()=>void}){
 const router=useRouter(),{lang}=useI18n();
 const [available,setAvailable]=useState(false);
 const channel=useRef<{bridge:Bridge;nonce:string;owner:string;allowed:Set<string>}|null>(null);
 const live=useRef(false),busy=useRef(false);
 const close=()=>{const ch=channel.current;channel.current=null;if(ch){ch.bridge.onmessage=null;try{ch.bridge.postMessage(JSON.stringify({type:"close",nonce:ch.nonce,owner:ch.owner}));}catch{}}};
 useEffect(()=>{
   live.current=true;
   const bridge=(window as unknown as {joblyNativeTalent?:Bridge}).joblyNativeTalent;
   setAvailable(Boolean(bridge&&typeof crypto.randomUUID==="function"));
   const client=getSupabaseClient();
   const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{
     if(event==="SIGNED_OUT"||session?.user.id!==owner)close();
   });
   const revoke=()=>close();window.addEventListener("jobly:device-session-revoked",revoke);
   return()=>{live.current=false;close();subscription.unsubscribe();window.removeEventListener("jobly:device-session-revoked",revoke);};
 },[owner]);
 async function open(){
   if(!owner||busy.current||location.pathname!=="/dashboard"||location.search||location.hash)return;
   const bridge=(window as unknown as {joblyNativeTalent?:Bridge}).joblyNativeTalent;
   if(!bridge)return;
   busy.current=true;
   try{
     const {data}=await getSupabaseClient().auth.getSession();
     if(!live.current||data.session?.user.id!==owner||location.pathname!=="/dashboard")return;
     close();
     const nonce=crypto.randomUUID();
     const recommendations=snapshot.recommendations?.filter(j=>/^[A-Za-z0-9_-]{1,160}$/.test(j.id)&&["discovery","recruiter"].includes(j.source)&&Boolean(j.title?.trim())).slice(0,3).map(j=>({id:j.id,source:j.source,title:safeText(j.title,240),company:safeText(j.company?.name,180),location:safeText(j.location,180),match:safeInt(j.matchPercent,100)}))??null;
     const allowed=new Set([...routes,...(recommendations??[]).map(j=>"/jobs/"+j.id+"?source="+j.source)]);
     channel.current={bridge,nonce,owner,allowed};
     bridge.onmessage=async event=>{
       let body;try{body=JSON.parse(event.data);}catch{return;}
       const ch=channel.current;
       if(!live.current||!ch||body.nonce!==ch.nonce||typeof body.value!=="string")return;
       const session=await getSupabaseClient().auth.getSession().catch(()=>null);
       if(!live.current||channel.current!==ch||session?.data.session?.user.id!==ch.owner||location.pathname!=="/dashboard"){close();return;}
       if(body.action==="dismissBonus"){onDismissBonus();return;}
       close();
       if(body.action==="navigate"&&ch.allowed.has(body.value))router.push(body.value);
       if(body.action==="search"&&body.value.length<=200&&!/[\u0000-\u001f\u007f]/.test(body.value))router.push("/jobs?"+new URLSearchParams({q:body.value}).toString());
     };
     bridge.postMessage(JSON.stringify({type:"open",nonce,owner,lang,snapshot:{
       firstName:safeText(snapshot.firstName,80)??"",offers:safeInt(snapshot.offers),applications:safeInt(snapshot.applications),completion:safeInt(snapshot.completion,100),recommendations,welcomeBonus:safeText(snapshot.welcomeBonus,500)
     }}));
   }catch{close();}finally{busy.current=false;}
 }
 if(!available||!owner)return null;
 return <button type="button" onClick={()=>void open()} className="mx-auto my-2 block min-h-12 rounded-xl border border-line px-4 text-sm font-semibold">{lang==="en"?"Preview native home":"Aperçu de l’accueil natif"}</button>;
}
