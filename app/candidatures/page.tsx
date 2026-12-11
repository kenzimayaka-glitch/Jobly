"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import PageHeader from "../../components/PageHeader";
import BottomNav from "../../components/BottomNav";
import TalentBackground from "../../components/TalentBackground";
import {useAndroidAlphaNavigation} from "../../components/useAndroidAlphaNavigation";
import {useI18n} from "@/lib/i18n";
import Link from "next/link";

// Écran "Candidatures" (Statut.md spec 12.2) — consomme /api/applications (GET/POST)
// et /api/applications/[id] (PATCH côté candidat : preuve, entretien, statut final).

type Application = {
  id: string;
  source: "discovery" | "recruiter";
  status: "DISCOVERED" | "PREPARED" | "USER_REVIEW" | "SUBMITTING" | "SUBMITTED" | "ACKNOWLEDGED" | "INTERVIEW" | "OFFER" | "REJECTED";
  statusLabel: string;
  statusSource: "CANDIDATE" | "RECRUITER";
  proofUrl: string | null;
  submittedAt?: string | null;
  viewedAt: string | null;
  interviewAt: string | null;
  createdAt: string;
  updatedAt: string;
  job: { title: string; location: string | null; contractType: string | null; remoteMode: string | null; companyName: string | null } | null;
};

type Counters = { envoyees: number; vues: number; entretien: number };

const STATUS_STYLE: Record<Application["status"], string> = {
  DISCOVERED: "bg-slate-100 text-jobly-gray",
  PREPARED: "bg-slate-100 text-jobly-gray",
  USER_REVIEW: "bg-[#FFF8D9] text-amber-600",
  SUBMITTING: "bg-slate-100 text-jobly-gray",
  SUBMITTED: "bg-blue-50 text-jobly-blue",
  ACKNOWLEDGED: "bg-blue-50 text-jobly-blue",
  INTERVIEW: "bg-[#FFF8D9] text-amber-600",
  OFFER: "bg-blue-50 text-jobly-blue",
  REJECTED: "bg-red-50 text-red-500",
};

function ApplicationTimeline({app,en}:{app:Application;en:boolean}){
  const date=(value:string|null|undefined)=>value&&Number.isFinite(Date.parse(value))?value:null;
  const events=[{label:en?"Created":"Créée",date:date(app.createdAt)},{label:en?"Submitted":"Envoyée",date:date(app.submittedAt)},{label:en?"Viewed":"Consultée",date:date(app.viewedAt)}].filter(e=>e.date).sort((a,b)=>Date.parse(a.date!)-Date.parse(b.date!));
  const interview=date(app.interviewAt);
  return <section aria-label={en?"Application timeline":"Chronologie de candidature"} className="rounded-2xl border border-slate-100 p-3">
    <h3 className="text-sm font-extrabold">{en?"Recorded milestones":"Jalons enregistrés"}</h3>
    <ol className="mt-3 space-y-3 border-l-2 border-slate-200 pl-4">{events.map(e=><li key={e.label} className="relative text-xs"><span aria-hidden="true" className="absolute -left-[21px] top-1 h-2 w-2 rounded-full bg-jobly-blue"/><strong>{e.label}</strong><time dateTime={e.date!} className="block text-jobly-gray">{new Date(e.date!).toLocaleString(en?"en-GB":"fr-FR")}</time></li>)}</ol>
    {interview&&<p className="mt-3 text-xs"><strong>{en?"Interview scheduled":"Entretien planifié"} · </strong><time dateTime={interview}>{new Date(interview).toLocaleString(en?"en-GB":"fr-FR")}</time></p>}
    <p className="mt-3 text-xs font-bold">{en?"Current recorded status":"Statut actuel enregistré"} : {app.statusLabel}</p>
    <p className="mt-1 text-[11px] text-jobly-gray">{en?"Missing dates are not inferred.":"Les dates manquantes ne sont pas estimées."}</p>
  </section>;
}

