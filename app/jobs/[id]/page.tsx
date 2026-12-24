"use client";

import { Suspense, useEffect, useState, useRef, type ReactNode } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  ExternalLink,
  Globe2,
  Heart,
  MapPin,
  Share2,
  Sparkles,
  X,
} from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase";
import { jobPublicUrl } from "@/lib/site";
import PageHeader from "@/components/PageHeader";
import BottomNav from "@/components/BottomNav";
import {useAndroidAlphaNavigation} from "@/components/useAndroidAlphaNavigation";
import {useAlphaFavorites} from "@/components/useAlphaFavorites";
import {detailPercent,readDetailMatch,clearDetailMatches,consumeNativeDetail,type DetailMatch} from "@/lib/job-detail-match-handoff";
import TalentBackground from "@/components/TalentBackground";
import CompanyLogo from "@/components/CompanyLogo";
import JoblyOfferWatermark from "@/components/JoblyOfferWatermark";
import { parseJobDetailSections, type JobDetailSections } from "@/lib/jobContent";
import { normalizeJobIdentity } from "@/lib/jobNormalizer";
import { extractApplicationEmail, extractApplicationSubject } from "@/lib/applicationSubject";
import { announceExternalApplicationToJia } from "@/lib/jia/external-application";
import { openExternalApplicationInAndroid } from "@/lib/jia/android-bridge";

type MatchItem = {
  id: string;
  label: string;
  score: number | null;
  weight: number;
  required: boolean;
  status: "MATCH" | "PARTIAL" | "MISMATCH" | "UNKNOWN";
  candidateValue?: string | null;
  expectedValue?: string | null;
};

type OfferPresentationSection = { key: string; label?: string; kind?: "paragraph" | "bullets" | "steps" };
type NormalizedContent = {
  version?: string; title?: string | null; company?: string | null; location?: string[] | string | null;
  contractType?: string | null; remoteMode?: string | null;
  salary?: { min?: number | null; max?: number | null; currency?: string | null };
  deadline?: string | null; summary?: string | null; description?: string[];
  missions?: string[]; profile?: string[]; education?: string[]; experience?: string[];
  skills?: string[]; qualities?: string[]; benefits?: string[]; application?: string[];
  sections?: Record<string, string[]>;
  presentation?: { layout?: string; sourceKey?: string; sourceLabel?: string; sourceDisplayModel?: string; sections?: OfferPresentationSection[] };
  source?: { name?: string; url?: string };
};
type Job = Record<string, any> & {
  normalizedContent?: NormalizedContent | null;
  matchPercent?: number; matchConfidence?: number; matchBreakdown?: MatchItem[];
};

