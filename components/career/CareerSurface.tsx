"use client";

import { useMemo, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import { requestNativeDetail } from "@/lib/job-detail-match-handoff";
import { useAndroidAlphaNavigation } from "../useAndroidAlphaNavigation";
import AppShell from "../ui/AppShell";
import { Badge, Card, CTASection, DashboardCard, EmptyState, ErrorState, JobCard, JourneyBar, LoadingState, PageIntro, Progress, Section, StatCard, type JourneyStage } from "../ui";
import ScoreRing from "../ScoreRing";
import { useCareerOs, useJobsSample, type CareerOsData, type FeedJob } from "./useCareerOs";
import { useI18n, type DictKey } from "@/lib/i18n";

export type CareerKind = "gps" | "gap" | "readiness" | "radar" | "market" | "campus" | "communities" | "events";

const STAGE: Record<CareerKind, JourneyStage> = {
  gps: "understand", gap: "prepare", readiness: "prepare", radar: "succeed", market: "discover", campus: "discover", communities: "progress", events: "progress",
};
const CTA: Record<CareerKind, { primary: string; secondary: string }> = {
  gps: { primary: "/career-os", secondary: "/candidatures" },
  gap: { primary: "/career-brain", secondary: "/jobs" },
  readiness: { primary: "/career-brain", secondary: "/talent/cvs" },
  radar: { primary: "/opportunities", secondary: "/jobs" },
  market: { primary: "/jobs", secondary: "/opportunity-radar" },
  campus: { primary: "/jobs?q=stage", secondary: "/talent/cvs" },
  communities: { primary: "/notifications", secondary: "/ecosystem?mode=switcher" },
  events: { primary: "/notifications", secondary: "/ecosystem?mode=switcher" },
};
const NEEDS_CAREER: CareerKind[] = ["gps", "gap", "readiness", "radar"];
const NEEDS_JOBS: CareerKind[] = ["radar", "market"];

function tally(values: Array<string | null | undefined>, max = 5) {
  const map = new Map<string, number>();
  for (const v of values) { const k = (v ?? "").trim(); if (k) map.set(k, (map.get(k) ?? 0) + 1); }
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, max);
}

function Bars({ rows }: { rows: [string, number][] }) {
  const top = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <ul className="space-y-2.5">
      {rows.map(([label, n]) => (
        <li key={label}>
          <div className="mb-1 flex justify-between text-xs font-bold"><span className="truncate text-ink">{label}</span><span className="text-muted">{n}</span></div>
          <Progress value={(n / top) * 100} />
        </li>
      ))}
    </ul>
  );
}

function StatsRow({ career }: { career: CareerOsData }) {
  const { t } = useI18n();
  return (
    <div className="mt-5 grid grid-cols-2 gap-3">
      <StatCard label={t("career.readiness")} value={`${career.readiness}%`} tone="blue" />
      <StatCard label={t("career.gaps")} value={career.gap.length} tone={career.gap.length ? "yellow" : "green"} />
    </div>
  );
}

function ReadinessMessage(score: number): DictKey {
  return score >= 75 ? "career.readiness.high" : score >= 45 ? "career.readiness.mid" : "career.readiness.low";
}

/**
 * Gabarit unique des surfaces « Career » (GPS, Gap, Readiness, Radar, Marché, Campus,
 * Communities, Events) : même coque, même parcours (JourneyBar), même hiérarchie —
 * un contenu propre à chaque surface, alimenté par les données réelles.
 */
