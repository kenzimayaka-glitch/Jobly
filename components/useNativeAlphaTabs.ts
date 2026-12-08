"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import { alphaNativeActive, type AlphaNativeRole } from "@/lib/alpha-navigation";

// Compatibility handshake: old APK and browser keep their existing navigation.
export function useNativeAlphaTabs(enabled:boolean,role:AlphaNativeRole|null,pathname:string,lang:string) {
  const router=useRouter();
  const [readyFor,setReadyFor]=useState<string|null>(null);
  useEffect(()=>{
    setReadyFor(null);
    if(!enabled||!role||!alphaNativeActive(role,pathname)||!window.joblyAndroid) return;
    const bridge=window.joblyAndroid;
    if(typeof crypto.randomUUID!=="function") return; // older WebViews keep the web navigation
    const nonce=crypto.randomUUID();
    let alive=true;
    const send=(type:string,payload:Record<string,unknown>)=>{try{bridge.postMessage(JSON.stringify({type,payload}));}catch{}};
    const ack=(event:Event)=>{if(alive&&currentOwner&&(event as CustomEvent).detail?.nonce===nonce)setReadyFor(pathname);};
    const navigate=(event:Event)=>{
      const detail=(event as CustomEvent).detail;
      if(!alive||!currentOwner||detail?.nonce!==nonce||typeof detail.route!=="string"||!detail.route.startsWith("/")||detail.route.startsWith("//")||!alphaNativeActive(role,detail.route))return;
      if(detail.back===true)router.replace(detail.route);else router.push(detail.route);
    };
    window.addEventListener("jobly:alpha-native-ready",ack);
    window.addEventListener("jobly:alpha-native-navigate",navigate);
    const client=getSupabaseClient();
    let currentOwner:string|null=null;
    const syncOwner=(owner:string|null)=>{
      if(!alive)return;
      if(!owner){currentOwner=null;setReadyFor(null);send("ALPHA_NAV_RESET",{});return;}
      if(currentOwner&&currentOwner!==owner){setReadyFor(null);send("ALPHA_NAV_RESET",{});}
      currentOwner=owner;
      send("ALPHA_NAV_SYNC",{owner,role,route:window.location.pathname+window.location.search,lang,nonce});
    };
    let authObserved=false;
    const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{
      authObserved=true;
      syncOwner(session?.user.id??null);
    });
    void client.auth.getSession().then(({data})=>{
      if(!authObserved)syncOwner(data.session?.user.id??null);
    }).catch(()=>{});
    const revoked=()=>{authObserved=true;syncOwner(null);};
    window.addEventListener("jobly:device-session-revoked",revoked);
    return()=>{alive=false;window.removeEventListener("jobly:device-session-revoked",revoked);subscription.unsubscribe();window.removeEventListener("jobly:alpha-native-ready",ack);window.removeEventListener("jobly:alpha-native-navigate",navigate);send("ALPHA_NAV_HIDE",{nonce});};
  },[enabled,role,pathname,lang,router]);
  return enabled&&role!==null&&readyFor===pathname;
}