export default function CandidaturesPage() {
  const router = useRouter();
  const alpha=useAndroidAlphaNavigation();const {lang}=useI18n();const en=lang==="en";
  const [stage,setStage]=useState<"all"|"progress"|"interview"|"result">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [apps, setApps] = useState<Application[]>([]);
  const [counters, setCounters] = useState<Counters>({ envoyees: 0, vues: 0, entretien: 0 });
  const [openId, setOpenId] = useState<string | null>(null);
  const [proofDraft, setProofDraft] = useState<Record<string, string>>({});
  const [interviewDraft, setInterviewDraft] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const sessionEpoch=useRef(0);
  const ownerRef=useRef<string|null>(null);
  const timelinePreview=useRef<(()=>void)|null>(null);
  const previewEpoch=useRef(0);
  const patchBusy=useRef(false);
  const nativeLocked=useRef(new Set<string>());
  const catalogOpened=useRef(false);
  const [catalogEpoch,setCatalogEpoch]=useState(0);

  const load = useCallback(async (t: string) => {
    const epoch=sessionEpoch.current;
    setError(null);
    try {
      const res = await fetch("/api/applications", { cache:"no-store",headers: { Authorization: `Bearer ${t}` } });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || "Candidatures indisponibles.");
      if(sessionEpoch.current!==epoch)return;
      setApps(body.applications || []);
      setCounters(body.counters || { envoyees: 0, vues: 0, entretien: 0 });
    } catch (e) {
      if(sessionEpoch.current===epoch)setError(e instanceof Error ? e.message : "Erreur de chargement.");
    } finally {
      if(sessionEpoch.current===epoch)setLoading(false);
    }
  }, []);

  useEffect(() => {
    let live=true;const client=getSupabaseClient();
    const clear=()=>{catalogOpened.current=false;previewEpoch.current++;timelinePreview.current?.();sessionEpoch.current++;ownerRef.current=null;setToken(null);setApps([]);setCounters({envoyees:0,vues:0,entretien:0});setOpenId(null);setProofDraft({});setInterviewDraft({});setNotice(null);setSavingId(null);setLoading(false);};
    const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"||(ownerRef.current&&session?.user.id!==ownerRef.current)){clear();router.replace("/");}});
    const revoke=()=>{clear();router.replace("/");};window.addEventListener("jobly:device-session-revoked",revoke);
    const epoch=sessionEpoch.current;
    void client.auth.getSession().then(({data})=>{if(!live||sessionEpoch.current!==epoch)return;if(!data.session){clear();router.replace("/");return;}ownerRef.current=data.session.user.id;setToken(data.session.access_token);void load(data.session.access_token);}).catch(()=>{if(live){clear();setError("Session indisponible.");}});
    return()=>{live=false;previewEpoch.current++;timelinePreview.current?.();sessionEpoch.current++;subscription.unsubscribe();window.removeEventListener("jobly:device-session-revoked",revoke);};
  }, [router, load]);

  async function patch(id: string, payload: Record<string, unknown>, native=false) {
    if (!token||!ownerRef.current||patchBusy.current||nativeLocked.current.has(id)) return;
    const owner=ownerRef.current;const epoch=sessionEpoch.current;
    patchBusy.current=true;setSavingId(id);
    setNotice(null);
    try {
      const fresh=await getSupabaseClient().auth.getSession();
      if(sessionEpoch.current!==epoch||fresh.data.session?.user.id!==owner||ownerRef.current!==owner)return;
      const accessToken=fresh.data.session.access_token;
      if(native)nativeLocked.current.add(id);
      const res = await fetch(`/api/applications/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      if(sessionEpoch.current!==epoch)return;
      if (!res.ok) {
        if(res.status===409)await load(accessToken);
        if(sessionEpoch.current===epoch)setNotice(body.message || "Mise à jour impossible.");
        return;
      }
      if(native){
        const fresh=await getSupabaseClient().auth.getSession();
        if(sessionEpoch.current!==epoch||fresh.data.session?.user.id!==owner)return;
        const response=await fetch("/api/applications",{cache:"no-store",headers:{Authorization:"Bearer "+fresh.data.session.access_token}});
        const read=await response.json().catch(()=>({})),latest=await getSupabaseClient().auth.getSession();
        if(sessionEpoch.current!==epoch||latest.data.session?.user.id!==owner)return;
        const actual=Array.isArray(read.applications)?read.applications.find((a:Application)=>a.id===id):null;
        const expectedStatus=payload.proofUrl?"SUBMITTED":payload.interviewAt?"INTERVIEW":payload.status;
        const exact=!!actual&&actual.status===expectedStatus&&Object.entries(payload).every(([key,value])=>key==="interviewAt"?Date.parse(actual.interviewAt||"")===Date.parse(String(value)):(actual as unknown as Record<string,unknown>)[key]===value);
        if(response.ok&&body.application?.id===id&&exact){setApps(read.applications);setCounters(read.counters||{envoyees:0,vues:0,entretien:0});nativeLocked.current.delete(id);setNotice("Mise à jour confirmée par le serveur.");return;}
        setNotice("Résultat incertain. Actualisez le suivi avant une nouvelle action.");return;
      }
      await load(accessToken);
      if(sessionEpoch.current===epoch)setNotice("Mise à jour confirmée par le serveur.");
    } catch {
      if(sessionEpoch.current===epoch)setNotice(native?"Résultat incertain. Vérifiez le suivi avant une nouvelle action.":"Erreur réseau, réessaie.");
    } finally {
      patchBusy.current=false;
      if(sessionEpoch.current===epoch)setSavingId(null);
    }
  }

  function timelineSnapshot(app:Application){
    const clean=(v:string,max:number)=>v.replace(/[\u0000-\u001f\u007f-\u009f]/g," ").trim().slice(0,max);
    const date=(v:string|null|undefined)=>v&&Number.isFinite(Date.parse(v))?new Date(v).toISOString():null;
    return {id:app.id,title:clean(app.job?.title||"Offre",240)||"Offre",company:app.job?.companyName?clean(app.job.companyName,180):null,status:app.status,statusSource:app.statusSource==="CANDIDATE"||app.statusSource==="RECRUITER"?app.statusSource:null,createdAt:date(app.createdAt),submittedAt:date(app.submittedAt),viewedAt:date(app.viewedAt),interviewAt:date(app.interviewAt)};
  }
  async function openNativeCatalog(){
    const owner=ownerRef.current,route="/candidatures";
    const bridge=(window as unknown as {joblyNativeJobs?:{postMessage:(v:string)=>void;onmessage:((e:MessageEvent)=>void)|null}}).joblyNativeJobs;
    if(!alpha||!bridge||!owner||loading||error||!navigator.onLine||timelinePreview.current||location.pathname+location.search!==route)return;
    const epoch=sessionEpoch.current,attempt=++previewEpoch.current;
    const active=()=>sessionEpoch.current===epoch&&previewEpoch.current===attempt&&ownerRef.current===owner&&navigator.onLine&&location.pathname+location.search===route;
    const session=await getSupabaseClient().auth.getSession().catch(()=>null);
    if(!active()||session?.data.session?.user.id!==owner||timelinePreview.current)return;
    const rows=apps.filter(a=>/^[A-Za-z0-9_-]{1,160}$/.test(a.id)&&Object.prototype.hasOwnProperty.call(STATUS_STYLE,a.status)).slice(0,500).map(timelineSnapshot);
    const snapshot={kind:"catalog",rows,sent:counters.envoyees,seen:counters.vues,interviews:counters.entretien,truncated:rows.length!==apps.length||apps.length>=1000,notice:notice?.replace(/[\u0000-\u001f\u007f-\u009f]/g," ").slice(0,400)||null};
    const nonce=crypto.randomUUID();let connected=false;let timer:number|undefined;
    const close=()=>{window.clearTimeout(timer);try{bridge.postMessage(JSON.stringify({type:"close",owner,nonce}));}catch{}if(bridge.onmessage===receive)bridge.onmessage=null;if(timelinePreview.current===close)timelinePreview.current=null;};
    const receive=async(event:MessageEvent)=>{try{
      const msg=JSON.parse(String(event.data));if(timelinePreview.current!==close||!active()||msg.nonce!==nonce)return;
      if(msg.action==="ready"){connected=true;window.clearTimeout(timer);return;}
      if(msg.action==="web"||msg.action==="closed"){close();return;}
      if(!connected||typeof msg.value!=="string")return;
      const fresh=await getSupabaseClient().auth.getSession();if(timelinePreview.current!==close||!active()||fresh.data.session?.user.id!==owner)return;
      if(msg.action==="timelineSelect"&&rows.some(r=>r.id===msg.value)){const selected=apps.find(a=>a.id===msg.value);if(!selected)return;close();if(nativeLocked.current.has(selected.id)){setNotice("Vérification requise avant toute nouvelle opération.");setCatalogEpoch(v=>v+1);catalogOpened.current=false;return;}await openNativeTimeline(selected);return;}
      if(msg.value!==""||!["timelineRefresh","timelineJobs"].includes(msg.action))return;
      close();if(msg.action==="timelineJobs"){router.push("/jobs");return;}
      setLoading(true);await load(fresh.data.session.access_token);if(active()){catalogOpened.current=false;setCatalogEpoch(v=>v+1);}
    }catch{if(timelinePreview.current===close)close();}};
    timelinePreview.current=close;bridge.onmessage=receive;timer=window.setTimeout(close,3000);
    try{bridge.postMessage(JSON.stringify({type:"open",owner,nonce,lang,snapshot}));}catch{close();}
  }
  useEffect(()=>{
    if(!alpha||!ownerRef.current||loading||error)return;
    const tryOpen=()=>{if(catalogOpened.current||timelinePreview.current||document.documentElement.dataset.joblyNativeTabs!=="true"||!navigator.onLine)return;catalogOpened.current=true;void openNativeCatalog();};
    const observer=new MutationObserver(tryOpen);observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-jobly-native-tabs"]});
    const timer=window.setTimeout(tryOpen,150);
    const offline=()=>{previewEpoch.current++;timelinePreview.current?.();catalogOpened.current=false;};
    window.addEventListener("offline",offline);window.addEventListener("online",tryOpen);
    return()=>{observer.disconnect();window.clearTimeout(timer);window.removeEventListener("offline",offline);window.removeEventListener("online",tryOpen);};
  },[alpha,token,loading,error,apps,counters,notice,catalogEpoch,lang]);
  async function openNativeTimeline(app:Application){
    const owner=ownerRef.current;const route="/candidatures";
    const bridge=(window as unknown as {joblyNativeJobs?:{postMessage:(v:string)=>void;onmessage:((e:MessageEvent)=>void)|null}}).joblyNativeJobs;
    if(!alpha||!bridge||!owner||nativeLocked.current.has(app.id)||location.pathname+location.search!==route||!apps.some(a=>a.id===app.id)||!/^[A-Za-z0-9_-]{1,160}$/.test(app.id))return;
    const epoch=sessionEpoch.current;const attempt=++previewEpoch.current;
    const {data}=await getSupabaseClient().auth.getSession().catch(()=>({data:{session:null}}));
    if(sessionEpoch.current!==epoch||previewEpoch.current!==attempt||data.session?.user.id!==owner||ownerRef.current!==owner||location.pathname+location.search!==route)return;
    timelinePreview.current?.();
    const nonce=crypto.randomUUID();
    const clean=(v:string,max:number)=>v.replace(/[\u0000-\u001f\u007f-\u009f]/g," ").trim().slice(0,max);
    const date=(v:string|null|undefined)=>v&&Number.isFinite(Date.parse(v))?new Date(v).toISOString():null;
    const snapshot={id:app.id,title:clean(app.job?.title||"Offre",240),company:app.job?.companyName?clean(app.job.companyName,180):null,status:app.status,statusSource:app.statusSource==="CANDIDATE"||app.statusSource==="RECRUITER"?app.statusSource:null,createdAt:date(app.createdAt),submittedAt:date(app.submittedAt),viewedAt:date(app.viewedAt),interviewAt:date(app.interviewAt)};
    let timer:number|undefined;
    const close=()=>{window.clearTimeout(timer);try{bridge.postMessage(JSON.stringify({type:"close",owner,nonce}));}catch{}if(bridge.onmessage===receive)bridge.onmessage=null;timelinePreview.current=null;};
    let connected=false;
    const receive=async(event:MessageEvent)=>{try{
      const msg=JSON.parse(String(event.data));if(timelinePreview.current!==close||msg.nonce!==nonce||sessionEpoch.current!==epoch||previewEpoch.current!==attempt||location.pathname+location.search!==route)return;
      if(msg.action==="ready"){connected=true;window.clearTimeout(timer);return;}
      if(msg.action==="web"||msg.action==="closed"){close();catalogOpened.current=false;setCatalogEpoch(v=>v+1);return;}
      if(!connected||msg.id!==app.id||typeof msg.value!=="string")return;
      const review=msg.action==="timelineReview"&&msg.value===app.id&&["PREPARED","USER_REVIEW"].includes(app.status);
      let payload:Record<string,unknown>|null=null;
      if(app.statusSource==="CANDIDATE"){
        if(msg.action==="timelineProof"&&app.status==="DISCOVERED"&&msg.value.length<=2048){try{const u=new URL(msg.value);if(["https:","http:"].includes(u.protocol)&&!u.username&&!u.password)payload={proofUrl:u.toString()};}catch{}}
        if(msg.action==="timelineInterview"&&["SUBMITTED","ACKNOWLEDGED"].includes(app.status)&&Number.isFinite(Date.parse(msg.value))&&new Date(msg.value).toISOString()===msg.value)payload={interviewAt:msg.value};
        if(msg.action==="timelineDecision"&&["SUBMITTED","ACKNOWLEDGED","INTERVIEW"].includes(app.status)&&["OFFER","REJECTED"].includes(msg.value))payload={status:msg.value};
      }
      if(!review&&!payload)return;
      const fresh=await getSupabaseClient().auth.getSession();
      if(timelinePreview.current!==close||sessionEpoch.current!==epoch||previewEpoch.current!==attempt||fresh.data.session?.user.id!==owner||ownerRef.current!==owner||location.pathname+location.search!==route)return;
      close();if(review){router.push("/applications/review/"+encodeURIComponent(app.id));return;}
      if(payload)await patch(app.id,payload,true);
      if(sessionEpoch.current===epoch){catalogOpened.current=false;setCatalogEpoch(v=>v+1);}
    }catch{if(timelinePreview.current===close)close();}};
    timelinePreview.current=close;bridge.onmessage=receive;timer=window.setTimeout(close,3000);
    try{bridge.postMessage(JSON.stringify({type:"open",owner,nonce,lang,snapshot}));}catch{close();}
  }
  function safeProof(value:string|null){try{const u=new URL(value||"");return ["https:","http:"].includes(u.protocol)&&!u.username&&!u.password?u.toString():null;}catch{return null;}}
  const visibleApps=alpha?apps.filter(a=>stage==="all"||(stage==="progress"&&["DISCOVERED","PREPARED","USER_REVIEW","SUBMITTING","SUBMITTED","ACKNOWLEDGED"].includes(a.status))||(stage==="interview"&&a.status==="INTERVIEW")||(stage==="result"&&["OFFER","REJECTED"].includes(a.status))):apps;
  if (loading) {
    return <main className="talent-shell grid min-h-[100dvh] place-items-center bg-[#F7FAFF] font-bold text-navy">Chargement…</main>;
  }

  return (
    <main className="talent-shell relative min-h-[100dvh] overflow-hidden bg-[#F7FAFF] pb-28 text-navy">
      <TalentBackground />

      <div className="relative z-10">
        <PageHeader label={alpha?(en?"Applications":"Candidatures"):"Session active"} initial="J" theme="talent" contextActions={token?[{id:"refresh",label:"Actualiser mes candidatures",onSelect:()=>void load(token)}]:[]}/>

        <div className="mx-auto w-full max-w-3xl px-5 py-5 sm:px-6">
          <h1 className="font-heading text-[26px] font-extrabold leading-tight tracking-[-0.02em] text-navy sm:text-[32px]">Mes candidatures</h1>
          <p className="mt-1 text-sm text-jobly-gray">Suis l'avancement de tes candidatures envoyées sur JOBLY.</p>

          <section className="mt-5 grid grid-cols-3 gap-2.5">
            {[
              { icon: "📤", value: counters.envoyees, label: "Envoyées" },
              { icon: "👀", value: counters.vues, label: "Vues" },
              { icon: "🎤", value: counters.entretien, label: "Entretien" },
            ].map(({ icon, value, label }) => (
              <div key={label} className="flex flex-col items-center gap-1.5 talent-card rounded-2xl border border-slate-100 bg-white py-4 text-center shadow-[0_8px_20px_rgba(22,37,74,0.06)]">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-base" aria-hidden="true">{icon}</span>
                <strong className="font-heading text-lg font-extrabold text-navy">{value}</strong>
                <span className="text-[10px] font-semibold text-jobly-gray">{label}</span>
              </div>
            ))}
          </section>

          {error && (
            <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-semibold text-red-600">
              <span>{error}</span>
              <button type="button" onClick={() => token && load(token)} className="shrink-0 font-extrabold underline">
                Réessayer
              </button>
            </div>
          )}
          {notice && (
            <div className="mt-4 rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs font-semibold text-jobly-blue">{notice}</div>
          )}

          {!error && apps.length === 0 && (
            <div className="mt-6 flex flex-col items-center gap-3 talent-card rounded-[24px] border border-slate-100 bg-white px-4 py-10 text-center shadow-[0_16px_50px_rgba(22,37,74,0.10)]">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-jobly-blue text-xl text-white" aria-hidden="true">📭</span>
              <p className="font-heading text-base font-extrabold text-navy">Aucune candidature pour l'instant</p>
              <p className="max-w-xs text-sm text-jobly-gray">Parcours les offres et postule à celles qui te correspondent.</p>
              <button
                type="button"
                onClick={() => router.push("/jobs")}
                className="mt-1 rounded-2xl bg-jobly-blue px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_10px_22px_rgba(37,99,235,0.2)]"
              >
                Voir les offres →
              </button>
            </div>
          )}

          {alpha&&<div className="mt-5 space-y-3"><div aria-label={en?"Filter applications":"Filtrer les candidatures"} className="flex flex-wrap gap-2">{([["all",en?"All":"Toutes"],["progress",en?"In progress":"En cours"],["interview",en?"Interviews":"Entretiens"],["result",en?"Results":"Résultats"]] as const).map(([id,label])=><button type="button" key={id} data-jia-guide={id==="progress"?"applications-progress":undefined} aria-pressed={stage===id} onClick={()=>setStage(id)} className={"alpha-filter min-h-11 rounded-full border px-4 text-sm font-bold "+(stage===id?"alpha-selected":"")}>{label}</button>)}</div><Link data-jia-guide="applications-email" href="/candidatures/gmail" className="inline-flex min-h-11 items-center text-sm font-bold text-jobly-blue">{en?"Track email applications":"Suivi des candidatures par e-mail"} →</Link>{!error&&apps.length>0&&visibleApps.length===0&&<p role="status" className="text-sm text-muted">{en?"No applications in this stage.":"Aucune candidature à cette étape."}</p>}</div>}
          <div className="mt-4 space-y-2.5">
            {visibleApps.map((app) => {
              const isOpen = openId === app.id;
              const isSaving = savingId === app.id;
              const canDeclareFinal = ["SUBMITTED", "ACKNOWLEDGED", "INTERVIEW"].includes(app.status) && app.statusSource === "CANDIDATE";
              return (
                <div key={app.id} className="talent-card rounded-[20px] border border-slate-100 bg-white p-4 shadow-[0_8px_20px_rgba(22,37,74,0.06)]">
                  <button type="button" aria-expanded={isOpen} onClick={() => setOpenId(isOpen ? null : app.id)} className="flex w-full items-start gap-3.5 text-left">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-xl" aria-hidden="true">💼</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <span className="block truncate text-sm font-extrabold text-navy">{app.job?.title || "Offre"}</span>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black ${STATUS_STYLE[app.status]}`}>{app.statusLabel}</span>
                      </div>
                      {app.job?.companyName && <span className="block text-xs font-semibold text-jobly-gray">{app.job.companyName}</span>}
                      <span className="mt-1 block text-xs text-jobly-gray">
                        {[app.job?.contractType, app.job?.remoteMode === "YES" ? "Télétravail" : null, app.job?.location].filter(Boolean).join(" · ")}
                      </span>
                    </div>
                    <span aria-hidden="true" className="mt-1 text-jobly-gray">{isOpen ? "︿" : "﹀"}</span>
                  </button>

                  {isOpen && (
                    <div className="mt-3.5 space-y-3 border-t border-slate-100 pt-3.5">
                      <ApplicationTimeline app={app} en={en}/>
                      {alpha&&<button type="button" onClick={()=>void openNativeTimeline(app)} className="min-h-12 w-full rounded-xl border border-slate-200 px-3 text-sm font-bold">{en?"Native tracking preview":"Aperçu natif du suivi"}</button>}
                      {["PREPARED","USER_REVIEW"].includes(app.status)&&<Link href={"/applications/review/"+encodeURIComponent(app.id)} className="inline-flex min-h-12 items-center font-bold text-jobly-blue">{en?"Review application":"Relire la candidature"}</Link>}
                      {app.statusSource === "RECRUITER" && (
                        <p className="rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-jobly-gray">
                          Le statut de cette candidature a été fixé par le recruteur.
                        </p>
                      )}

                      {app.status === "DISCOVERED" && app.statusSource==="CANDIDATE" && (
                        <div>
                          <label className="mb-1 block text-xs font-bold text-navy">Lien vers ta preuve de candidature</label>
                          <div className="flex gap-2">
                            <input
                              value={proofDraft[app.id] ?? ""}
                              onChange={(e) => setProofDraft((prev) => ({ ...prev, [app.id]: e.target.value }))}
                              placeholder="https://…"
                              className="h-11 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm text-navy outline-none"
                            />
                            <button
                              type="button"
                              disabled={isSaving || !(proofDraft[app.id] || "").trim()}
                              onClick={() => patch(app.id, { proofUrl: proofDraft[app.id] })}
                              className="shrink-0 rounded-xl bg-jobly-blue px-4 text-xs font-extrabold text-white disabled:opacity-50"
                            >
                              Confirmer
                            </button>
                          </div>
                          <p className="mt-1 text-[11px] text-jobly-gray">Sans preuve, ta candidature reste en brouillon (non comptée).</p>
                        </div>
                      )}

                      {["SUBMITTED", "ACKNOWLEDGED"].includes(app.status) && app.statusSource==="CANDIDATE" && (
                        <div>
                          <label className="mb-1 block text-xs font-bold text-navy">Date d'entretien</label>
                          <div className="flex gap-2">
                            <input
                              type="date"
                              value={interviewDraft[app.id] ?? ""}
                              onChange={(e) => setInterviewDraft((prev) => ({ ...prev, [app.id]: e.target.value }))}
                              className="h-11 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm text-navy outline-none"
                            />
                            <button
                              type="button"
                              disabled={isSaving || !(interviewDraft[app.id] || "").trim()}
                              onClick={() => patch(app.id, { interviewAt: new Date(interviewDraft[app.id]).toISOString() })}
                              className="shrink-0 rounded-xl bg-jobly-blue px-4 text-xs font-extrabold text-white disabled:opacity-50"
                            >
                              Enregistrer
                            </button>
                          </div>
                        </div>
                      )}

                      {app.interviewAt && (
                        <p className="text-xs text-jobly-gray">
                          Entretien prévu le <strong className="text-navy">{new Date(app.interviewAt).toLocaleDateString("fr-FR")}</strong>
                        </p>
                      )}

                      {canDeclareFinal && (
                        <div>
                          <label className="mb-1 block text-xs font-bold text-navy">Résultat</label>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => patch(app.id, { status: "OFFER" })}
                              className="flex-1 rounded-xl bg-blue-50 py-2 text-xs font-extrabold text-jobly-blue disabled:opacity-50"
                            >
                              Acceptée
                            </button>
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => patch(app.id, { status: "REJECTED" })}
                              className="flex-1 rounded-xl bg-red-50 py-2 text-xs font-extrabold text-red-500 disabled:opacity-50"
                            >
                              Refusée
                            </button>
                          </div>
                        </div>
                      )}

                      {safeProof(app.proofUrl) && (
                        <a href={safeProof(app.proofUrl)!} target="_blank" rel="noopener noreferrer" className="block text-xs font-bold text-jobly-blue">
                          Voir la preuve jointe →
                        </a>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <BottomNav active="/candidatures" />
    </main>
  );
}
