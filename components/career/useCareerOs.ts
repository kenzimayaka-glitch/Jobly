"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import { useI18n } from "@/lib/i18n";

export type CareerOsData = {
  goals: string[];
  targetCity: string;
  yearsExperience: number;
  currentLevel: number;
  currentLevelLabel: string;
  targetLevel: number;
  targetLevelLabel: string;
  readiness: number;
  dimensions: Record<string, { score: number; weight: number; evidence: string[] }>;
  criteria: string[];
  gap: string[];
  nextBestAction: string;
  roadmap: { step: number; title: string; done: boolean; action: string }[];
  publicDiscoverable: boolean;
  profileCompleteness: { skills: number; experiences: number; education: number };
};

export type LoadStatus = "loading" | "ready" | "error";

/** Charge /api/career-os dans la langue courante ; redirige vers l’accueil sans session. */
export function useCareerOs() {
  const router = useRouter();
  const { lang } = useI18n();
  const [data, setData] = useState<CareerOsData | null>(null);
  const [status, setStatus] = useState<LoadStatus>("loading");

  const [owner,setOwner]=useState<string|null>(null);
  const ownerRef=useRef<string|null>(null);
  const generation=useRef(0);
  const revoked=useRef(false);
  const sequence=useRef(0);
  const load=useCallback(async()=>{
    if(revoked.current)return;
    const epoch=generation.current;const seq=++sequence.current;
    const active=()=>generation.current===epoch&&sequence.current===seq;
    setStatus("loading");setData(null);
    try{
      const client=getSupabaseClient();
      const {data:{session}}=await client.auth.getSession();
      if(!active())return;
      if(!session){ownerRef.current=null;setOwner(null);setStatus("error");router.replace("/");return;}
      if(ownerRef.current&&ownerRef.current!==session.user.id){ownerRef.current=null;setOwner(null);setStatus("error");router.replace("/");return;}
      const expected=session.user.id;ownerRef.current=expected;setOwner(expected);
      const res=await fetch("/api/career-os?lang="+encodeURIComponent(lang),{cache:"no-store",headers:{Authorization:"Bearer "+session.access_token}});
      if(!res.ok)throw Error("load");
      const body=await res.json();
      const fresh=await client.auth.getSession();
      if(!active())return;
      if(fresh.data.session?.user.id!==expected||ownerRef.current!==expected){ownerRef.current=null;setOwner(null);setData(null);setStatus("error");return;}
      setData(body);setStatus("ready");
    }catch{if(active()){setData(null);setStatus("error");}}
  },[router,lang]);

  useEffect(()=>{
    const client=getSupabaseClient();let live=true;
    const clear=()=>{if(!live)return;revoked.current=true;generation.current++;sequence.current++;ownerRef.current=null;setOwner(null);setData(null);setStatus("error");router.replace("/");};
    const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"||(ownerRef.current&&session?.user.id!==ownerRef.current))clear();});
    window.addEventListener("jobly:device-session-revoked",clear);
    void load();
    return()=>{live=false;generation.current++;sequence.current++;ownerRef.current=null;subscription.unsubscribe();window.removeEventListener("jobly:device-session-revoked",clear);};
  },[load,router]);
  return {data,setData,status,reload:load,owner};

}

export type FeedJob = {
  source: "discovery" | "recruiter";
  id: string;
  title: string;
  location: string | null;
  contractType: string | null;
  remoteMode: string | null;
  company: { name: string; logoUrl: string | null } | null;
  matchPercent: number;
  matchBreakdown?: unknown;
  deadlineExpired?: boolean;
  platformExpired?: boolean;
  expirationAt?: string|null;
  deadline?: string|null;
};

/** Échantillon des offres du flux (mêmes données que /jobs) pour Radar et Marché. */
export function useJobsSample(limit = 40) {
  const router = useRouter();
  const [jobs, setJobs] = useState<FeedJob[]>([]);
  const [totalActive, setTotalActive] = useState(0);
  const [status, setStatus] = useState<LoadStatus>("loading");

  const [owner,setOwner]=useState<string|null>(null);
  const [receivedAt,setReceivedAt]=useState<number|null>(null);
  const ownerRef=useRef<string|null>(null);
  const generation=useRef(0);
  const seq=useRef(0);
  const revoked=useRef(false);
  const load=useCallback(async()=>{
    if(revoked.current)return;
    const epoch=generation.current;const request=++seq.current;
    const active=()=>generation.current===epoch&&seq.current===request;
    setStatus("loading");setJobs([]);setTotalActive(0);setReceivedAt(null);
    try{
      const client=getSupabaseClient();
      const {data:{session}}=await client.auth.getSession();
      if(!active())return;
      if(!session||(ownerRef.current&&ownerRef.current!==session.user.id)){setOwner(null);ownerRef.current=null;setStatus("error");router.replace("/");return;}
      const expected=session.user.id;ownerRef.current=expected;setOwner(expected);
      const requestedAt=Date.now();
      const res=await fetch("/api/jobs?limit="+encodeURIComponent(String(limit)),{cache:"no-store",headers:{Authorization:"Bearer "+session.access_token}});
      if(!res.ok)throw Error("load");
      const body=await res.json();
      const fresh=await client.auth.getSession();
      if(!active())return;
      if(fresh.data.session?.user.id!==expected||ownerRef.current!==expected){setOwner(null);ownerRef.current=null;setStatus("error");return;}
      setJobs(Array.isArray(body.jobs)?body.jobs:[]);
      setTotalActive(Number(body.totalAvailable??body.totalActive??body.count??0));
      setReceivedAt(requestedAt);setStatus("ready");
    }catch{if(active()){setJobs([]);setTotalActive(0);setReceivedAt(null);setStatus("error");}}
  },[router,limit]);
  useEffect(()=>{
    const client=getSupabaseClient();let live=true;
    const clear=()=>{if(!live)return;revoked.current=true;generation.current++;seq.current++;ownerRef.current=null;setOwner(null);setJobs([]);setTotalActive(0);setReceivedAt(null);setStatus("error");router.replace("/");};
    const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"||(ownerRef.current&&session?.user.id!==ownerRef.current))clear();});
    window.addEventListener("jobly:device-session-revoked",clear);
    void load();
    return()=>{live=false;generation.current++;seq.current++;ownerRef.current=null;subscription.unsubscribe();window.removeEventListener("jobly:device-session-revoked",clear);};
  },[load,router]);
  return {jobs,totalActive,status,reload:load,owner,receivedAt};
}
