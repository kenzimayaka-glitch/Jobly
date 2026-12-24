"use client";

// Créée le 13/09/2026 (audit 360°) : l'onglet "Offres" du Bottom Nav Recruiter
// pointait vers cette route qui n'existait pas (404 systématique). Cette page
// reprend la même logique de chargement que le Dashboard Recruiter (/recruiter)
// pour afficher la liste complète des offres, avec accès direct à la création
// et à l'édition d'une offre.

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import PageHeader from "../../../components/PageHeader";
import BottomNav, { RECRUITER_NAV } from "../../../components/BottomNav";
import DecorativeBackground from "../../../components/DecorativeBackground";
import {useAndroidAlphaNavigation} from "@/components/useAndroidAlphaNavigation";

type RecruiterJob = {
  id: string;
  title: string;
  companyName: string;
  location: string | null;
  mode: string;
  contract: string;
  status: "draft" | "published" | "closed";
  createdAt: string;
};

type ReceivedApplication = {
  id: string;
  recruiterJobId: string | null;
  status: string;
  viewedAt: string | null;
};

const STATUS_LABEL: Record<RecruiterJob["status"], { label: string; className: string }> = {
  draft: { label: "Brouillon", className: "bg-slate-100 text-jobly-gray" },
  published: { label: "Publiée", className: "bg-emerald-50 text-jobly-green-dark" },
  closed: { label: "Clôturée", className: "bg-red-50 text-red-500" },
};

const FILTERS = ["all", "published", "draft", "closed"] as const;
const FILTER_LABEL: Record<(typeof FILTERS)[number], string> = {
  all: "Toutes",
  published: "Publiées",
  draft: "Brouillons",
  closed: "Clôturées",
};