function GmailIcon({ size = 18 }: { size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="18" height="18" rx="5" fill="white"/><path d="M5 7.2 12 12.5l7-5.3V18a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7.2Z" fill="#EA4335"/><path d="M5 7.2 12 12.5l7-5.3" stroke="#4285F4" strokeWidth="1.7"/><path d="M5 7.2V18c0 .55.45 1 1 1h2V9.5L5 7.2Z" fill="#34A853"/><path d="M19 7.2V18c0 .55-.45 1-1 1h-2V9.5l3-2.3Z" fill="#FBBC04"/></svg>;
}

function WhatsAppIcon({ size = 18 }: { size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9.5" fill="#25D366"/><path d="M8.7 7.8c.3-.3.7-.3 1 0l1.15 1.35c.25.28.25.68.02.98l-.55.7c.52 1.02 1.34 1.84 2.36 2.36l.7-.55c.3-.23.7-.23.98.02l1.35 1.15c.3.25.3.7 0 1-.66.76-1.57 1.12-2.55.98-1.52-.22-3.15-1.18-4.5-2.53s-2.31-2.98-2.53-4.5c-.14-.98.22-1.89.98-2.55Z" fill="white"/></svg>;
}

function safeExternalUrl(value: unknown): string | null {
  try {
    const parsed = new URL(String(value ?? "").trim());
    if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || parsed.username || parsed.password) return null;
    return parsed.toString();
  } catch { return null; }
}

function cleanLine(value: string) {
  return value.normalize("NFC")
    .replace(/^[|>»›•▪◦*✓✔☑🟡\-–—]+\s*/, "")
    .replace(/^\d+[.)]\s*/, "")
    .replace(/\s*\|\s*$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function formatContract(value: unknown) {
  const key = String(value || "").trim().toUpperCase().replace(/[\s-]+/g, "_");
  const labels: Record<string, string> = {
    FULL_TIME: "Temps plein",
    FULLTIME: "Temps plein",
    PART_TIME: "Temps partiel",
    PARTTIME: "Temps partiel",
    INTERNSHIP: "Stage",
    INTERNSHIP_CONTRACT: "Stage",
    FREELANCE: "Freelance",
    TEMPORARY: "Temporaire",
    FIXED_TERM: "CDD",
    PERMANENT: "CDI",
    CDD: "CDD",
    CDI: "CDI",
  };
  return labels[key] || String(value || "");
}

function formatSalary(value: unknown) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const numeric = Number(raw.replace(/[^0-9.,-]/g, "").replace(/\.(?=\d{3}(?:\D|$))/g, "").replace(",", "."));
  return Number.isFinite(numeric) ? new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(numeric) : raw;
}

function DetailSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-[22px] border border-slate-100 bg-white px-5 py-5 shadow-[0_6px_24px_rgba(23,33,43,0.035)] sm:px-6">
      <h2 className="text-[19px] font-black tracking-[-0.015em] text-[#17212B]">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function MatchModal({ match, onClose }: { match: DetailMatch|null; onClose: () => void }) {
  const score = match?.score ?? null;
  const items = match?.criteria ?? [];

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-[#0D1726]/55 p-0 backdrop-blur-[3px] sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-label="Détail de la correspondance">
      <div className="max-h-[88dvh] w-full overflow-hidden rounded-t-[28px] bg-white shadow-2xl sm:max-w-xl sm:rounded-[28px]">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div><p className="text-[10px] font-black uppercase tracking-[1.5px] text-[#9B8500]">Votre correspondance</p><h2 className="mt-1 text-xl font-black text-[#17212B]">Pourquoi ce score ?</h2></div>
          <button onClick={onClose} aria-label="Fermer" className="grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-slate-600"><X size={18}/></button>
        </div>
        <div className="max-h-[calc(88dvh-86px)] overflow-y-auto p-6">
          <div className="flex items-center gap-5 rounded-2xl bg-[#F7FAFF] p-5">
            <div className="grid h-20 w-20 shrink-0 place-items-center rounded-full border-[7px] border-[#FFD60A] bg-white text-xl font-black text-[#17212B]">{score===null?"—":score+"%"}</div>
            <div><p className="font-black text-[#17212B]">{score===null?"Correspondance indisponible":score >= 80 ? "Très bonne correspondance" : score >= 60 ? "Bonne correspondance" : "Correspondance à examiner"}</p><p className="mt-1 text-sm leading-6 text-slate-500">Le score, lorsqu’il est disponible, synthétise les critères évalués dans le catalogue authentifié. {match?.confidence!=null&&`Confiance : ${match.confidence} %.`}</p></div>
          </div>
          {items.length > 0 ? (
            <div className="mt-6 space-y-2">
              {items.map((item) => {
                const status = item.status === "MATCH" ? "Correspond" : item.status === "PARTIAL" ? "Partiel" : item.status === "MISMATCH" ? "À renforcer" : "Non renseigné";
                const tone = item.status === "MATCH" ? "text-emerald-700 bg-emerald-50" : item.status === "MISMATCH" ? "text-amber-800 bg-amber-50" : "text-slate-600 bg-slate-100";
                return <div key={item.id} className="rounded-2xl border border-slate-100 p-4"><div className="flex items-start justify-between gap-4"><div><p className="text-sm font-extrabold text-[#17212B]">{item.label}</p>{item.expectedValue && <p className="mt-1 text-xs leading-5 text-slate-500">{item.expectedValue ? `Offre : ${item.expectedValue}` : ""}</p>}</div><span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${tone}`}>{status}</span></div></div>;
              })}
            </div>
          ) : <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-500">Le détail des critères n’est pas disponible. Consultez le catalogue authentifié pour actualiser la correspondance.</div>}
        </div>
      </div>
    </div>
  );
}

// Mount only after the real detail has loaded and the authenticated owner is known.
function NativeDetailNavigation({owner,route,onOpen}:{owner:string;route:string;onOpen:()=>Promise<void>}){
 const open=useRef(onOpen);open.current=onOpen;
 useEffect(()=>{
   if(!consumeNativeDetail(owner,route))return;
   let attempted=false;
   const launch=()=>{if(attempted)return;attempted=true;void open.current().catch(()=>{});};
   window.addEventListener("jobly:alpha-native-ready",launch);
   const fallback=window.setTimeout(launch,350);
   return()=>{window.removeEventListener("jobly:alpha-native-ready",launch);window.clearTimeout(fallback);};
 },[owner,route]);
 return null;
}
function JobDetailInner() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const search = useSearchParams();
  const source = search.get("source");
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [matchOpen, setMatchOpen] = useState(false);
  const [legacySaved, setSaved] = useState(false);
  const alpha=useAndroidAlphaNavigation();const favorites=useAlphaFavorites(alpha);
  const key=source+":"+params.id;const saved=alpha?favorites.saved.has(key):legacySaved;
  const toggleFavorite=()=>{if(alpha){if(!favorites.toggle(key))return;}else setSaved(v=>!v);};
  const [shared, setShared] = useState(false);
  const [detailMatch,setDetailMatch]=useState<{route:string;owner:string;value:DetailMatch}|null>(null);
  const detailRoute=source+":"+params.id;
  useEffect(()=>{
    let live=true,observed=false,timer:number|undefined;setDetailMatch(null);setMatchOpen(false);
    const client=getSupabaseClient();
    const sync=(owner:string|null)=>{if(!live)return;window.clearTimeout(timer);const value=owner&&source?readDetailMatch(owner,params.id,source):null;setDetailMatch(value&&owner?{route:detailRoute,owner,value}:null);if(!owner)clearDetailMatches();if(value)timer=window.setTimeout(()=>{setDetailMatch(null);setMatchOpen(false);},Math.max(0,value.expiresAt-Date.now()));};
    const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{observed=true;sync(session?.user.id??null);});
    void client.auth.getSession().then(({data})=>{if(!observed)sync(data.session?.user.id??null);}).catch(()=>{if(!observed)sync(null);});
    const revoke=()=>{clearDetailMatches();setDetailMatch(null);setMatchOpen(false);};window.addEventListener("jobly:device-session-revoked",revoke);
    return()=>{live=false;subscription.unsubscribe();window.removeEventListener("jobly:device-session-revoked",revoke);window.clearTimeout(timer);};
  },[params.id,source,detailRoute]);
  const activeMatch=detailMatch?.route===detailRoute&&(!alpha||detailMatch.owner===favorites.owner)?detailMatch.value:null;
  const detailBridge=useRef<{close:()=>void}|null>(null);
  const detailGeneration=useRef(0);
  useEffect(()=>{const close=()=>{detailGeneration.current++;detailBridge.current?.close();};window.addEventListener("jobly:device-session-revoked",close);return()=>{close();window.removeEventListener("jobly:device-session-revoked",close);};},[detailRoute,favorites.owner,activeMatch?.expiresAt]);

  useEffect(() => {
    setLoading(true);setJob(null);setError("");
    const controller=new AbortController();
    if (!params.id || (source !== "discovery" && source !== "recruiter")) {
      setError("Lien d’offre invalide.");
      setLoading(false);
      return;
    }
    fetch(`/api/jobs/${encodeURIComponent(params.id)}?source=${encodeURIComponent(source)}`,{signal:controller.signal,cache:"no-store"})
      .then(async (r) => { const b = await r.json(); if (!r.ok) throw Error(b.message || "Offre introuvable."); return b.job; })
      .then(value=>{if(!controller.signal.aborted)setJob(value);})
      .catch((e) => {if(!controller.signal.aborted)setError(e instanceof Error ? e.message : "Offre introuvable.");})
      .finally(() => {if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  }, [params.id, source]);

  function whatsappPhone(profile: any) {
    const values = Array.isArray(profile?.phoneNumbers) ? profile.phoneNumbers : typeof profile?.phone === "string" ? [profile.phone] : [];
    const raw = values.find((v: any) => /237|^6|^2/.test(String(v))) || values[0];
    if (!raw) return null;
    const digits = String(raw).replace(/[^0-9]/g, "");
    if (digits.startsWith("237")) return digits;
    if (digits.startsWith("6") && digits.length === 9) return "237" + digits;
    if (digits.startsWith("2") && digits.length === 9) return "237" + digits;
    return null;
  }

  async function openWhatsApp() {
    const phone = whatsappPhone(job?.applicationProfile);
    if (!phone) return;
    try {
      const s = await getSupabaseClient().auth.getSession();
      if (!s.data.session) { sessionStorage.setItem("jobly:after-login", "/jobs/" + params.id + "?source=" + source); router.push("/"); return; }
      const r = await fetch("/api/cv-share", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + s.data.session.access_token }, body: JSON.stringify({ source, jobId: params.id }) });
      const b = await r.json(); if (!r.ok) throw Error(b.message || "Impossible de préparer le CV.");
      const cvUrl = window.location.origin + "/cv/share/" + b.token;
      const message = "Bonjour, je suis " + b.candidateName + ". Je souhaite vous soumettre ma candidature au poste de " + (displayTitle || "ce poste") + (company ? " chez " + company : "") + ".\n\n📄 CV " + b.candidateName + " — Candidature " + (company || job?.title || "ce poste") + "\n" + cvUrl;
      window.open("https://wa.me/" + phone + "?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
    } catch (e) { setError(e instanceof Error ? e.message : "Impossible d’ouvrir WhatsApp."); }
  }

  async function openEmail() {
    if (!emailChannel || busy) return;
    setBusy(true); setError("");
    try {
      const s = await getSupabaseClient().auth.getSession();
      if (!s.data.session) { sessionStorage.setItem("jobly:after-login", window.location.pathname + window.location.search); router.push("/"); return; }
      const r = await fetch("/api/applications", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + s.data.session.access_token }, body: JSON.stringify({ source, jobId: params.id }) });
      const b = await r.json().catch(() => ({})); if (!r.ok) throw Error(b.message || "Impossible de préparer la candidature.");
      router.push("/applications/review/" + encodeURIComponent(b.application.id));
    } catch (e) { setError(e instanceof Error ? e.message : "Impossible de préparer la candidature."); } finally { setBusy(false); }
  }

  async function apply() {
    if (deadlineExpired||busy)return;
    if (applicationLink) { openExternalApplication(applicationLink); return; }
    if (phoneChannel) return openWhatsApp();
    if (emailChannel) return openEmail();
    if (sourceLink) { openExternalApplication(sourceLink); return; }
  }

  async function shareOffer() {
    try {
      await navigator.clipboard?.writeText(jobPublicUrl(params.id, source || undefined));
      setShared(true); window.setTimeout(() => setShared(false), 1800);
    } catch {}
  }

  if (loading) return <main className="grid min-h-[100dvh] place-items-center bg-[#F7FAFF] font-bold text-[#17212B]">Chargement…</main>;
  if (error || !job) return <main className="talent-shell min-h-[100dvh] bg-[#F7FAFF] text-navy"><PageHeader label="Offre" onBack={() => router.replace("/jobs")} theme="talent"/><div className="mx-auto mt-8 max-w-2xl px-5"><div className="rounded-[24px] bg-white p-6 shadow-sm"><h1 className="text-xl font-black">Offre indisponible</h1><p className="mt-2 text-sm text-slate-500">{error || "Cette offre n’est plus disponible."}</p><button onClick={() => router.replace("/jobs")} className="mt-5 rounded-2xl bg-[#22448B] px-5 py-3 text-sm font-black text-white">Retour aux offres</button></div></div></main>;

  const currentJob = job;
  const normalized = currentJob.normalizedContent;
  const normalizedDescription = Array.isArray(normalized?.description) ? normalized.description.join("\n\n") : "";
  const normalizedIdentity = normalizeJobIdentity({
    title: normalized?.title || job.displayTitle || job.title,
    companyName: normalized?.company || job.displayCompanyName || job.company?.name || job.companyName,
    description: normalizedDescription,
  });
  const displayTitle = normalizedIdentity.title;
  const displayCompany = normalizedIdentity.companyName;
  const company = displayCompany;
  const phoneChannel = Boolean(job.applicationProfile?.applicationPhone || job.applicationProfile?.phone || job.applicationProfile?.phoneNumbers?.length);
  const applicationLink = safeExternalUrl(job.applicationProfile?.applicationUrl || job.applicationProfile?.applyUrl);
  const sourceLink = safeExternalUrl(job.sourceUrl || job.applicationProfile?.sourceUrl);
  const contract = normalized?.contractType || job.contractType || job.contract || null;
  const remoteMode = normalized?.remoteMode || job.remoteMode || null;
  const remote = remoteMode === "YES" ? "Télétravail" : remoteMode === "PARTIAL" ? "Hybride" : remoteMode === "NO" ? "Présentiel" : null;
  const normalizedSalary = normalized?.salary;
  const salaryMin = normalizedSalary?.min ?? null;
  const salaryMax = normalizedSalary?.max ?? null;
  const salaryCurrency = normalizedSalary?.currency || "XAF";
  const deadlineValue = normalized?.deadline || job.deadline || null;
  const deadline = deadlineValue ? new Date(deadlineValue).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : null;
  const deadlineExpired = job.deadlineExpired===true || job.platformExpired===true || job.offerStatus==="EXPIRED";
  const tags: string[] = Array.isArray(job.tags) ? job.tags : [];
  const parsedFromDescription = parseJobDetailSections(normalizedIdentity.description, displayTitle);
  const apiSections = job.detailSections && typeof job.detailSections === "object" ? job.detailSections : {};
  const mergeSection = (key: keyof JobDetailSections) => Array.from(new Set([
    ...(Array.isArray(apiSections[key]) ? apiSections[key] : []),
    ...(Array.isArray(parsedFromDescription[key]) ? parsedFromDescription[key] : []),
  ].map((v) => cleanLine(String(v))).filter(Boolean)));
  const canonicalSection = (values: unknown) => Array.isArray(values) ? values.map((v) => cleanLine(String(v))).filter(Boolean) : [];
  const canonicalApplication = canonicalSection(normalized?.application).length?canonicalSection(normalized?.application):mergeSection("application");
  const applicationText = canonicalApplication.join("\n");
  const applicationEmail = String(
    job.applicationProfile?.applicationEmail ||
    job.applicationProfile?.email ||
    extractApplicationEmail(applicationText) ||
    "",
  ).trim();
  const applicationSubject = extractApplicationSubject(applicationText);
  const emailChannel = Boolean(applicationEmail);

  const normalizedSections = normalized?.sections && typeof normalized.sections === "object" ? normalized.sections : {};
  const sectionValues: Record<string, string[]> = {
    summary: canonicalSection(normalizedSections.summary?.length ? normalizedSections.summary : normalized?.summary ? [normalized.summary] : []),
    description: canonicalSection(normalizedSections.description?.length ? normalizedSections.description : normalized?.description),
    missions: canonicalSection(normalizedSections.missions?.length ? normalizedSections.missions : normalized?.missions),
    profile: canonicalSection(normalizedSections.profile?.length ? normalizedSections.profile : normalized?.profile),
    requirements: canonicalSection(normalizedSections.requirements),
    education: canonicalSection(normalizedSections.education?.length ? normalizedSections.education : normalized?.education),
    experience: canonicalSection(normalizedSections.experience?.length ? normalizedSections.experience : normalized?.experience),
    skills: canonicalSection(normalizedSections.skills?.length ? normalizedSections.skills : normalized?.skills),
    qualities: canonicalSection(normalizedSections.qualities?.length ? normalizedSections.qualities : normalized?.qualities),
    workConditions: canonicalSection(normalizedSections.workConditions),
    schedule: canonicalSection(normalizedSections.schedule),
    travel: canonicalSection(normalizedSections.travel),
    benefits: canonicalSection(normalizedSections.benefits?.length ? normalizedSections.benefits : normalized?.benefits),
    documents: canonicalSection(normalizedSections.documents),
    languages: canonicalSection(normalizedSections.languages),
    selectionProcess: canonicalSection(normalizedSections.selectionProcess),
    application: canonicalSection(normalizedSections.application?.length ? normalizedSections.application : canonicalApplication),
    other: canonicalSection(normalizedSections.other),
  };
  // Recruiter and older discovery records may only have detailSections.
  for(const section of ["description","missions","profile","experience","skills","qualities","benefits","application"] as const){
    if(!sectionValues[section].length)sectionValues[section]=mergeSection(section);
  }
  if(!sectionValues.education.length)sectionValues.education=Array.from(new Set([...canonicalSection(apiSections.education),...mergeSection("formation")]));
  if(!sectionValues.description.length&&typeof job.description==="string"&&job.description.trim())sectionValues.description=[job.description.trim()];
  const sectionLabels: Record<string, string> = {
    summary: "En bref", description: "Présentation de l'offre", missions: "Missions et responsabilités",
    profile: "Profil recherché", requirements: "Conditions et exigences", education: "Formation",
    experience: "Expérience", skills: "Compétences", qualities: "Qualités recherchées",
    workConditions: "Conditions de travail", schedule: "Horaires", travel: "Déplacements et mobilité",
    benefits: "Avantages", documents: "Documents à fournir", languages: "Langues",
    selectionProcess: "Processus de sélection", application: "Comment postuler", other: "Informations complémentaires",
  };
  const aiPresentation = normalized?.presentation && typeof normalized.presentation === "object" ? normalized.presentation : {};
  const aiDescriptors = Array.isArray(aiPresentation.sections) ? aiPresentation.sections : [];
  const defaultSectionOrder = ["summary", "description", "missions", "profile", "requirements", "education", "experience", "skills", "qualities", "workConditions", "schedule", "travel", "benefits", "documents", "languages", "selectionProcess", "application", "other"];
  const requestedSectionOrder = aiDescriptors.map((item) => String(item.key || "")).filter((key) => Object.prototype.hasOwnProperty.call(sectionValues, key));
  const sectionOrder = Array.from(new Set([...requestedSectionOrder, ...defaultSectionOrder]));
  const hasApplicationContent = Boolean(emailChannel || phoneChannel || applicationLink || sourceLink || sectionValues.application.length);
  const displaySections = sectionOrder
    .filter((key) => sectionValues[key]?.length || (key === "application" && hasApplicationContent))
    .map((key) => {
      const descriptor = aiDescriptors.find((item) => String(item.key || "") === key);
      const kind = descriptor?.kind === "paragraph" || descriptor?.kind === "steps" ? descriptor.kind : key === "summary" || key === "description" ? "paragraph" : "bullets";
      return { key, title: String(descriptor?.label || sectionLabels[key] || key), kind, items: sectionValues[key] || [] };
    });
  const presentationLayout = String(aiPresentation.layout || "STRUCTURED").toUpperCase();
  const matchScore = detailPercent(activeMatch?.score);
  const normalizedLocationLabel = Array.isArray(normalized?.location)
    ? normalized.location.filter(Boolean).join(" · ")
    : typeof normalized?.location === "string" ? normalized.location.trim() : String(job.location || "").trim();
  const headerFacts = [
    normalizedLocationLabel ? { icon: MapPin, value: normalizedLocationLabel } : null,
    contract ? { icon: Clock3, value: formatContract(contract) } : null,
    remote ? { icon: Globe2, value: remote } : null,
    salaryMin != null || salaryMax != null ? { icon: null, value: `${formatSalary(salaryMin)}${salaryMax != null ? " – " + formatSalary(salaryMax) : ""} ${salaryCurrency}` } : null,
  ].filter(Boolean) as Array<{ icon: any; value: string }>;

  async function openNativeDetail(){
    const bridge=(window as unknown as {joblyNativeJobs?:{postMessage:(s:string)=>void;onmessage:((e:MessageEvent)=>void)|null}}).joblyNativeJobs;
    const owner=favorites.owner;const route="/jobs/"+params.id+"?source="+source;
    if(!bridge||!owner||!alpha||!["discovery","recruiter"].includes(source??"")||!/^[A-Za-z0-9_-]{1,160}$/.test(params.id)||window.location.pathname+window.location.search!==route||String(job?.id)!==params.id)return;
    const generation=++detailGeneration.current;
    const session=await getSupabaseClient().auth.getSession().catch(()=>null);
    if(generation!==detailGeneration.current||session?.data.session?.user.id!==owner||window.location.pathname+window.location.search!==route)return;
    detailBridge.current?.close();
    const nonce=crypto.randomUUID();const clean=(v:unknown,max:number)=>typeof v==="string"?v.replace(/[\x00-\x1f\x7f-\x9f]/g," ").trim().slice(0,max):null;
    const pct=(v:unknown)=>{const n=detailPercent(v);return n===null?null:Math.round(n);};
    const match=activeMatch&&activeMatch.expiresAt>Date.now()?activeMatch:null;
    const snapshot={canApply:!busy&&!deadlineExpired&&Boolean(emailChannel||phoneChannel||applicationLink||sourceLink),saved:favorites.ready?saved:null,canShare:true,offer:{id:params.id,source,title:clean(displayTitle,240),company:clean(company,180),location:clean(normalizedLocationLabel,180),contract:clean(contract,80),remote:clean(remote,80),match:pct(match?.score),expired:deadlineExpired},companyDescription:clean(job?.company?.description,1600),facts:headerFacts.map(x=>clean(x.value,240)??"").filter(Boolean),sections:displaySections.slice(0,18).map(s=>({key:s.key,title:clean(s.title,180),kind:s.kind,items:s.items.slice(0,12).map(x=>clean(x,1600)??"").filter(Boolean)})),criteria:(match?.criteria??[]).map(x=>({id:clean(x.id,100),title:clean(x.label,180),status:x.status,score:pct(x.score),required:x.required})),confidence:pct(match?.confidence),deadline:clean(deadline,120),truncated:displaySections.some(s=>s.items.length>12||s.items.some(x=>x.length>1600))||String(job?.company?.description??"").length>1600};
    const send=(type:string)=>bridge.postMessage(JSON.stringify({type,nonce,owner,lang:document.documentElement.lang.split("-")[0]||"fr",...(type==="open"?{snapshot,expiresAt:match?.expiresAt??0}:{})}));
    let timer:number|undefined;
    const close=()=>{window.clearTimeout(timer);try{send("close");}catch{} if(bridge.onmessage===receive)bridge.onmessage=null;detailBridge.current=null;};
    let connected=false,handling=false;
    const exact=()=>generation===detailGeneration.current&&window.location.pathname+window.location.search===route&&!window.location.hash;
    // Transport for Android only. Credentials stay with the existing session authority.
    let ready:{revision:string;version:string}|null=null;
    let rendered=false;
    const nativeOffer=async(submit:boolean)=>{
      const live=()=>exact()&&detailBridge.current?.close===close;
      const publish=(result:Record<string,unknown>)=>{
        if(live()) bridge?.postMessage(JSON.stringify({...result,type:"directResult",nonce,owner,offerId:params.id}));
      };
      try{
        const fresh=await getSupabaseClient().auth.getSession();
        const current=fresh.data.session;
        if(!live())return;
        if(!current || current.user.id!==owner){close();return;}
        const post=async(action:string,extra:Record<string,unknown>)=>{
          const response=await fetch("/api/jobs/"+params.id,{method:"POST",cache:"no-store",signal:AbortSignal.timeout(15000),
            headers:{Authorization:"Bearer "+current.access_token,"Content-Type":"application/json"},
            body:JSON.stringify({source,owner,action,...extra})});
          const result=await response.json();
          if(!response.ok && ["RECEIVED","READY"].includes(result?.state)) throw Error();
          return result;
        };
        if(submit && !ready)return;
        const result=await post(submit?"apply":"prepare",submit?{...ready,consent:true}:{});
        if(!live())return;
        if(!submit && result.revision && document.visibilityState==="visible")
          void post("render",{rendered:true,revision:result.revision}).catch(()=>{});
        if(result.state==="READY" && !submit) ready={revision:result.revision,version:result.version};
        if(!submit && (result.state==="DISABLED" || result.state==="CLASSIC"))return;
        publish({state:submit && !["RECEIVED","EXISTING","QUOTA","CV_REQUIRED","STALE","CLOSED"].includes(result.state)?"UNCONFIRMED":result.state,file:result.file,version:result.version,reference:result.reference,submittedAt:result.submittedAt});
      }catch{if(submit)publish({state:"UNCONFIRMED"});}
      finally{if(submit)handling=false;}
    }
    const receive=async(event:MessageEvent)=>{try{const reply=JSON.parse(String(event.data));if(reply.nonce!==nonce||!exact()||detailBridge.current?.close!==close)return;
      if(reply.action==="ready"){connected=true;window.clearTimeout(timer);return;}
      if(["web","back","closed"].includes(reply.action)){close();if(reply.action==="back")router.replace("/jobs");return;}
      if(process.env.NEXT_PUBLIC_JOBLY_ANDROID_OFFER_QA==="enabled"&&connected&&!handling&&source==="recruiter"&&reply.value===""){
        if(reply.action==="detailRendered"&&!rendered){rendered=true;await nativeOffer(false);return;}
        if(reply.action==="detailDirect"&&ready){handling=true;await nativeOffer(true);return;}
      }
      if(!connected||handling||reply.value!==""||!["detailApply","detailFavorite","detailShare"].includes(reply.action))return;
      if(reply.action==="detailApply"&&!snapshot.canApply||reply.action==="detailFavorite"&&snapshot.saved===null||reply.action==="detailShare"&&!snapshot.canShare)return;
      handling=true;
      const fresh=await getSupabaseClient().auth.getSession().catch(()=>null);
      if(!exact()||detailBridge.current?.close!==close||fresh?.data.session?.user.id!==owner){close();return;}
      close();
      if(reply.action==="detailApply")await apply();
      else if(reply.action==="detailFavorite")toggleFavorite();
      else if(reply.action==="detailShare")await shareOffer();
    }catch{close();}};
    detailBridge.current={close};bridge.onmessage=receive;timer=window.setTimeout(close,3000);try{send("open");}catch{close();}
  }

  const applicationMode = emailChannel ? "Candidature par e-mail" : phoneChannel ? "Candidature par téléphone / WhatsApp" : applicationLink ? "Candidature sur la plateforme externe du recruteur" : sourceLink ? "Candidature à poursuivre sur le site du promoteur" : null;

  function openExternalApplication(url: string) {
    const context = {
      jobId: String(currentJob.id),
      source: String(source || "discovery"),
      title: displayTitle,
      company,
      targetUrl: url,
      sourceUrl: sourceLink,
      description: normalizedIdentity.description || currentJob.description,
    };
    // The Android shell consumes the same user gesture and reuses its WebView.
    // Web/PWA keeps the existing external-tab + J'IA fallback.
    if (openExternalApplicationInAndroid(context)) return;
    announceExternalApplicationToJia(context);
    const opened = window.open(url, "_blank");
    if (opened) opened.opener = null;
  }

  function assistWithExternalApplication() {
    announceExternalApplicationToJia({ jobId: String(currentJob.id), source: String(source || "discovery"), title: displayTitle, company, targetUrl: applicationLink || sourceLink, sourceUrl: sourceLink, description: normalizedIdentity.description || currentJob.description });
  }


  const compactItems = (items: string[], limit = 12) => Array.from(new Set(items.map(cleanLine).filter(Boolean))).slice(0, limit);
  const renderParagraphs = (items: string[]) => <div className="space-y-2.5 text-[15px] leading-7 text-slate-600">{compactItems(items, 8).map((line, i) => <p key={i}>{line}</p>)}</div>;
  const renderBullets = (items: string[]) => <ul className="space-y-2.5 text-[15px] leading-7 text-slate-600">{compactItems(items, 12).map((line, i) => <li key={i} className="flex items-start gap-2.5"><span aria-hidden="true" className="shrink-0 text-[11px] leading-7">🟡</span><span>{line}</span></li>)}</ul>;
  const renderSteps = (items: string[]) => <ol className="space-y-3 text-[15px] leading-7 text-slate-600">{compactItems(items, 12).map((line, i) => <li key={i} className="flex items-start gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#FFF4A8] text-xs font-black text-[#735F00]">{i + 1}</span><span className="pt-0.5">{line}</span></li>)}</ol>;

  return (
    <main className="talent-shell relative min-h-[100dvh] bg-[#F7FAFF] pb-28 text-[#17212B]">
      <TalentBackground/>
      <div className="relative z-10">
        <PageHeader label="Détail de l’offre" onBack={() => router.replace("/jobs")} theme="talent" contextActions={[{id:"save",label:saved?"Retirer des favoris":"Ajouter aux favoris",disabled:alpha&&!favorites.ready,onSelect:toggleFavorite},{id:"share",label:"Partager",onSelect:()=>void shareOffer()}]}/>
        <div className="mx-auto max-w-4xl px-4 py-5 sm:px-6 sm:py-8">
          {alpha&&favorites.owner&&<NativeDetailNavigation owner={favorites.owner} route={"/jobs/"+params.id+"?source="+source} onOpen={openNativeDetail}/>}
          {alpha&&favorites.owner&&<button type="button" onClick={()=>void openNativeDetail()} className="mb-4 min-h-12 w-full rounded-2xl border border-[#DDE6F5] bg-white px-4 py-3 text-sm font-bold">Aperçu natif de l’offre</button>}
          <section className="relative isolate overflow-hidden rounded-[30px] border border-slate-100 bg-white shadow-[0_18px_55px_rgba(23,33,43,0.07)]">
            <JoblyOfferWatermark/>
            <div className="relative z-10 h-1.5 bg-[#FFD60A]"/>
            <div className="relative z-10 p-5 sm:p-8">
              <div className="flex items-start gap-4 sm:gap-5">
                <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-[#F3F6FA] sm:h-20 sm:w-20"><CompanyLogo companyName={company} logoUrl={job.company?.logoUrl} domain={job.company?.domain} website={job.company?.website} size={64}/></div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-black uppercase tracking-[1.7px] text-[#9B8500]">Offre d’emploi</p>
                  <h1 className="mt-1.5 text-[27px] font-black leading-[1.12] tracking-[-0.03em] text-[#17212B] sm:text-[38px]">{displayTitle}</h1>
                  {company && <p className="mt-2 text-base font-extrabold text-[#22448B]">{company}</p>}
                  {deadlineExpired && <span className="mt-3 inline-flex rounded-full bg-red-50 px-3 py-1.5 text-[10px] font-black uppercase tracking-[1px] text-red-600">Offre expirée</span>}
                </div>
                <button onClick={toggleFavorite} disabled={alpha&&!favorites.ready} aria-label={saved ? "Retirer des favoris" : "Ajouter aux favoris"} className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border ${saved ? "border-[#FFD60A] bg-[#FFFBE0] text-[#8C7600]" : "border-slate-200 bg-white text-slate-500"}`}><Heart size={18} fill={saved ? "currentColor" : "none"}/></button>
              </div>

              {headerFacts.length > 0 && <div className="mt-6 grid gap-2 sm:grid-cols-2">{headerFacts.map(({ icon: Icon, value }) => <div key={value} className="flex min-w-0 items-center gap-2.5 rounded-xl bg-[#F7FAFF] px-3.5 py-3 text-sm font-semibold text-slate-600">{Icon ? <Icon size={16} className="shrink-0 text-[#22448B]"/> : <span className="h-2 w-2 shrink-0 rounded-full bg-[#FFD60A]"/>}<span className="truncate">{value}</span></div>)}</div>}

              <div className="mt-6">
                <button type="button" onClick={() => setMatchOpen(true)} className="group flex w-full items-center justify-between rounded-2xl border border-[#DDE6F5] bg-[#F7FAFF] p-4 text-left transition hover:border-[#BFCDE5]">
                  <div><p className="text-[10px] font-black uppercase tracking-[1.4px] text-slate-400">Correspondance avec votre profil</p><div className="mt-1 flex items-center gap-2"><span className="text-2xl font-black text-[#17212B]">{matchScore===null?"—":matchScore+"%"}</span><span className="rounded-full bg-[#FFF4A8] px-2 py-1 text-[10px] font-black text-[#735F00]">Voir le détail</span></div></div>
                  <ChevronRight size={19} className="text-slate-400 transition group-hover:translate-x-0.5"/>
                </button>
              </div>

              {tags.length > 0 && <div className="mt-5 flex flex-wrap gap-2">{tags.slice(0, 8).map(tag => <span key={tag} className="rounded-full bg-[#EEF4FF] px-3 py-1.5 text-xs font-bold text-[#22448B]">{tag}</span>)}</div>}

            </div>
          </section>

          <div className="mt-6 space-y-4">
            <div className={company ? "grid gap-4 sm:grid-cols-2" : "grid gap-4"}>
              {company && <DetailSection title="Nom de l'entreprise">
                <p className="text-[15px] font-extrabold leading-7 text-[#22448B]">{company}</p>
                {typeof job.company?.description==="string"&&job.company.description.trim()&&<p className="mt-2 whitespace-pre-line break-words text-sm leading-6 text-slate-600">{job.company.description}</p>}
              </DetailSection>}
              {displayTitle && <DetailSection title="Intitulé du poste">
                <p className="text-[15px] font-extrabold leading-7 text-[#17212B]">{displayTitle}</p>
              </DetailSection>}
            </div>

            <div className={presentationLayout === "COMPACT" ? "grid gap-4 sm:grid-cols-2" : presentationLayout === "EDITORIAL" ? "space-y-6" : presentationLayout === "PROCESS" ? "space-y-3 border-l-2 border-[#E8EDF5] pl-4 sm:pl-6" : presentationLayout === "APPLICATION_FIRST" ? "space-y-4" : "space-y-4"}>
              {displaySections.map((section) => section.key === "application" ? (
                <DetailSection key={section.key} title={section.title}>
                  <div className="space-y-4">
                    {emailChannel && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-2xl bg-[#F7FAFF] px-4 py-4"><p className="text-[10px] font-black uppercase tracking-[1px] text-slate-400">Mail de candidature</p><p className="mt-1 break-all text-sm font-bold text-[#17212B]">{applicationEmail}</p></div>
                        {applicationSubject && <div className="rounded-2xl bg-[#F7FAFF] px-4 py-4"><p className="text-[10px] font-black uppercase tracking-[1px] text-slate-400">Objet du mail</p><p className="mt-1 text-sm font-bold text-[#17212B]">{applicationSubject}</p></div>}
                      </div>
                    )}
                    {section.items.length > 0 && renderBullets(section.items)}
                    {!emailChannel && !phoneChannel && !applicationLink && sourceLink && <p className="text-sm leading-6 text-amber-800">Le formulaire externe n’est pas collecté par Jobly. Ouvre le site du promoteur pour consulter la procédure officielle et poursuivre ta candidature.</p>}
                    {sourceLink && <a href={sourceLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-black text-blue-700 underline underline-offset-4">Ouvrir l’annonce chez le promoteur <ExternalLink size={15}/></a>}
                    {applicationMode && <p className="text-sm leading-6 text-slate-500">{applicationMode}</p>}
                  </div>
                </DetailSection>
              ) : (
                <DetailSection key={section.key} title={section.title}>
                  {section.kind === "paragraph" ? renderParagraphs(section.items) : section.kind === "steps" ? renderSteps(section.items) : renderBullets(section.items)}
                </DetailSection>
              ))}
            </div>

            {deadline && <DetailSection title="Délai"><div className="flex items-start gap-3 rounded-2xl bg-[#FFFBEA] p-4"><CalendarDays size={18} className="mt-0.5 shrink-0 text-amber-700"/><div><p className="text-sm font-black text-[#17212B]">{deadlineExpired ? "Date limite dépassée" : "Candidatures jusqu’au"}</p><p className="mt-1 text-sm leading-6 text-slate-600">{deadline}</p></div></div></DetailSection>}

            <div className="flex flex-col gap-3 sm:flex-row">
              <button disabled={busy || deadlineExpired || (!emailChannel && !phoneChannel && !applicationLink && !sourceLink)} onClick={apply} className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#FFD60A] px-5 py-4 text-sm font-black text-[#17212B] shadow-[0_10px_25px_rgba(255,214,10,.22)] transition hover:brightness-[.98] disabled:opacity-50">
                {deadlineExpired ? <span>Offre expirée</span> : emailChannel ? <><GmailIcon/><span>Postuler par e-mail</span></> : phoneChannel ? <><WhatsAppIcon/><span>Postuler par WhatsApp</span></> : applicationLink ? <><ExternalLink size={17}/><span>Postuler sur le site du recruteur</span></> : sourceLink ? <><ExternalLink size={17}/><span>Voir chez le promoteur</span></> : <span>Modalités indisponibles</span>}
              </button>
              {(applicationLink || sourceLink) && !deadlineExpired && <button type="button" onClick={assistWithExternalApplication} className="flex items-center justify-center gap-2 rounded-2xl border border-[#22448B]/20 bg-[#F1F6FF] px-5 py-4 text-sm font-extrabold text-[#22448B]"><Sparkles size={17}/> Préparer avec J’IA</button>}
              <button type="button" onClick={shareOffer} className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-sm font-extrabold text-slate-600">{shared ? <CheckCircle2 size={17} className="text-emerald-600"/> : <Share2 size={17}/>}<span>{shared ? "Lien copié" : "Partager"}</span></button>
            </div>

            <section className="rounded-[22px] border border-amber-100 bg-[#FFFBEA] px-5 py-5 sm:px-6">
              <p className="text-sm leading-6 text-[#4A3F00]">
                <span className="font-black">Important — Sécurité et impartialité.</span>{" "}
                Jobly agit de manière <strong>impartiale et exclusivement consultative</strong>. Jobly n’intervient pas en faveur d’un candidat et ne peut garantir, influencer ou faciliter son recrutement.
              </p>
              <p className="mt-2 text-sm leading-6 text-[#4A3F00]">
                <strong>Postuler est entièrement gratuit.</strong> Ne versez jamais d’argent, de frais ou de commission à une personne qui vous promettrait un emploi, un recrutement ou un traitement privilégié en échange d’un paiement.
              </p>
            </section>

            {error && <div role="alert" className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-semibold text-red-700">{error}</div>}
          </div>
        </div>
      </div>
      <BottomNav active="/jobs"/>
      {matchOpen && <MatchModal match={activeMatch} onClose={() => setMatchOpen(false)}/>}
    </main>
  );
}

export default function JobDetailPage() {
  return <Suspense fallback={<main className="grid min-h-[100dvh] place-items-center bg-[#F7FAFF] font-bold text-[#17212B]">Chargement…</main>}><JobDetailInner/></Suspense>;
}
