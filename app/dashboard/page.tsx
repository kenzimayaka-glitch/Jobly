"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "../../lib/supabase";
import PageHeader from "../../components/PageHeader";
import BottomNav, { TALENT_NAV } from "../../components/BottomNav";
import ScoreRing from "../../components/ScoreRing";
import TalentHero from "../../components/TalentHero";
import CompanyLogo from "../../components/CompanyLogo";
import JoblyToast from "../../components/JoblyToast";
import AlphaCandidateOverview from "../../components/AlphaCandidateOverview";
import NativeTalentPreview from "../../components/NativeTalentPreview";
import {useAndroidAlphaNavigation} from "../../components/useAndroidAlphaNavigation";

type ProfileData = {
  user: { id?: string; displayName?: string; email?: string; phone?: string; profilePhotoUrl?: string | null; heroPhotoUrl?: string | null };
  profile: { headline?: string; summary?: string; location?: string; targetRoles?: string[]; preferredSectors?: string[] };
  experiences: unknown[];
  skills: { name?: string }[];
  education: unknown[];
};

type Job = {
  source: "discovery" | "recruiter";
  id: string;
  title: string;
  location: string | null;
  contractType: string | null;
  remoteMode: string | null;
  company: { name: string; logoUrl: string | null; domain?: string | null; website?: string | null } | null;
  matchPercent: number;
};

type JobsResponse = { totalAvailable: number; matchingCount: number; count: number; jobs: Job[] };
type ApplicationsResponse = { counters?: { envoyees: number; vues: number; entretien: number } };

const QUICK = [
  { href: "/talent/cvs", icon: "cv", title: "Mon CV", subtitle: "Optimisé par J’IA", tone: "violet" },
  { href: "/jobs", icon: "briefcase", title: "Offres", subtitle: "Les offres qui vous correspondent", tone: "blue" },
  { href: "/candidatures", icon: "target", title: "Mes candidatures", subtitle: "Suivez vos progrès", tone: "orange" },
  { href: "/career-os", icon: "sparkle", title: "Ma carrière", subtitle: "Pilotez votre parcours", tone: "green" },
];

function QuickIcon({ id }: { id: string }) {
  if (id === "briefcase") return <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.9"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/></svg>;
  if (id === "cv") return <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.9"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>;
  if (id === "target") return <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.9"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="m12 12 5-5"/></svg>;
  return <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M12 2l1.8 5.1L19 9l-5.2 1.9L12 16l-1.8-5.1L5 9l5.2-1.9L12 2Zm7 11 .8 2.2L22 16l-2.2.8L19 19l-.8-2.2L16 16l2.2-.8L19 13Z"/></svg>;
}

function contractLabel(value: string | null) {
  if (!value) return "Contrat non précisé";
  const v = value.toUpperCase();
  if (v === "CDI") return "CDI";
  if (v === "CDD") return "CDD";
  if (v === "STAGE") return "Stage";
  if (v === "ALTERNANCE") return "Alternance";
  return value;
}

function remoteLabel(value: string | null) {
  if (!value) return null;
  const v = value.toLowerCase();
  if (v === "yes" || v === "remote") return "Télétravail";
  if (v === "partial" || v === "hybrid") return "Hybride";
  if (v === "no" || v === "onsite") return "Présentiel";
  return value;
}