export default function RecruiterJobsListPage() {
  const router = useRouter();
  const alpha=useAndroidAlphaNavigation();const [query,setQuery]=useState("");
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [jobs, setJobs] = useState<RecruiterJob[]>([]);
  const [applications, setApplications] = useState<ReceivedApplication[]>([]);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");

  const load = useCallback(async () => {
    try {
      const session = await getSupabaseClient().auth.getSession();
      if (session.error) throw session.error;
      if (!session.data.session) { setAuthRequired(true); return; }
      setAuthRequired(false);
    const token = session.data.session.access_token;
      const [jobsRes, applicationsRes] = await Promise.all([
        fetch("/api/recruiter/jobs", { headers: { Authorization: `Bearer ${token}` } }),
        fetch("/api/recruiter/applications?markViewed=0", { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      const jobsBody = await jobsRes.json();
      if (!jobsRes.ok) throw new Error(jobsBody.message || "Offres indisponibles.");
      setJobs(jobsBody.jobs || []);
      if (applicationsRes.ok) {
        const applicationsBody = await applicationsRes.json();
        setApplications(applicationsBody.applications || []);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de chargement.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Android-only channel. Do not forward sessions or applicant data to the renderer.
  useEffect(()=>{
    if(!alpha || loading || authRequired || error || process.env.NEXT_PUBLIC_JOBLY_ANDROID_OFFER_QA!=="enabled")return;
    const bridge=(window as unknown as {joblyNativeJobs?:{postMessage:(s:string)=>void;onmessage:((e:MessageEvent)=>void)|null}}).joblyNativeJobs;
    if(!bridge)return;
    let active=true,owner="",busy=false,offered=false;
    const nonce=crypto.randomUUID();
    const exact=()=>active && location.pathname==="/recruiter/jobs" && !location.search && !location.hash;
    const cancel=new AbortController();
    const send=(type:string,offers?:unknown)=>bridge.postMessage(JSON.stringify({type,owner,nonce,offers}));
    const ids=new Set<string>();
    const receive=async(event:MessageEvent)=>{
      if(!exact()||busy)return;
      const result=JSON.parse(String(event.data));
      if(result.nonce!==nonce||typeof result.action!=="string")return;
      const action=result.action;
      if(action==="closed"){active=false;return;}
      busy=true;
      const session=await getSupabaseClient().auth.getSession();
      if(!exact()||session.data.session?.user.id!==owner)return;
      if(action==="refresh"){setLoading(true);setError(null);void load();}
      else if(action==="home")router.push("/recruiter");
      else if(action==="new")router.push("/recruiter/jobs/new");
      else if(action==="listings")router.push("/recruiter/listings");
      else if(action.startsWith("edit/")&&ids.has(action.slice(5)))router.push("/recruiter/jobs/"+action.slice(5));
    };
    const start=async()=>{
      const session=(await getSupabaseClient().auth.getSession()).data.session;
      if(!session || !exact())return;
      owner=session.user.id;
      const options={headers:{Authorization:"Bearer "+session.access_token,"x-jobly-android-metrics":"1"},signal:cancel.signal,cache:"no-store" as const};
      const [jobsResponse,appsResponse]=await Promise.all([fetch("/api/recruiter/jobs",options),fetch("/api/recruiter/applications?markViewed=0",options)]);
      if(!jobsResponse.ok)return;
      const rows:(RecruiterJob & {views?:number})[]=(await jobsResponse.json()).jobs;
      const apps:ReceivedApplication[]|null=appsResponse.ok?(await appsResponse.json()).applications:null;
      const counts=new Map<string,number>();
      for(const app of apps??[])if(app.recruiterJobId)counts.set(app.recruiterJobId,(counts.get(app.recruiterJobId)??0)+1);
      const offers=rows.map(row=>{
        ids.add(row.id);
        return {id:row.id,title:row.title,company:row.companyName??"",location:row.location??"",status:row.status,
          views:row.views??null,applications:apps?(counts.get(row.id)??0):null};
      });
      if((await getSupabaseClient().auth.getSession()).data.session?.user.id!==owner||!exact())return;
      bridge.onmessage=receive;
      offered=true;
      send("open",offers);
    };
    void start().catch(()=>{});
    return ()=>{active=false;cancel.abort();if(bridge.onmessage===receive)bridge.onmessage=null;if(offered)send("close");};
  },[alpha,loading,authRequired,error,load,router]);

  const filteredJobs = jobs.filter(j=>(filter==="all"||j.status===filter)&&(!alpha||!query.trim()||[j.title,j.companyName,j.location].filter(Boolean).join(" ").toLowerCase().includes(query.trim().toLowerCase())));

  if (authRequired) return <main className="grid min-h-[100dvh] place-items-center p-6"><section data-testid="b2-session-required" role="status"><h1>Connexion requise — Offres recruteur</h1><a href="/">Se connecter à Jobly</a></section></main>;
  if (loading) {
    return <main className="grid min-h-[100dvh] place-items-center bg-[#F7FAFF] font-bold text-navy">Chargement…</main>;
  }

  return (
    <main className="relative min-h-[100dvh] overflow-hidden bg-[#F7FAFF] pb-28 text-navy">
      <DecorativeBackground />
      <div className="relative z-10">
        <PageHeader role="recruiter" label="Vos offres" eyebrow="RECRUTEUR" initial="R" onBack={() => router.push("/recruiter")} contextActions={alpha?[{label:"Actualiser",onSelect:()=>void load()},{label:"Créer une offre",href:"/recruiter/jobs/new"}]:[]}/>

        <div className="mx-auto w-full max-w-3xl px-5 py-5 sm:px-6">
          <div className="flex items-baseline justify-between gap-2">
            <h1 className="font-heading text-[26px] font-extrabold leading-tight tracking-[-0.02em] text-navy sm:text-[32px]">Offres</h1>
            <span className="text-xs font-semibold text-jobly-gray">{jobs.length} offre{jobs.length > 1 ? "s" : ""}</span>
          </div>

          {alpha&&<label className="mt-4 block text-sm font-bold">Rechercher mes offres<input type="search" value={query} onChange={e=>setQuery(e.target.value)} className="alpha-filter mt-2 min-h-12 w-full rounded-2xl border px-4" placeholder="Poste, entreprise, ville…"/></label>}
          {error && (
            <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-semibold text-red-600">
              <span>{error}</span>
              <button type="button" onClick={() => load()} className="shrink-0 font-extrabold underline">
                Réessayer
              </button>
            </div>
          )}

          <button
            type="button"
            data-jia-guide="recruiter-new-job"
            onClick={() => router.push("/recruiter/jobs/new")}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-jobly-blue py-3.5 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(37,99,235,0.3)] transition-transform active:scale-[0.98]"
          >
            <span aria-hidden="true">+</span> Publier une nouvelle offre
          </button>

          <button
            type="button"
            data-jia-guide="recruiter-listings"
            onClick={() => router.push("/recruiter/listings")}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border border-jobly-blue bg-white py-3.5 text-sm font-extrabold text-jobly-blue transition-transform active:scale-[0.98]"
          >
            Générer un listing officiel
          </button>

          <div className="mt-4 flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-bold shadow-sm transition-colors ${
                  filter === f ? "border-jobly-blue bg-jobly-blue text-white" : "border-slate-200 bg-white text-navy"
                }`}
              >
                {FILTER_LABEL[f]}
              </button>
            ))}
          </div>

          {filteredJobs.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-slate-100 bg-white p-6 text-center shadow-[0_8px_20px_rgba(22,37,74,0.06)]">
              <p className="text-sm font-semibold text-navy">
                {jobs.length === 0 ? "Aucune offre pour l'instant." : "Aucune offre dans ce filtre."}
              </p>
              <p className="mt-1 text-xs text-jobly-gray">
                {jobs.length === 0
                  ? "Publiez votre première offre pour commencer à recevoir des candidatures."
                  : "Essayez un autre filtre."}
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {filteredJobs.map((job) => {
                const status = STATUS_LABEL[job.status];
                const jobApplications = applications.filter((a) => a.recruiterJobId === job.id);
                const newCount = jobApplications.filter((a) => !a.viewedAt).length;
                return (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => router.push(`/recruiter/jobs/${job.id}`)}
                    className="flex w-full items-center gap-3.5 rounded-[20px] border border-slate-100 bg-white p-4 text-left shadow-[0_8px_20px_rgba(22,37,74,0.06)] transition-transform active:scale-[0.98]"
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-xl" aria-hidden="true">💼</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-extrabold text-navy">{job.title}</span>
                      <span className="block text-xs text-jobly-gray">{[job.contract, job.mode, job.location].filter(Boolean).join(" · ")}</span>
                      {jobApplications.length > 0 && (
                        <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-jobly-blue">
                          {jobApplications.length} candidature{jobApplications.length > 1 ? "s" : ""}
                          {newCount > 0 && <span className="rounded-full bg-jobly-blue px-1.5 py-0.5 text-[9px] font-black text-white">{newCount} nouvelle{newCount > 1 ? "s" : ""}</span>}
                        </span>
                      )}
                    </span>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black ${status.className}`}>{status.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <BottomNav active="/recruiter/jobs" items={RECRUITER_NAV} />
    </main>
  );
}
