"use client";
import {useEffect,useRef,useState} from "react";
import {useAndroidAlphaNavigation} from "./useAndroidAlphaNavigation";
import {JOBLY_IDENTITY_V2} from "@/lib/identity-v2";
import {MANAGED_ACTIVATION_ENABLED} from "@/lib/managed-activation-policy";
type Bridge={postMessage:(value:string)=>void;onmessage:((e:MessageEvent)=>void)|null};
export function useScopedNativeLogin(route:"/partner/login"|"/institution/login",authenticate:(id:string,password:string)=>Promise<void>){
 const android=useAndroidAlphaNavigation(),[available,setAvailable]=useState(false),nonce=useRef(""),flight=useRef(false),latest=useRef(authenticate),openRef=useRef<(()=>void)|null>(null),autoOpened=useRef(false);
 latest.current=authenticate;
 const bridge=()=> (window as unknown as {joblyNativeLogin?:Bridge}).joblyNativeLogin;
 useEffect(()=>{
  const b=bridge(),exact=()=>window.top===window&&location.pathname===route&&!location.search&&!location.hash;
  const enabled=android&&!!b&&exact()&&typeof crypto.randomUUID==="function";
  setAvailable(enabled);if(!enabled||!b)return;
  const send=(type:string,n:string,message?:string)=>{try{b.postMessage(JSON.stringify({type,nonce:n,message}));}catch{}};
  const receive=async(e:MessageEvent)=>{
   let d;try{d=JSON.parse(String(e.data));}catch{return;}
   const n=nonce.current;
   if(!n||!exact()||d.nonce!==n||d.type!=="submit"||flight.current)return;
   if(typeof d.identifier!=="string"||!d.identifier.trim()||d.identifier.length>40||typeof d.secret!=="string"||!d.secret||d.secret.length>512){send("error",n,"Connexion impossible. Réessayez.");return;}
   flight.current=true;
   try{await latest.current(d.identifier.trim(),d.secret);if(nonce.current===n){send("close",n);nonce.current="";}}
   catch(error){if(nonce.current===n)send("error",n,error instanceof Error?error.message:"Connexion impossible. Réessayez.");}
   finally{flight.current=false;}
  };
  b.onmessage=receive;
  const open=()=>{if(!exact()||flight.current)return;const n=crypto.randomUUID();nonce.current=n;try{b.postMessage(JSON.stringify({type:"open",nonce:n,activation:MANAGED_ACTIVATION_ENABLED,recovery:route==="/partner/login"||JOBLY_IDENTITY_V2||MANAGED_ACTIVATION_ENABLED}));}catch{nonce.current="";}};
  openRef.current=open;
  // Native presentation by default on these two exact Android routes; no automatic authentication.
  const autoTimer=window.setTimeout(()=>{if(!autoOpened.current){autoOpened.current=true;open();}},0);
  const close=()=>{if(nonce.current)send("close",nonce.current);nonce.current="";};
  window.addEventListener("pagehide",close);
  return()=>{window.clearTimeout(autoTimer);openRef.current=null;close();window.removeEventListener("pagehide",close);if(b.onmessage===receive)b.onmessage=null;};
 },[android,route]);
 return {available,open:()=>{if(available&&!flight.current)openRef.current?.();}};
}