export default function DashboardPage() {
  const router = useRouter();
  const alpha=useAndroidAlphaNavigation();
  const [loading, setLoading] = useState(true);
  const [loadedOwner,setLoadedOwner]=useState<string|null>(null);
  const [data, setData] = useState<ProfileData | null>(null);
  const [jobs, setJobs] = useState<JobsResponse | null>(null);
  const [applications, setApplications] = useState<ApplicationsResponse | null>(null);
  const [welcomeBonus, setWelcomeBonus] = useState<{remaining:number; firstDashboardVisit:boolean; message:string|null} | null>(null);

  useEffect(() => {
    let cancelled = false;
    let ownerAuthId:string|null=null;
    const client=getSupabaseClient();
    const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{
      if(event==="SIGNED_OUT"||(ownerAuthId!==null&&session?.user.id!==ownerAuthId)){
        cancelled=true;
        setData(null);setJobs(null);setApplications(null);setWelcomeBonus(null);setLoadedOwner(null);
        router.replace("/");
      }
    });
    (async () => {
      const session = await client.auth.getSession();
      if(cancelled)return;
      if (!session.data.session) { router.replace("/"); return; }
      ownerAuthId=session.data.session.user.id;
      const token = session.data.session.access_token;
      try {
        // Each authorized read fails independently; unavailable is not zero.
        const readDashboard = async <T,>(path: string): Promise<T | null> => {
          try {
            const response = await fetch(path, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
            return response.ok ? await response.json() as T : null;
          } catch { return null; }
        };
        const [profileBody, jobsBody, applicationsBody, welcomeBody] = await Promise.all([
          readDashboard<ProfileData>("/api/profile"),
          readDashboard<JobsResponse>("/api/jobs"),
          readDashboard<ApplicationsResponse>("/api/applications"),
          readDashboard<{remaining:number; firstDashboardVisit:boolean; message:string|null}>("/api/talent/ai-bonus"),
        ]);
        if (!cancelled) {
          if (profileBody) {setData(profileBody);setLoadedOwner(ownerAuthId);}
          if (jobsBody) setJobs(jobsBody);
          if (applicationsBody) setApplications(applicationsBody);
          if (welcomeBody) {
            setWelcomeBonus(welcomeBody);
            if (welcomeBody.firstDashboardVisit) void fetch("/api/talent/ai-bonus", { method: "POST", headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
          }
        }
      } catch {
        // The dashboard remains navigable even if one backend request is temporarily unavailable.
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; subscription.unsubscribe(); };
  }, [router]);

  const profileCompletion = useMemo(() => {
    if (!data) return 0;
    const { user, profile, experiences, skills, education } = data;
    const checks = [
      Boolean(user.displayName), Boolean(profile.headline), Boolean(profile.summary), Boolean(profile.location),
      Boolean(profile.targetRoles?.length), Boolean(profile.preferredSectors?.length), Boolean(skills.some((s) => s.name?.trim())),
      experiences.length > 0, education.length > 0,
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [data]);

  const firstName = data?.user.displayName?.split(" ")[0] || "";
  const topJobs = jobs?.jobs?.filter((job) => job.matchPercent >= 50).slice(0, 3) ?? [];
  const applicationsCount = applications?.counters?.envoyees ?? null;
  const visibleJobCount = jobs?.totalAvailable ?? null;
  const availableOffersLabel = visibleJobCount === null ? "Nombre d’offres indisponible" : `${visibleJobCount} offre${visibleJobCount > 1 ? "s" : ""} disponible${visibleJobCount > 1 ? "s" : ""} aujourd’hui`;
  const carouselRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = carouselRef.current;
    if (alpha || !el || topJobs.length < 2) return;
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    let interacted=false;
    const pause=()=>{interacted=true;};
    const events=["focusin","pointerdown","wheel","touchstart"];
    events.forEach(event=>el.addEventListener(event,pause,{passive:true}));
    const interval=window.setInterval(()=>{
      if (interacted || document.hidden || motion.matches || el.matches(":hover") || el.scrollWidth<=el.clientWidth) return;
      const first=el.querySelector("button");
      const next=first?.nextElementSibling;
      if (!first || !next) return;
      const distance=next.getBoundingClientRect().left-first.getBoundingClientRect().left;
      const end=Math.abs(el.scrollLeft)+el.clientWidth>=el.scrollWidth-2;
      el.scrollTo({left:end?0:el.scrollLeft+distance,behavior:"smooth"});
    },6000);
    return ()=>{window.clearInterval(interval);events.forEach(event=>el.removeEventListener(event,pause));};
  }, [topJobs.length,alpha]);



  if (loading) return <main className="min-h-[100dvh] grid place-items-center bg-white font-bold text-navy">Chargement…</main>;

  return (
    <main className="talent-shell min-h-[100dvh] w-full overflow-x-hidden bg-[#F5F7FB] pb-28 text-[#17212B]">
      {welcomeBonus?.firstDashboardVisit && welcomeBonus.remaining > 0 && welcomeBonus.message && <JoblyToast title="Bonus J’IA de bienvenue" message={`${welcomeBonus.message} Crédit restant : ${welcomeBonus.remaining}.`} actionLabel="Voir mes crédits" onAction={() => router.push("/talent/settings")} onClose={() => setWelcomeBonus(v => v ? {...v, firstDashboardVisit:false} : v)} />}
      <PageHeader
        label=""
        initial={(firstName || "J").charAt(0).toUpperCase()}
        portraitHome
        theme="talent"
        transparent
      />

      {alpha&&<NativeTalentPreview owner={loadedOwner} snapshot={{firstName,offers:visibleJobCount,applications:applicationsCount,completion:data?profileCompletion:null,recommendations:jobs?topJobs:null,welcomeBonus:welcomeBonus?.firstDashboardVisit&&welcomeBonus.remaining>0&&welcomeBonus.message?`${welcomeBonus.message} Crédit restant : ${welcomeBonus.remaining}.`:null}} onDismissBonus={()=>setWelcomeBonus(v=>v?{...v,firstDashboardVisit:false}:v)}/>}
      {alpha?<AlphaCandidateOverview photoUrl={data?.user.profilePhotoUrl} heroPhotoUrl={data?.user.heroPhotoUrl} ownerKey={data?.user.id} name={firstName} offers={jobs?.totalAvailable??null} applications={applications?.counters?.envoyees??null} completion={data?profileCompletion:null} jobs={topJobs}/>:<div className="w-full">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <TalentHero ownerKey={data?.user.id} photoUrl={data?.user.profilePhotoUrl} heroPhotoUrl={data?.user.heroPhotoUrl} firstName={firstName} />
        </div>
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <section className="jobly-quick mt-5 grid grid-cols-4 gap-2 sm:gap-3">
            {QUICK.map((item) => {
              const tone = item.tone === "violet"
                ? "bg-[#EEF2FF] text-[#22448B]"
                : item.tone === "orange"
                  ? "bg-[#FFF4E8] text-[#C45A00]"
                  : item.tone === "green"
                    ? "bg-[#EAF8F3] text-[#0B8F6A]"
                    : "bg-[#EAF2FF] text-[#22448B]";
              return (
                <button key={item.href} type="button" onClick={() => router.push(item.href)} className="group min-w-0 rounded-[18px] border border-[#DCE5F1] bg-white p-2.5 text-left shadow-[0_8px_22px_rgba(7,27,69,.055)] transition-all hover:-translate-y-0.5 hover:border-[#FFE135] active:scale-[.98] sm:rounded-[22px] sm:p-4">
                  <span className={`grid h-10 w-10 place-items-center rounded-2xl ${tone} sm:h-12 sm:w-12`}><QuickIcon id={item.icon}/></span>
                  <strong className="mt-2 block truncate text-[11px] font-black sm:mt-3 sm:text-sm">{item.title}</strong>
                  <span className="mt-1 hidden min-h-8 text-[10px] leading-4 text-[#5D6C83] sm:block">{item.title === "Offres" ? availableOffersLabel : item.title === "Mes candidatures" ? (applicationsCount === null ? "Nombre indisponible" : applicationsCount + " candidatures") : item.title === "Mon CV" ? "Votre CV Jobly" : "Votre parcours professionnel"}</span>

                </button>
              );
            })}
          </section>

          <button type="button" onClick={() => router.push("/jobs?focus=match")} className="jobly-fit mt-5 w-full rounded-[26px] border border-[#DCE8F4] bg-gradient-to-r from-[#EFFCF7] via-white to-[#FFFBE4] p-5 text-left shadow-[0_12px_32px_rgba(7,27,69,.07)] transition-all hover:-translate-y-0.5 hover:border-[#FFE135] sm:p-6">
            <div className="flex items-center gap-4 sm:gap-6">
              {jobs?.jobs?.length ? <ScoreRing value={Math.round(jobs.jobs.reduce((sum, job) => sum + job.matchPercent, 0) / jobs.jobs.length)} size={112} label="Compatibilité" /> : <div className="grid h-28 w-28 shrink-0 place-content-center rounded-full border-2 border-[#DCE5F1] bg-white text-center text-xs font-semibold" aria-label="Compatibilité indisponible"><span className="text-2xl">—</span><span>Indisponible</span></div>}
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-[17px] font-black sm:text-xl">Compatibilité avec les offres</h2>
                    <p className="mt-1 text-xs leading-5 text-[#5D6C83] sm:text-sm">Comparez les compétences recherchées avec celles de votre profil.</p>
                  </div>

                </div>
                <span className="mt-3 inline-flex rounded-full bg-[#22448B] px-5 py-2.5 text-xs font-black text-white shadow-[0_8px_20px_rgba(0,87,184,.22)]">Voir les offres compatibles</span>
              </div>
            </div>
          </button>

          <section className="mt-6">
            <div className="flex items-end justify-between gap-3"><div><h2 className="font-heading text-xl font-black">Les offres qui vous correspondent</h2><p className="mt-1 text-xs text-[#64748B]">{visibleJobCount === null ? availableOffersLabel : visibleJobCount > 0 ? availableOffersLabel + "." : "Aucune offre disponible pour le moment."}</p></div><button type="button" onClick={() => router.push("/jobs")} className="shrink-0 text-xs font-black text-[#0057B8]">Voir tout →</button></div>
            {topJobs.length > 0 ? (
              <div ref={carouselRef} aria-label="Offres recommandées" className="jobly-offer-tray mt-3 -mx-1 overflow-x-auto overflow-y-hidden pb-2 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <div className="flex w-max gap-3 pr-4">
                  {topJobs.map((job, index) => {
                    const remote = remoteLabel(job.remoteMode);
                    const destination = `/jobs/${encodeURIComponent(job.id)}?source=${job.source}`;
                    return (
                      <button key={`${job.source}:${job.id}:${index}`} type="button" onClick={() => router.push(destination)} className="h-[180px] w-[280px] shrink-0 snap-start rounded-[20px] border border-[#E4EAF2] bg-white p-4 text-left shadow-[0_8px_24px_rgba(7,27,69,.07)] transition-all hover:-translate-y-0.5 hover:border-[#22448B]">
                        <div className="flex items-center gap-2">
                          <CompanyLogo companyName={job.company?.name} logoUrl={job.company?.logoUrl} domain={job.company?.domain} website={job.company?.website} size={50} />                          <span className="min-w-0 truncate text-[11px] font-bold text-[#667085]">{job.company?.name || "Employeur non précisé"}</span>
                        </div>
                        <strong className="mt-3 block line-clamp-2 text-sm font-black leading-5 text-[#1A2B4C]">{job.title}</strong>
                        <div className="mt-2 flex items-center gap-1 truncate text-[10px] text-[#5D6C83]"><span aria-hidden>⌖</span><span>{job.location || "Lieu non précisé"}</span></div>
                        <div className="mt-1 flex items-center gap-1 truncate text-[10px] text-[#5D6C83]"><span aria-hidden>💼</span><span>{contractLabel(job.contractType)}{remote ? ` · ${remote}` : " · Modalité non précisée"}</span></div>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#DDF8EA] px-2.5 py-1 text-[10px] font-black text-[#08733E]"><span aria-hidden>✓</span>{job.matchPercent}% match</span>
                          <span className="grid h-7 w-7 place-items-center rounded-full border border-[#D9E2F0] text-sm font-black text-[#0057B8]" aria-hidden>↻</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="mt-3 rounded-[22px] border-2 border-dashed border-[#BFD0E8] bg-[#F7FAFF] p-6 text-center"><p className="text-sm font-bold">{jobs === null ? "Les recommandations sont momentanément indisponibles." : "Aucune recommandation disponible pour le moment."}</p><button type="button" onClick={() => router.push("/jobs")} className="mt-3 rounded-full bg-[#0057B8] px-5 py-2.5 text-xs font-black text-white">Explorer les offres →</button></div>
            )}
          </section>

          <section className="mt-5 flex items-center gap-4 rounded-[22px] border-2 border-[#D6E3F5] bg-[#EEF2FF] p-4"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#0057B8] text-2xl">🎓</span><div className="min-w-0 flex-1"><h2 className="text-sm font-black text-[#17346E]">Boostez vos compétences</h2><p className="mt-1 text-[11px] leading-4 text-[#52627A]">Transformez vos gaps en objectifs de carrière avec les formations disponibles.</p></div><button type="button" onClick={() => router.push("/ai/learning")} className="rounded-full border-2 border-[#0057B8] bg-white px-4 py-2 text-[10px] font-black text-[#0057B8]">Voir →</button></section>

          <section className="mt-5 mb-4 rounded-[26px] border border-[#DCE5F1] bg-white p-5 shadow-[0_12px_32px_rgba(7,27,69,.07)] sm:p-6">
            <div className="flex items-center justify-between gap-3"><div><h2 className="font-heading text-lg font-black">Career Intelligence</h2><p className="mt-1 text-xs text-[#5D6C83]">Accédez à toutes les briques Career depuis un seul endroit.</p></div><button type="button" onClick={() => router.push("/career-os")} className="rounded-full bg-[#0057B8] px-4 py-2.5 text-[10px] font-black text-white">Ouvrir →</button></div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[["GPS","/career-gps"],["Gap","/career-gap"],["Radar","/opportunity-radar"],["ID / QR","/jobly-id"]].map(([label,href]) => <button key={href} type="button" onClick={() => router.push(href)} className="rounded-2xl border border-[#DCE5F1] bg-[#F7FAFF] p-3 text-left hover:border-[#22448B]"><span className="block text-xs font-black text-[#0057B8]">{label}</span><span className="mt-1 block text-[10px] font-semibold text-[#64748B]">Accéder →</span></button>)}
            </div>
          </section>

          <section className="mt-5 mb-4 rounded-[26px] border-2 border-[#E0E7F2] bg-white p-5 shadow-[0_12px_32px_rgba(7,27,69,.07)] sm:p-6">
            <div><h2 className="font-heading text-lg font-black">Explorer</h2><p className="mt-1 text-xs text-[#5D6C83]">D’autres espaces Jobly à découvrir.</p></div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[["Market Intelligence","/market-intelligence"],["Communities","/communities"],["Campus","/campus"],["Events","/events"]].map(([label,href]) => <button key={href} type="button" onClick={() => router.push(href)} className="rounded-2xl border-2 border-[#E0E7F2] bg-[#F7FAFF] p-3 text-left hover:border-[#0057B8]"><span className="block text-xs font-black text-[#0057B8]">{label}</span><span className="mt-1 block text-[10px] font-semibold text-[#64748B]">Accéder →</span></button>)}
            </div>
          </section>
        </div>
      </div>}
      <BottomNav active="/dashboard" items={TALENT_NAV} />
    </main>
  );
}
