"use client";
import { useEffect,useState } from "react";
type Report={title:string;fileFormat:string;createdAt:string;shareExpiresAt:string;payload:{range?:{from:string;to:string};rows?:Record<string,unknown>[];series?:unknown[]}};
export default function SharedAnalyticsReport({params}:{params:Promise<{token:string}>}){
 const [token,setToken]=useState("");
 const [view,setView]=useState<{token:string;report:Report|null;error:string;loading:boolean}>({token:"",report:null,error:"",loading:true});
 useEffect(()=>{let live=true;params.then(p=>{if(live)setToken(p.token);}).catch(()=>{if(live)setView({token:"",report:null,error:"Lien invalide.",loading:false});});return()=>{live=false;};},[params]);
 useEffect(()=>{
   if(!token)return;
   let live=true,generation=0;
   let controller:AbortController|null=null;
   let expiryTimer:ReturnType<typeof setTimeout>|undefined;
   const clear=()=>{if(expiryTimer!==undefined)clearTimeout(expiryTimer);};
   const hide=()=>{generation++;controller?.abort();clear();if(live)setView({token,report:null,error:"",loading:true});};
   const load=async()=>{
     hide();
     if(document.visibilityState==="hidden")return;
     const request=++generation;
     const active=new AbortController();controller=active;
     const current=()=>live&&request===generation&&!active.signal.aborted;
     try{
       const response=await fetch("/api/shared/analytics/"+encodeURIComponent(token),{cache:"no-store",referrerPolicy:"no-referrer",signal:active.signal});
       if(!response.ok)throw new Error("Lien indisponible.");
       const report:Report=await response.json();
       const expiry=Date.parse(report.shareExpiresAt);
       if(!Number.isFinite(expiry)||expiry<=Date.now()||!report.payload||typeof report.title!=="string")throw new Error("Lien invalide.");
       if(!current())return;
       setView({token,report,error:"",loading:false});
       expiryTimer=setTimeout(()=>{if(current())setView({token,report:null,error:"Lien expiré. Rouvrez le rapport pour vérifier sa disponibilité.",loading:false});},Math.min(expiry-Date.now(),2147483647));
     }catch{if(current())setView({token,report:null,error:"Lien expiré, révoqué ou indisponible.",loading:false});}
   };
   const onVisibility=()=>{if(document.visibilityState==="hidden")hide();else void load();};
   const onPageShow=()=>{void load();};
   const onPageHide=()=>hide();
   void load();
   document.addEventListener("visibilitychange",onVisibility);
   window.addEventListener("pageshow",onPageShow);
   window.addEventListener("pagehide",onPageHide);
   window.addEventListener("offline",hide);
   window.addEventListener("online",onPageShow);
   return()=>{live=false;generation++;controller?.abort();clear();document.removeEventListener("visibilitychange",onVisibility);window.removeEventListener("pageshow",onPageShow);window.removeEventListener("pagehide",onPageHide);window.removeEventListener("offline",hide);window.removeEventListener("online",onPageShow);};
 },[token]);
 const {report,error,loading}=view.token===token?view:{report:null,error:"",loading:true};
 if(loading)return <main className="grid min-h-screen place-items-center text-sm">Ouverture du rapport sécurisé…</main>;
 if(error||!report)return <main className="mx-auto max-w-xl p-8"><h1 className="text-xl font-black text-slate-900">Rapport indisponible</h1><p className="mt-2 text-sm text-slate-500">{error||"Lien expiré."}</p></main>;
 return <main className="min-h-screen bg-slate-50 p-4 sm:p-8"><div className="mx-auto max-w-5xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-8"><p className="text-xs font-black uppercase tracking-widest text-blue-700">JOBLY · INTELLIGENCE 360</p><h1 className="mt-2 text-2xl font-black text-slate-900">{report.title}</h1><p className="mt-2 text-xs text-slate-500">Partage en lecture seule · expire le {new Date(report.shareExpiresAt).toLocaleString("fr-FR")}</p><div className="mt-6 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500">{Object.keys(report.payload.rows?.[0]||{}).map(k=><th key={k} className="p-3">{k.replaceAll("_"," ")}</th>)}</tr></thead><tbody>{(report.payload.rows||[]).map((row,i)=><tr key={i} className="border-b border-slate-100">{Object.values(row).map((v,j)=><td key={j} className="p-3 text-slate-700">{String(v??"—")}</td>)}</tr>)}</tbody></table></div><p className="mt-5 text-[10px] text-slate-400">Ce document reflète les données au moment de sa génération. Les valeurs indisponibles ne sont pas assimilées à zéro.</p></div></main>;
}
