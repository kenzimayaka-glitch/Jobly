"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {getSupabaseClient} from "@/lib/supabase";
import AppShell from "@/components/ui/AppShell";
import {Button,Card,EmptyState,ErrorState,LoadingState,PageIntro,Section} from "@/components/ui";
export default function Applications360(){
const[apps,setApps]=useState<any[]>([]),[state,setState]=useState("loading"),[error,setError]=useState(""),[busy,setBusy]=useState(false);
const generation=useRef(0),activeOwner=useRef<string|null>(null),locked=useRef(false);
const load=useCallback(async()=>{
 const current=++generation.current;
 setApps([]);setError("");setState("loading");
 try{
  const {data:{session},error:sessionError}=await getSupabaseClient().auth.getSession();
  if(sessionError||!session)throw new Error("Session requise.");
  if(current!==generation.current)return;
  activeOwner.current=session.user.id;
  const r=await fetch("/api/recruitment360/applications",{headers:{Authorization:`Bearer ${session.access_token}`},cache:"no-store"});
  const d=await r.json();if(!r.ok)throw new Error(d.message||"Candidatures indisponibles.");
  const {data:{session:fresh}}=await getSupabaseClient().auth.getSession();
  if(current!==generation.current||fresh?.user.id!==session.user.id)return;
  setApps(Array.isArray(d.applications)?d.applications:[]);setState("ready");
 }catch(e){if(current!==generation.current)return;setApps([]);setError(e instanceof Error?e.message:"Erreur");setState("error")}
},[]);
useEffect(()=>{
 void load();
 const {data:{subscription}}=getSupabaseClient().auth.onAuthStateChange((event,session)=>{
  if(event==="SIGNED_OUT"||!session||(activeOwner.current!==null&&activeOwner.current!==session.user.id)){
   ++generation.current;activeOwner.current=null;setApps([]);setError("Session modifiée. Veuillez actualiser.");setState("error");
  }
 });
 return()=>{++generation.current;subscription.unsubscribe()};
},[load]);
async function action(b:any){
 if(locked.current||state!=="ready"||!apps.some(a=>a.id===b.applicationId))return;
 locked.current=true;setBusy(true);setError("");
 const current=generation.current,owner=activeOwner.current;
 try{
  const {data:{session}}=await getSupabaseClient().auth.getSession();
  if(!session||session.user.id!==owner||current!==generation.current)throw new Error("Session modifiée.");
  const r=await fetch("/api/recruitment360/applications",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${session.access_token}`},body:JSON.stringify(b),cache:"no-store"});
  const d=await r.json();
  if(current!==generation.current)return;
  if(!r.ok)throw new Error(d.message||"Action impossible.");
  await load();
 }catch(e){if(current===generation.current)setError(e instanceof Error?e.message:"Action impossible. Actualisez avant de réessayer.")}
 finally{locked.current=false;setBusy(false)}
}
return <AppShell role="recruiter" active="/recruiter/applications360" title="Candidatures 360°" eyebrow="RECRUTEMENT 360°" initial="R" width="lg"><PageIntro eyebrow="LOT 3" title="Candidatures & sélection" subtitle="ATS, critères, justificatifs, vivier et décisions de présélection." actions={<Button href="/recruiter">Tableau de bord</Button>}/>{state==="loading"&&<LoadingState/>}{state==="ready"&&error&&<div role="alert" className="mb-3 rounded-xl border p-3">{error} <button type="button" onClick={()=>void load()}>Actualiser</button></div>}{state==="error"&&<ErrorState title={error} onRetry={load}/>} {state==="ready"&&(apps.length?<div className="space-y-3">{apps.map(a=><Card key={a.id}><div className="flex flex-col gap-3"><div><h2 className="font-black">{a.userId}</h2><p className="text-sm text-muted">{a.status} · ATS {a.assessment?.atsScore??"—"} · Complétude {a.assessment?.profileCompleteness??"—"}%</p><p className="text-sm">{a.letterText||"Lettre non renseignée."}</p></div><div className="flex flex-wrap gap-2"><Button disabled={busy} size="sm" onClick={()=>void action({action:"score",applicationId:a.id})}>Recalculer ATS</Button><Button disabled={busy} size="sm" onClick={()=>void action({action:"shortlist",applicationId:a.id,status:"SHORTLISTED"})}>Retenir</Button><Button disabled={busy} size="sm" variant="ghost" onClick={()=>void action({action:"shortlist",applicationId:a.id,status:"RESERVE"})}>Vivier</Button><Button disabled={busy} size="sm" variant="ghost" onClick={()=>void action({action:"shortlist",applicationId:a.id,status:"DEFERRED",deferUntil:new Date(Date.now()+7*86400000).toISOString()})}>Différer 7 j</Button><Button disabled={busy} size="sm" variant="ghost" onClick={()=>{const reason=prompt("Motif du refus (5 caractères min.)")||"";if(reason)void action({action:"shortlist",applicationId:a.id,status:"REJECTED",reason})}}>Refuser</Button></div></div></Card>)} </div>:<EmptyState title="Aucune candidature à traiter"/>)}</AppShell>}
