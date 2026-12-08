"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import { alphaActive, type AlphaRole } from "@/lib/alpha-navigation";

// Compatibility handshake: old APK and browser keep their existing navigation.
export function useNativeAlphaTabs(enabled:boolean,role:AlphaRole|null,pathname:string,lang:string) {
  const router=useRouter();
  const [readyFor,setReadyFor]=useState<string|null>(null);
  useEffect(()=>{
    setReadyFor(null);
    if(!enabled||!role||!alphaActive(role,pathname)||!window.joblyAndroid) return;
    const bridge=window.joblyAndroid;
    const nonce=crypto.randomUUID();
    let alive=true;
    const send=(type:string,payload:Record<string,unknown>)=>{try{bridge.postMessage(JSON.stringify({type,payload}));}catch{}};
    const ack=(event:Event)=>{if(alive&&(event as CustomEvent).detail?.nonce===nonce)setReadyFor(pathname);};
    const navigate=(event:Event)=>{
      const detail=(event as CustomEvent).detail;
      if(!alive||detail?.nonce!==nonce||typeof detail.route!=="string"||!detail.route.startsWith("/")||detail.route.startsWith("//")||!alphaActive(role,detail.route))return;
      router.push(detail.route);
    };
    window.addEventListener("jobly:alpha-native-ready",ack);
    window.addEventListener("jobly:alpha-native-navigate",navigate);
    const client=getSupabaseClient();
    const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{
      if(!session||event==="SIGNED_OUT"){setReadyFor(null);send("ALPHA_NAV_RESET",{});}
    });
    void client.auth.getSession().then(({data})=>{
      if(alive&&data.session?.user.id)send("ALPHA_NAV_SYNC",{owner:data.session.user.id,role,route:window.location.pathname+window.location.search,lang,nonce});
    }).catch(()=>{});
    return()=>{alive=false;subscription.unsubscribe();window.removeEventListener("jobly:alpha-native-ready",ack);window.removeEventListener("jobly:alpha-native-navigate",navigate);send("ALPHA_NAV_HIDE",{nonce});};
  },[enabled,role,pathname,lang,router]);
  return readyFor===pathname;
}
