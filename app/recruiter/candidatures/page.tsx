"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import PageHeader from "../../../components/PageHeader";
import BottomNav, { RECRUITER_NAV } from "../../../components/BottomNav";
import DecorativeBackground from "../../../components/DecorativeBackground";
import { getGmailConnection, sendEmailFromRecruiter } from "../../../lib/gmailService";
import { calculateATSScore } from "../../../lib/atsService";
import { getEmailTemplate } from "../../../lib/viralityService";
import {useAndroidAlphaNavigation} from "@/components/useAndroidAlphaNavigation";
import Link from "next/link";

function ScoreRing({ score, size="sm" }: { score:number; size?: "sm"|"md" }) {
  const radius = size === "sm" ? 17 : 22;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.max(0, Math.min(100, score)) / 100);
  return <svg width={size === "sm" ? 40 : 50} height={size === "sm" ? 40 : 50} viewBox="0 0 50 50" aria-label={`Score ATS ${score}%`}><circle cx="25" cy="25" r={radius} fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="4"/><circle cx="25" cy="25" r={radius} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} transform="rotate(-90 25 25)"/><text x="25" y="29" textAnchor="middle" fontSize="9" fontWeight="800" fill="currentColor">{score}</text></svg>;
}

type Application = { id: string; recruiterJobId: string | null; jobTitle: string | null; status: string; candidateName: string; candidateEmail: string; profilePhotoUrl: string | null; cvUrl: string | null; cvPhotoUrl: string | null; letterText: string; atsScore: number | null; viewedAt: string | null; createdAt: string; updatedAt: string };
const FILTERS = [["all","Tous"],["ats","ATS Validé"],["INTERVIEW","Convoqué"],["REJECTED","Refusé"]] as const;
function statusLabel(status: string) { return ({DISCOVERED:"Découverte",PREPARED:"Préparée",USER_REVIEW:"À examiner",SUBMITTED:"Reçue",ACKNOWLEDGED:"Vue",INTERVIEW:"Convoqué",OFFER:"Accepté",REJECTED:"Refusé"} as Record<string,string>)[status] || status; }

