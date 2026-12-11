"use client";
import NativeB6CatalogPreview from "@/components/NativeB6CatalogPreview";
import {useEffect,useState} from "react";
import QRCode from "qrcode";
import {passUrl} from "@/lib/site";
import {getSupabaseClient} from "@/lib/supabase";
type Pass={passCode:string;passUsages:number};
export default function PassPage(){
 const [pass,setPass]=useState<Pass|null>(null),[src,setSrc]=useState(""),[message,setMessage]=useState("Vérification du pass…");
 useEffect(()=>{
  const client=getSupabaseClient();let active=true,generation=0,expiry:number|undefined;
  const clear=()=>{++generation;window.clearTimeout(expiry);setPass(null);setSrc("");};
  async function load(){
   clear();const n=generation;setMessage("Vérification du pass…");
   try{
    const s=await client.auth.getSession(),token=s.data.session?.access_token;
    if(!active||n!==generation)return;
    if(!token||!s.data.session?.user.id){setMessage("Connexion requise.");return;}
    const owner=s.data.session.user.id;const started=Date.now();
    const response=await fetch("/api/mobility/pass",{headers:{Authorization:"Bearer "+token},cache:"no-store"});
    const body=await response.json();
    if(!active||n!==generation||(await client.auth.getSession()).data.session?.user.id!==owner||!active||n!==generation)return;
    if(!response.ok)throw Error(body.message||"Pass indisponible.");
    if(!body.pass){setMessage("Votre pass sera généré après vérification du financement.");return;}
    const p=body.pass as Pass;
    if(!/^JOBLY-MOB-[0-9a-f]{32}$/.test(p.passCode)||!Number.isInteger(p.passUsages)||p.passUsages<0)throw Error("Pass invalide.");
    if(p.passUsages===0){setMessage("Pass épuisé : aucun usage disponible.");return;}
    if(Date.now()-started>=30000){setMessage("Vérification expirée. Actualisez la page.");return;}
    expiry=window.setTimeout(()=>{if(active&&n===generation){clear();setMessage("Vérification expirée. Actualisez la page.");}},Math.max(0,30000-(Date.now()-started)));
    setPass(p);setMessage("");
    if(p.passUsages>0){const image=await QRCode.toDataURL(passUrl(p.passCode),{width:260,margin:2});if(active&&n===generation)setSrc(image);}
   }catch{if(active&&n===generation){clear();setMessage("Impossible de vérifier votre pass.");}}
  }
  const sub=client.auth.onAuthStateChange(event=>{if(event==="SIGNED_OUT"){clear();setMessage("Connexion requise.");}else if(event==="SIGNED_IN"){clear();void Promise.resolve().then(()=>{if(active)void load();});}});
  const refresh=()=>{if(document.visibilityState==="visible")void load();else clear();};
  const offline=()=>{clear();setMessage("Connexion nécessaire pour vérifier le pass.");};
  window.addEventListener("focus",refresh);window.addEventListener("online",refresh);window.addEventListener("offline",offline);document.addEventListener("visibilitychange",refresh);
  void load();
  return()=>{active=false;++generation;window.clearTimeout(expiry);sub.data.subscription.unsubscribe();window.removeEventListener("focus",refresh);window.removeEventListener("online",refresh);window.removeEventListener("offline",offline);document.removeEventListener("visibilitychange",refresh);};
 },[]);
 return <section className="min-h-[100dvh] bg-transparent px-5 py-8"><div className="mx-auto max-w-sm"><NativeB6CatalogPreview route="/bons-plans/mobility/talent/pass"/><span className="rounded-full bg-[#FFF5CC] px-3 py-1 text-xs font-black text-[#8A6500]">MON PASS</span>{!pass?<div className="mt-7 talent-card rounded-[24px] border bg-white p-8 text-center shadow-sm"><h1 className="text-xl font-black">Pass verrouillé</h1><p role="status" className="mt-2 text-sm text-slate-500">{message}</p><button type="button" onClick={()=>window.location.reload()} className="mt-4 min-h-12 rounded-xl border px-4">Actualiser le pass</button></div>:<div className="mt-7 talent-card rounded-[28px] border bg-white p-6 text-center shadow-sm"><p className="text-xs font-black text-slate-500">JOBLY MOBILITY PASS</p><h1 className="mt-2 break-all text-xl font-black">{pass.passCode}</h1>{src&&pass.passUsages>0&&<img src={src} alt="QR Pass Jobly Mobility" className="mx-auto mt-5 rounded-2xl"/>}<div className="mt-4 rounded-2xl bg-[#FFF8D9] p-3 text-sm font-black">{pass.passUsages} usage(s) disponible(s)</div></div>}</div></section>;
}
