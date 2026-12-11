"use client";
import NativeB6CatalogPreview from "@/components/NativeB6CatalogPreview";
import InstitutionAlphaNav from "@/components/InstitutionAlphaNav";
import {useAndroidAlphaNavigation} from "@/components/useAndroidAlphaNavigation";
import {AlphaWorkspaceOverview} from "@/components/AlphaWorkspaceOverview";
import {useEffect,useRef,useState} from "react";
import {getSupabaseClient} from "@/lib/supabase";
import {useRouter} from "next/navigation";
import {getJoblySessionManager} from "@/lib/session-manager";
import type {InstitutionSummary} from "@/lib/institution-scope";
type Overview={institutions:InstitutionSummary[];institution:InstitutionSummary;kpis:{beneficiaries:number;applications:number;journeys:number;programs:number;communications:number};performance:{currentApplications:number;previousApplications:number;evolutionPercent:number|null};unavailable:string[]};
export default function InstitutionNativeOverview(){
 const router=useRouter();
 const alpha=useAndroidAlphaNavigation();
 const [data,setData]=useState<Overview|null>(null);
 const [selected,setSelected]=useState("");
 const [message,setMessage]=useState("");
 const [loading,setLoading]=useState(true);
 const [retry,setRetry]=useState(0);
 const generation=useRef(0);
 // Never keep displaying a previous account or institution after sign-out or revalidation.
 useEffect(()=>{
  const recheck=()=>{generation.current++;setData(null);setRetry(n=>n+1);};
  const visible=()=>{if(document.visibilityState==="visible")recheck();};
  const revoked=()=>{generation.current++;setData(null);router.replace("/institution/login");};
  const offline=()=>{generation.current++;setData(null);setLoading(false);setMessage("Connexion nécessaire pour consulter les données institutionnelles.");};
  const listener=getSupabaseClient().auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT")revoked();else if(event==="SIGNED_IN"||event==="USER_UPDATED")recheck();});
  window.addEventListener("offline",offline);window.addEventListener("online",recheck);window.addEventListener("jobly:device-session-revoked",revoked);document.addEventListener("visibilitychange",visible);
  return()=>{listener.data.subscription.unsubscribe();window.removeEventListener("offline",offline);window.removeEventListener("online",recheck);window.removeEventListener("jobly:device-session-revoked",revoked);document.removeEventListener("visibilitychange",visible);};
 },[router]);
 useEffect(()=>{
  let live=true;const requestGeneration=++generation.current;const current=()=>live&&requestGeneration===generation.current;setData(null);setLoading(true);setMessage("");
  async function load(){
   try{
    const manager=getJoblySessionManager();
    if(!await manager.getAccessToken()){if(current())router.replace("/institution/login");return;}
    const response=await manager.authenticatedFetch("/api/institution/overview"+(selected?"?institutionId="+encodeURIComponent(selected):""),{cache:"no-store"});
    if(!current())return;
    if(response.status===401){router.replace("/institution/login");return;}
    if(!response.ok){setMessage(response.status===403?"Aucune habilitation institutionnelle active pour cet accès.":"Données indisponibles. Réessayez en ligne.");return;}
    const payload:Overview=await response.json();if(current()&&navigator.onLine)setData(payload);
   }catch{if(current())setMessage("Connexion indisponible. Réessayez en ligne.");}
   finally{if(current())setLoading(false);}
  }
  void load();return()=>{live=false;};
 },[router,selected,retry]);
 async function logout(){
  generation.current++;setData(null);setLoading(true);
  try{await getJoblySessionManager().signOut();router.replace("/institution/login");}
  catch{setLoading(false);setMessage("Déconnexion non confirmée. Réessayez.");}
 }
 const stats=data?[["Bénéficiaires rattachés",data.kpis.beneficiaries],["Candidatures",data.kpis.applications],["Parcours suivis",data.kpis.journeys],["Programmes Mobility",data.kpis.programs],["Communications",data.kpis.communications]]:[];
 return <main className="min-h-[100dvh] bg-slate-50 px-4 py-6 md:px-8 text-[#0A1931]"><div className="mx-auto max-w-7xl">
  <header className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-sm font-bold text-blue-700">JOBLY · Institution</p><h1 className="mt-1 text-2xl font-bold sm:text-3xl">Espace institutionnel</h1></div><button type="button" onClick={()=>void logout()} className="rounded-xl border bg-white px-4 py-2">Se déconnecter</button></header>
  {loading&&<p role="status" className="mt-6">Chargement de l’espace institutionnel…</p>}
  {message&&<section role="alert" className="mt-6 rounded-2xl border bg-white p-5"><p>{message}</p><button type="button" onClick={()=>setRetry(v=>v+1)} className="mt-3 underline">Réessayer</button><a href="/institution/login" className="ml-4 underline">Connexion</a></section>}
  {data&&<><InstitutionAlphaNav authorized={true}/><NativeB6CatalogPreview key={data.institution.id} route="/institution" institutionId={data.institution.id} onInstitutionSelect={id=>{generation.current++;setData(null);setSelected(id);}} onInstitutionLogout={logout}/><section className="mt-6 rounded-2xl border bg-white p-5"><label className="block text-sm font-medium">Institution autorisée<select value={data.institution.id} onChange={e=>{generation.current++;setData(null);setSelected(e.target.value);}} className="mt-2 block w-full max-w-md rounded-xl border p-3">{data.institutions.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select></label><h2 className="mt-4 text-2xl font-bold">{data.institution.name}</h2></section>
  {alpha?<div className="mt-5"><AlphaWorkspaceOverview eyebrow="Institution" title={data.institution.name} description="Synthèse du périmètre institutionnel autorisé. Les données non disponibles restent explicitement signalées." metrics={[{label:"Bénéficiaires rattachés",value:data.kpis.beneficiaries},{label:"Candidatures",value:data.kpis.applications},{label:"Parcours suivis",value:data.kpis.journeys},{label:"Programmes Mobility",value:data.kpis.programs},{label:"Communications",value:data.kpis.communications}]} actions={[{label:"Ouvrir Mobility",href:"/institution/mobility"}]}/></div>:<section className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{stats.map(([label,value])=><article key={label} className="rounded-2xl border bg-white p-5"><p className="text-sm text-slate-600">{label}</p><p className="mt-2 text-3xl font-bold">{value}</p></article>)}</section>}
  <section className="mt-5 rounded-2xl border bg-white p-5"><h2 className="font-bold text-xl">Performance des candidatures</h2><p className="mt-2 text-sm text-slate-600">Profils actuellement rattachés à cette institution, sur deux périodes de 30 jours.</p><div className="mt-4 grid gap-3 sm:grid-cols-3"><p>Période actuelle : <strong>{data.performance.currentApplications}</strong></p><p>Précédente : <strong>{data.performance.previousApplications}</strong></p><p>Évolution : <strong>{data.performance.evolutionPercent===null?"Non calculable":data.performance.evolutionPercent+" %"}</strong></p></div></section>
  <section className="mt-5 rounded-2xl border bg-white p-5"><h2 className="font-bold text-xl">Partenariats, projets, rapports et objectifs</h2><p className="mt-2 text-slate-600">Données non disponibles dans le référentiel actuel. Aucun chiffre estimé ne sera affiché.</p></section>
  {!alpha&&<a href="/institution/mobility" className="mt-5 inline-block rounded-xl bg-[#22448B] px-5 py-3 font-bold text-white">Ouvrir Mobility</a>}</>}
 </div></main>;
}