export default function UnifiedApplicationsPage() {
  const router = useRouter();
  const alpha=useAndroidAlphaNavigation();const [query,setQuery]=useState("");
  const [token,setToken]=useState<string|null>(null); const [applications,setApplications]=useState<Application[]>([]); const [filter,setFilter]=useState<(typeof FILTERS)[number][0]>("all"); const [loading,setLoading]=useState(true); const [busy,setBusy]=useState<string|null>(null); const [importing,setImporting]=useState(false); const [toast,setToast]=useState(""); const [gmail,setGmail]=useState(getGmailConnection());
  const load=useCallback(async()=>{ const session=await getSupabaseClient().auth.getSession(); if(!session.data.session){router.replace("/");return;} const t=session.data.session.access_token; setToken(t); const res=await fetch("/api/recruiter/applications",{headers:{Authorization:`Bearer ${t}`}}); const body=await res.json(); if(res.ok) setApplications(body.applications||[]); else setToast(body.message||"Impossible de charger les candidatures."); setLoading(false); },[router]);
  useEffect(()=>{load();},[load]);
  const visible=useMemo(()=>applications.filter(a=>(filter==="all" ? true : filter==="ats" ? (a.atsScore ?? 0)>=65 : a.status===filter)&&(!alpha||!query.trim()||[a.candidateName,a.jobTitle].filter(Boolean).join(" ").toLowerCase().includes(query.trim().toLowerCase()))),[applications,filter,alpha,query]);
  async function importGmail(){ if(!token)return; if(!gmail.connected){router.push("/recruiter/settings?from=candidatures");return;} setImporting(true); try{const res=await fetch("/api/recruiter/gmail/import",{method:"POST",headers:{Authorization:`Bearer ${token}`}});const body=await res.json();if(!res.ok)throw new Error(body.message||"Import Gmail impossible.");setToast(`${body.imported} CV importé(s), ${body.skipped} déjà traité(s)/ignoré(s).`);await load();}catch(e){setToast(e instanceof Error?e.message:"Import Gmail impossible.");}finally{setImporting(false);} }
  async function decide(app: Application, decision:"accept"|"reject") {
    if (!token || busy) return;
    setBusy(app.id);
    try {
      if (!gmail.connected || !gmail.email) throw new Error("Connectez le compte Gmail du recruteur.");
      if (!app.updatedAt || !app.candidateEmail) throw new Error("Actualisez le dossier et vérifiez l’adresse du candidat.");
      const status = decision==="accept" ? "INTERVIEW" : "REJECTED";
      if (app.status === status) throw new Error("Décision déjà enregistrée. Aucun nouvel e-mail envoyé.");
      const emailTemplate = getEmailTemplate(decision,app.candidateName,"Votre entreprise");
      const res = await fetch(`/api/recruiter/applications/${app.id}`, {
        method: "PATCH",
        headers: {"Content-Type":"application/json",Authorization:`Bearer ${token}`},
        body: JSON.stringify({status, expectedUpdatedAt:app.updatedAt}),
      });
      const body = await res.json();
      if (res.status === 409) await load();
      if (!res.ok) throw new Error(body.message || "Mise à jour impossible.");
      const saved = body.application;
      if (saved?.id !== app.id || saved.status !== status || saved.statusSource !== "RECRUITER" ||
          !saved.updatedAt || saved.updatedAt === app.updatedAt) {
        await load();
        throw new Error("Décision à vérifier. Aucun e-mail envoyé.");
      }
      setApplications(prev=>prev.map(x=>x.id===app.id?{...x,status,updatedAt:saved.updatedAt}:x));
      try {
        await sendEmailFromRecruiter({to:app.candidateEmail,subject:emailTemplate.subject,
          body:emailTemplate.bodyWithPub, expectedToken:token});
        setToast("Décision enregistrée et e-mail envoyé.");
      } catch {
        setToast("Décision enregistrée. Envoi non confirmé. Vérifiez le dossier des messages envoyés avant toute relance.");
      }
    } catch(e) {
      setToast(e instanceof Error?e.message:"Action impossible.");
    } finally {
      setBusy(null);
    }
  }
  async function openCv(app:Application){if(app.cvUrl)window.open(app.cvUrl,"_blank","noopener,noreferrer");else setToast("CV non joint à cette candidature.");}
  if(loading)return <main className="grid min-h-[100dvh] place-items-center bg-[#F7FAFF] font-bold text-navy">Chargement…</main>;
  return <main className="relative min-h-[100dvh] bg-[#F7FAFF] pb-28 text-navy"><DecorativeBackground/><div className="relative z-10"><PageHeader label="Candidatures Unifiées" eyebrow="RECRUTEUR" initial="R" role="recruiter" onBack={()=>router.push("/recruiter")} contextActions={alpha?[{label:"Actualiser",onSelect:()=>void load()},{label:"Recrutement 360°",href:"/recruiter/applications360"}]:[]}/><div className="mx-auto max-w-5xl px-5 py-5">{toast&&<button onClick={()=>setToast("")} className="mb-4 w-full rounded-2xl bg-blue-50 px-4 py-3 text-left text-xs font-extrabold text-[#0057B8]">{toast}</button>}{alpha&&<div className="mb-4 space-y-3"><h1 className="text-2xl font-extrabold">Candidatures</h1><input aria-label="Rechercher une candidature" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Candidat, poste…" className="alpha-filter min-h-12 w-full rounded-2xl border px-4"/><Link href="/recruiter/applications360" className="inline-flex min-h-11 items-center font-bold text-jobly-blue">Recrutement 360° →</Link></div>}<div className="flex flex-wrap gap-2">{FILTERS.map(([key,label])=><button key={key} aria-pressed={filter===key} onClick={()=>setFilter(key)} className={`rounded-full border px-3.5 py-2 text-xs font-extrabold ${filter===key?"border-[#0057B8] bg-[#0057B8] text-white":"border-slate-200 bg-white text-navy"}`}>{label}</button>)}<button disabled={importing} onClick={importGmail} className="ml-auto rounded-full bg-[#FFE135] px-4 py-2 text-xs font-extrabold text-navy disabled:opacity-60">{importing?"Import Gmail…":"Importer depuis Gmail"}</button></div><section className="mt-4 overflow-hidden rounded-[24px] bg-white shadow-sm"><div className="hidden grid-cols-[1.4fr_1fr_110px_80px_80px_110px_170px] gap-3 border-b border-slate-100 px-4 py-3 text-[10px] font-black uppercase tracking-wide text-jobly-gray md:grid"><span>Poste</span><span>Nom</span><span>Score ATS</span><span>CV</span><span>LM</span><span>Statut</span><span>Actions</span></div>{visible.length===0?<div className="p-8 text-center text-sm font-semibold text-jobly-gray">Aucune candidature dans ce filtre.</div>:<div className="divide-y divide-slate-100">{visible.map(app=>{const score=app.atsScore??calculateATSScore(app.letterText||"",app.jobTitle||"").score;return <div key={app.id} className="grid gap-3 px-4 py-4 md:grid-cols-[1.4fr_1fr_110px_80px_80px_110px_170px] md:items-center"><div><p className="text-sm font-extrabold">{app.jobTitle||"Offre"}</p><p className="mt-1 text-[10px] text-jobly-gray">{new Date(app.createdAt).toLocaleDateString("fr-FR")}</p></div><div className="flex items-center gap-2"><div className="grid h-9 w-9 place-items-center rounded-full bg-blue-50 text-xs font-black text-[#0057B8]">{app.candidateName.slice(0,1).toUpperCase()}</div><div><p className="text-xs font-extrabold">{app.candidateName}</p><p className="truncate text-[10px] text-jobly-gray">{app.candidateEmail}</p></div></div><div className="flex items-center gap-2"><ScoreRing score={score} size="sm"/><span className="text-xs font-black">{score}%</span></div><button onClick={()=>openCv(app)} className="rounded-full bg-blue-50 px-3 py-2 text-[10px] font-black text-[#0057B8]">👁 CV</button><button onClick={()=>setToast(app.letterText||"Aucune lettre de motivation disponible.")} className="rounded-full bg-slate-100 px-3 py-2 text-[10px] font-black">LM</button><span className={`w-fit rounded-full px-2.5 py-1 text-[10px] font-black ${app.status==="REJECTED"?"bg-red-50 text-red-600":app.status==="INTERVIEW"?"bg-amber-50 text-amber-700":"bg-emerald-50 text-emerald-700"}`}>{statusLabel(app.status)}</span><div className="flex gap-2"><button disabled={busy!==null} onClick={()=>decide(app,"accept")} className="rounded-full bg-emerald-500 px-3 py-2 text-[10px] font-black text-white disabled:opacity-50">Valider</button><button disabled={busy!==null} onClick={()=>decide(app,"reject")} className="rounded-full bg-slate-200 px-3 py-2 text-[10px] font-black text-navy disabled:opacity-50">Refuser</button></div></div>})}</div>}</section></div></div><BottomNav active="/recruiter/candidatures" items={RECRUITER_NAV}/></main>;
}