export default function CareerSurface({ kind }: { kind: CareerKind }) {
  const { t,lang } = useI18n();
  const router=useRouter();const alpha=useAndroidAlphaNavigation();
  const career = useCareerOs();
  const feed = useJobsSample(40);
  const needsCareer = NEEDS_CAREER.includes(kind);
  const needsJobs = NEEDS_JOBS.includes(kind);
  const c = career.data;
  const cta = CTA[kind];
  const preview=useRef<(()=>void)|null>(null);
  const attempt=useRef(0);
  const autoOpened=useRef<string|null>(null);
  const projectionRadar=kind==="radar";
  const projectionState=career.status==="error"||(projectionRadar&&feed.status==="error")?"error":career.status!=="ready"||!c||(projectionRadar&&(feed.status!=="ready"||feed.owner!==career.owner||feed.receivedAt===null))?"loading":"ready";
  const route=kind==="gps"?"/career-gps":kind==="gap"?"/career-gap":kind==="readiness"?"/readiness":kind==="radar"?"/opportunity-radar":null;
  useEffect(()=>{
    const clear=()=>{attempt.current++;preview.current?.();autoOpened.current=null;};
    const client=getSupabaseClient();
    const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"||session?.user.id!==career.owner)clear();});
    const reconnect=()=>{if(alpha&&route){autoOpened.current=null;void Promise.all([career.reload(),...(projectionRadar?[feed.reload()]:[])]);}};
    window.addEventListener("jobly:device-session-revoked",clear);window.addEventListener("pagehide",clear);window.addEventListener("offline",clear);window.addEventListener("online",reconnect);
    return()=>{clear();subscription.unsubscribe();window.removeEventListener("jobly:device-session-revoked",clear);window.removeEventListener("pagehide",clear);window.removeEventListener("offline",clear);window.removeEventListener("online",reconnect);};
  },[alpha,career.owner,route,c,lang,career.status,projectionRadar?feed.owner:null,projectionRadar?feed.jobs:null,projectionRadar?feed.receivedAt:null,projectionRadar?feed.status:null]);
  async function openNativeProjection(){
    const expected=career.owner;
    const bridge=(window as unknown as {joblyNativeJobs?:{postMessage:(v:string)=>void;onmessage:((e:MessageEvent)=>void)|null}}).joblyNativeJobs;
    if(preview.current)return;
    if(!alpha||!route||!expected||!bridge||!navigator.onLine||location.pathname+location.search!==route||location.hash)return;
    const radar=kind==="radar";
    if(radar&&feed.owner&&feed.owner!==expected)return;
    const c:Partial<CareerOsData>=career.data??{};
    const screenState=projectionState==="ready"&&radar&&(feed.receivedAt??0)+120000<=Date.now()?"error":projectionState;
    const expiresAt=radar&&screenState==="ready"?(feed.receivedAt??0)+120000:Date.now()+120000;
    const seq=++attempt.current;
    const active=()=>attempt.current===seq&&navigator.onLine&&location.pathname+location.search===route&&!location.hash;
    const session=await getSupabaseClient().auth.getSession().catch(()=>null);
    if(!active()||session?.data.session?.user.id!==expected)return;
    if(preview.current)return;
    const clean=(v:unknown,max:number)=>typeof v==="string"?v.replace(/[\u0000-\u001f\u007f-\u009f]/g," ").trim().slice(0,max):null;
    const score=(v:unknown)=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=100?v:null;
    const level=(v:unknown)=>typeof v==="number"&&Number.isInteger(v)&&v>=0&&v<=100?v:null;
    const rawRows=kind==="gps"&&Array.isArray(c.roadmap)?c.roadmap.map(row=>({title:clean(row.title,600),detail:clean(row.action,1000),score:null,done:typeof row.done==="boolean"?row.done:null,step:typeof row.step==="number"&&Number.isInteger(row.step)&&row.step>=1&&row.step<=10000?row.step:null})):kind==="gap"&&Array.isArray(c.gap)?c.gap.map(row=>({title:clean(row,600),detail:null,score:null,done:null})):kind==="readiness"&&c.dimensions&&typeof c.dimensions==="object"?Object.entries(c.dimensions).map(([k,v])=>({title:clean(t(("career.dim."+k) as DictKey),600),detail:null,score:score(v?.score),done:null,evidence:Array.isArray(v?.evidence)?v.evidence.map(x=>clean(x,400)).filter((x):x is string=>!!x).slice(0,12):[]})):[];
    const rows=rawRows.filter(row=>row.title).slice(0,60);
    const snapshot={kind,readiness:score(c.readiness),currentLevel:kind==="gps"?level(c.currentLevel):null,targetLevel:kind==="gps"?level(c.targetLevel):null,gapCount:Array.isArray(c.gap)&&c.gap.length<=10000?c.gap.length:null,nextAction:kind==="gps"?clean(c.nextBestAction,1000):null,rows,truncated:rows.length!==rawRows.length||rawRows.some(row=>row.title?.length===600||row.detail?.length===1000)||(kind==="readiness"&&Object.values(c.dimensions||{}).some(v=>Array.isArray(v?.evidence)&&(v.evidence.length>12||v.evidence.some(x=>typeof x!=="string"||x.length>400))))};
    const offerExpiry=(j:FeedJob)=>{const dates=[j.expirationAt,j.deadline].map(v=>typeof v==="string"?Date.parse(v):NaN).filter(Number.isFinite);return dates.length?Math.min(...dates):null;};
    const validRadar=radar?feed.jobs.filter(j=>j&&typeof j.id==="string"&&/^[A-Za-z0-9_-]{1,160}$/.test(j.id)&&["discovery","recruiter"].includes(j.source)&&clean(j.title,240)&&j.deadlineExpired!==true&&j.platformExpired!==true&&(offerExpiry(j)??Infinity)>Date.now()):[];
    const evaluated=(j:FeedJob)=>Array.isArray(j.matchBreakdown)&&j.matchBreakdown.some(x=>x&&typeof x==="object"&&["MATCH","PARTIAL","MISMATCH"].includes(x.status)&&score(x.score)!==null)?score(j.matchPercent):null;
    const seen=new Set<string>();
    const ranked=validRadar.filter(j=>{const key=j.source+":"+j.id;if(seen.has(key))return false;seen.add(key);return true;}).sort((a,b)=>(evaluated(b)??-1)-(evaluated(a)??-1));
    const offers=ranked.slice(0,4).map(j=>({id:j.id,source:j.source,title:clean(j.title,240),company:clean(j.company?.name,180),location:clean(j.location,180),contract:clean(j.contractType,80),remote:clean(j.remoteMode,80),score:evaluated(j),expiresAt:offerExpiry(j)}));
    const goals=Array.isArray(c.goals)?c.goals.map(g=>clean(g,240)).filter(Boolean).slice(0,20):[];
    const payload=screenState!=="ready"?{kind,state:screenState}:radar?{kind:"radar",rows:[],truncated:ranked.length>4||validRadar.length!==feed.jobs.length||(Array.isArray(c.goals)&&goals.length!==c.goals.length),offers,goals,city:clean(c.targetCity,180),sampleSize:feed.jobs.length}:snapshot;
    if(screenState==="ready"&&radar&&(feed.jobs.length>40||expiresAt<=Date.now()))return;
    const destinations:Record<string,string>={careerOs:"/career-os",careerJourney:"/career-journey",careerGps:"/career-gps",careerGap:"/career-gap",careerReadiness:"/readiness",careerRadar:"/opportunity-radar"};
    const nonce=crypto.randomUUID();let timer:number|undefined;let connected=false;
    const close=()=>{window.clearTimeout(timer);try{bridge.postMessage(JSON.stringify({type:"close",owner:expected,nonce}));}catch{}if(bridge.onmessage===receive)bridge.onmessage=null;if(preview.current===close)preview.current=null;};
    const receive=async(event:MessageEvent)=>{try{
      const msg=JSON.parse(String(event.data));if(preview.current!==close||!active()||msg.nonce!==nonce)return;
      if(msg.action!=="radarOffer"&&msg.value!=="")return;
      if(msg.action==="ready"){connected=true;window.clearTimeout(timer);return;}
      if(msg.action==="web"||msg.action==="closed"){close();return;}
      if(connected&&screenState==="ready"&&radar&&msg.action==="radarOffer"){
        const chosen=offers.find(o=>"/jobs/"+o.id+"?source="+o.source===msg.value);
        if(!chosen||expiresAt<=Date.now()||(chosen.expiresAt??Infinity)<=Date.now()){close();return;}
        const fresh=await getSupabaseClient().auth.getSession();if(preview.current!==close||!active()||fresh.data.session?.user.id!==expected||expiresAt<=Date.now()||(chosen.expiresAt??Infinity)<=Date.now())return;
        const target="/jobs/"+chosen.id+"?source="+chosen.source;requestNativeDetail(expected,target);close();router.push(target);return;
      }
      if(!connected||typeof msg.action!=="string")return;
      if(msg.action==="refresh"){
        const fresh=await getSupabaseClient().auth.getSession();if(preview.current!==close||!active()||fresh.data.session?.user.id!==expected)return;
        close();autoOpened.current=null;await Promise.all([career.reload(),...(radar?[feed.reload()]:[])]);return;
      }
      if(screenState!=="ready"||expiresAt<=Date.now())return;
      const target=msg.action==="primaryCta"?cta.primary:msg.action==="secondaryCta"?cta.secondary:Object.prototype.hasOwnProperty.call(destinations,msg.action)?destinations[msg.action]:null;
      if(!target||target===route)return;
      const fresh=await getSupabaseClient().auth.getSession();if(preview.current!==close||!active()||fresh.data.session?.user.id!==expected)return;
      close();router.push(target);
    }catch{if(preview.current===close)close();}};
    preview.current=close;bridge.onmessage=receive;timer=window.setTimeout(close,3000);
    try{bridge.postMessage(JSON.stringify({type:"open",owner:expected,nonce,lang,snapshot:payload,expiresAt}));}catch{close();}
  }


  // Wait for the existing BottomNav owner/route handshake before automatic Compose entry.
  useEffect(()=>{
    if(!alpha||!route||!career.owner||(kind==="radar"&&feed.owner&&feed.owner!==career.owner))return;
    const key=route+":"+career.owner+":"+projectionState+":"+(kind==="radar"?feed.receivedAt??0:0);const tryOpen=()=>{if(autoOpened.current===key||!navigator.onLine||document.documentElement.dataset.joblyNativeTabs!=="true"||location.pathname!==route||location.search||location.hash)return;autoOpened.current=key;void openNativeProjection();};
    const observer=new MutationObserver(tryOpen);observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-jobly-native-tabs"]});
    const timer=window.setTimeout(tryOpen,150);return()=>{observer.disconnect();window.clearTimeout(timer);};
  },[alpha,route,career.owner,career.status,c,kind,projectionState,projectionRadar?feed.status:null,projectionRadar?feed.owner:null,projectionRadar?feed.receivedAt:null,lang]);
  const loading = (needsCareer && career.status === "loading") || (needsJobs && feed.status === "loading");
  const failed = (needsCareer && career.status === "error") || (needsJobs && feed.status === "error");

  const market = useMemo(() => ({
    contracts: tally(feed.jobs.map((j) => j.contractType)),
    cities: tally(feed.jobs.map((j) => j.location?.split(",")[0])),
  }), [feed.jobs]);

  const key = (suffix: string) => `career.${kind}.${suffix}` as DictKey;
  const title = t(key("title"));
  // Communities / Events n’ont pas de backend métier : ils l’affichent honnêtement.
  const comingSoon = kind === "communities" || kind === "events";

  return (
    <AppShell role="talent" active="/career-brain" title={title} eyebrow="JOBLY" backHref="/career-os" avatarUrl={undefined} initial="J">
      <JourneyBar current={STAGE[kind]} className="mb-5" />
      <PageIntro eyebrow={t("career.eyebrow")} title={title} subtitle={t(key("desc"))} />
      {alpha&&route&&career.owner&&career.status==="ready"&&c&&(kind!=="radar"||(feed.status==="ready"&&feed.owner===career.owner))&&<button type="button" onClick={()=>void openNativeProjection()} className="mt-4 min-h-12 rounded-xl border border-jobly-blue px-4 text-sm font-bold text-jobly-blue">{lang==="en"?"Open native assessment":"Ouvrir l’analyse Android native"}</button>}

      {loading ? (
        <LoadingState />
      ) : failed ? (
        <ErrorState title={t("career.loadError")} onRetry={() => { if (needsCareer) void career.reload(); if (needsJobs) void feed.reload(); }} />
      ) : (
        <>
          {/* ── Career GPS ── */}
          {kind === "gps" && c && (
            <>
              <StatsRow career={c} />
              <Card tone="highlight" className="mt-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-black uppercase tracking-wider text-[#695500]">{t("career.nextAction")}</span>
                  <Badge tone="blue">L{c.currentLevel} → L{c.targetLevel}</Badge>
                </div>
                <p className="mt-2 text-[17px] font-black leading-6 text-ink">{c.nextBestAction || t("career.defaultNext")}</p>
              </Card>
              <Section title={t("career.os.roadmap")}>
                <Card padded={false} className="divide-y divide-line">
                  {c.roadmap.map((step) => (
                    <div key={step.step} className="flex gap-3 p-4">
                      <span aria-hidden="true" className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-black ${step.done ? "bg-emerald-500 text-white" : "bg-canari-blue-soft text-canari-blue"}`}>{step.done ? "✓" : step.step}</span>
                      <div className="min-w-0">
                        <div className="text-sm font-black text-ink">{step.title}</div>
                        <p className="mt-0.5 text-xs leading-5 text-muted">{step.action}</p>
                      </div>
                    </div>
                  ))}
                </Card>
              </Section>
            </>
          )}

          {/* ── Career Gap ── */}
          {kind === "gap" && c && (
            <>
              <StatsRow career={c} />
              <Section title={t("career.priorities")}>
                {c.gap.length ? (
                  <ul className="space-y-2.5">
                    {c.gap.map((g, i) => (
                      <li key={g}><Card className="flex items-start gap-3 !p-4">
                        <span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-canari text-xs font-black text-ink">{i + 1}</span>
                        <span className="text-sm font-bold leading-6 text-ink">{g}</span>
                      </Card></li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState title={t("career.noGap")} />
                )}
              </Section>
            </>
          )}

          {/* ── Readiness ── */}
          {kind === "readiness" && c && (
            <>
              <Card className="mt-5 flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
                <ScoreRing score={c.readiness} size="lg" />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-muted">{t("career.readiness")}</div>
                  <p className="mt-1 text-base font-black leading-6 text-ink">{t(ReadinessMessage(c.readiness))}</p>
                </div>
              </Card>
              <Section title={t("career.os.determines")}>
                <Card className="space-y-4">
                  {Object.entries(c.dimensions).map(([k, v]) => (
                    <Progress key={k} value={v.score} label={t(`career.dim.${k}` as DictKey)} tone={v.score >= 60 ? "green" : "blue"} />
                  ))}
                </Card>
              </Section>
            </>
          )}

          {/* ── Opportunity Radar ── */}
          {kind === "radar" && c && (
            <>
              <Card className="mt-5">
                <div className="text-xs font-bold text-muted">{t("career.radar.goals")}</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {c.goals.length ? c.goals.map((g) => <Badge key={g} tone="blue">{g}</Badge>) : <span className="text-sm text-muted">{t("career.radar.noGoal")}</span>}
                </div>
                {c.targetCity && <div className="mt-3 text-xs text-muted">{t("career.radar.city")} : <b className="text-ink">{c.targetCity}</b></div>}
              </Card>
              <Section title={t("career.radar.top")}>
                {feed.jobs.length ? (
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {[...feed.jobs].sort((a: FeedJob, b: FeedJob) => b.matchPercent - a.matchPercent).slice(0, 4).map((j) => (
                      <li key={`${j.source}:${j.id}`}>
                        <JobCard title={j.title} company={j.company?.name ?? t("career.unknownCompany")} logoUrl={j.company?.logoUrl}
                          meta={[j.location, j.contractType, j.remoteMode]} matchPercent={j.matchPercent} href={`/jobs/${j.id}?source=${j.source}`} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState title={t("career.radar.none")} />
                )}
              </Section>
            </>
          )}

          {/* ── Market intelligence ── */}
          {kind === "market" && (
            feed.jobs.length ? (
              <>
                <div className="mt-5 grid grid-cols-3 gap-3">
                  <StatCard label={t("career.stats.jobs")} value={feed.totalActive || feed.jobs.length} tone="blue" />
                  <StatCard label={t("career.stats.contracts")} value={market.contracts.length} tone="yellow" />
                  <StatCard label={t("career.stats.cities")} value={market.cities.length} tone="slate" />
                </div>
                <p className="mt-2 text-xs text-muted">{t("career.market.sample", { n: feed.jobs.length })}</p>
                <div className="mt-2 grid gap-4 sm:grid-cols-2">
                  <Section title={t("career.market.topContracts")}><Card><Bars rows={market.contracts} /></Card></Section>
                  <Section title={t("career.market.topCities")}><Card><Bars rows={market.cities} /></Card></Section>
                </div>
              </>
            ) : (
              <EmptyState className="mt-6" title={t("career.market.noData")} />
            )
          )}

          {/* ── Campus ── */}
          {kind === "campus" && (
            <div className="mt-6 space-y-3">
              <DashboardCard accent="yellow" title={t("career.campus.card1")} description={t("career.campus.card1d")} href="/jobs?q=stage"
                icon={<svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18" /></svg>} />
              <DashboardCard title={t("career.campus.card2")} description={t("career.campus.card2d")} href="/talent/cvs"
                icon={<svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></svg>} />
              <DashboardCard title={t("career.campus.card3")} description={t("career.campus.card3d")} href="/career-gps"
                icon={<svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><path d="m12 12 5-5" /></svg>} />
              <p className="px-1 text-xs text-muted">{t("career.campus.note")}</p>
            </div>
          )}

          {comingSoon && <EmptyState className="mt-6" title={t("career.comingSoon.title")} body={t("career.comingSoon.body")} />}

          <CTASection title={t("career.cta.title")} primary={{ label: t(key("cta")), href: cta.primary }} secondary={{ label: t(key("secondary")), href: cta.secondary }} />
        </>
      )}
    </AppShell>
  );
}
