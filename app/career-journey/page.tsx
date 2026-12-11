"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import { getSupabaseClient } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { useAndroidAlphaNavigation } from "@/components/useAndroidAlphaNavigation";
import { useI18n } from "@/lib/i18n";
import { useNativeAlphaTabs } from "@/components/useNativeAlphaTabs";

type Journey = any;

export default function CareerJourneyPage() {
  const router=useRouter();const alpha=useAndroidAlphaNavigation();const {lang}=useI18n();
  const nativeReady=useNativeAlphaTabs(alpha,"talent","/career-journey",lang);
  const autoOpened=useRef<string|null>(null);
  const ownerRef=useRef<string|null>(null);const epochRef=useRef(0);const loadSeq=useRef(0);const busyRef=useRef(false);const preview=useRef<(()=>void)|null>(null);const previewSeq=useRef(0);
  const [owner,setOwner]=useState<string|null>(null);
  const [data, setData] = useState<Journey | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [recovery,setRecovery]=useState<{owner:string;payload:Record<string,unknown>;state:"pending"|"rejected"|"uncertain"}|null>(null);
  const recoveryRef=useRef<Record<string,unknown>|null>(null);
  const [evidenceFor, setEvidenceFor] = useState<string | null>(null);
  const [evidenceTitle, setEvidenceTitle] = useState("");
  const [evidenceDescription, setEvidenceDescription] = useState("");
  const [evidenceMetric, setEvidenceMetric] = useState("");
  const [evidenceValue, setEvidenceValue] = useState("");

  const authHeaders=useCallback(async(expected:string):Promise<Record<string,string>>=>{
    const {data:{session}}=await getSupabaseClient().auth.getSession();
    if(!session||session.user.id!==expected||ownerRef.current!==expected)throw Error("Session modifiée.");
    return {Authorization:"Bearer "+session.access_token};
  },[]);

  const load=useCallback(async()=>{
    const expected=ownerRef.current;if(!expected)return;
    const epoch=epochRef.current;const sequence=++loadSeq.current;
    const active=()=>epochRef.current===epoch&&loadSeq.current===sequence&&ownerRef.current===expected;
    setLoading(true);setMessage("");
    preview.current?.();
    try{
      const headers=await authHeaders(expected);if(!active())return;
      const res=await fetch("/api/career-journey",{headers,cache:"no-store"});
      const json=await res.json();
      if(!res.ok||json.ok!==true)throw Error(json.message||"Impossible de charger Career Journey.");
      await authHeaders(expected);if(active()){setData(json);return json;}
    }catch(e){if(active()){setData(null);setMessage(e instanceof Error?e.message:"Impossible de charger Career Journey.");}}
    finally{if(active())setLoading(false);}
  },[authHeaders]);

  useEffect(()=>{
    let live=true;const client=getSupabaseClient();
    const clear=()=>{recoveryRef.current=null;setRecovery(null);epochRef.current++;loadSeq.current++;previewSeq.current++;preview.current?.();ownerRef.current=null;setOwner(null);setData(null);setLoading(false);setBusy(false);setMessage("");setEvidenceFor(null);setEvidenceTitle("");setEvidenceDescription("");setEvidenceMetric("");setEvidenceValue("");};
    const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"||(ownerRef.current&&session?.user.id!==ownerRef.current)){clear();router.replace("/");}});
    const revoke=()=>{clear();router.replace("/");};
    window.addEventListener("jobly:device-session-revoked",revoke);
    const hide=()=>{previewSeq.current++;preview.current?.();autoOpened.current=null;};window.addEventListener("pagehide",hide);
    const offline=()=>{hide();loadSeq.current++;setData(null);setLoading(false);};const online=()=>{if(ownerRef.current)void load();};window.addEventListener("offline",offline);window.addEventListener("online",online);
    const epoch=epochRef.current;
    void client.auth.getSession().then(({data})=>{if(!live||epochRef.current!==epoch)return;if(!data.session){clear();router.replace("/");return;}ownerRef.current=data.session.user.id;setOwner(data.session.user.id);void load();}).catch(()=>{if(live&&epochRef.current===epoch){clear();setMessage("Session indisponible.");}});
    return()=>{live=false;recoveryRef.current=null;epochRef.current++;loadSeq.current++;previewSeq.current++;preview.current?.();ownerRef.current=null;subscription.unsubscribe();window.removeEventListener("jobly:device-session-revoked",revoke);window.removeEventListener("pagehide",hide);window.removeEventListener("offline",offline);window.removeEventListener("online",online);};
  },[router,load]);

  async function post(body:Record<string,unknown>,recover=false){
    const expected=ownerRef.current;if(!expected||busyRef.current||!data||(recoveryRef.current&&recoveryRef.current!==body))return false;
    const epoch=epochRef.current;const active=()=>epochRef.current===epoch&&ownerRef.current===expected;
    busyRef.current=true;setBusy(true);setMessage("");
    let dispatched=false;let rejected=false;
    if(recover){recoveryRef.current=body;setRecovery({owner:expected,payload:body,state:"pending"});}
    try{
      const headers=await authHeaders(expected);if(!active())return false;
      dispatched=true;
      const res=await fetch("/api/career-journey",{method:"POST",headers:{"Content-Type":"application/json",...headers},body:JSON.stringify(body)});
      const json=await res.json();
      if(!res.ok||json.ok!==true){rejected=[400,401,403,404,409,422,429].includes(res.status);throw Error(json.message||"Action impossible.");}
      await authHeaders(expected);if(!active())return false;
      const readback=await load();if(!active())return false;
      if(recover){
        const byId=(rows:unknown,row: any)=>Array.isArray(rows)&&typeof row?.id==="string"?rows.find((v:any)=>v.id===row.id):null;
        let exact=false;
        if(readback?.ok===true){
          switch(body.action){
            case "CREATE_GOAL":{const row=byId(readback.goals,json.goal);exact=!!row&&row.title===body.title;break;}
            case "CREATE_MISSION":{const row=byId(readback.missions,json.mission);exact=!!row&&row.title===body.title&&row.objective===body.objective;break;}
            case "UPDATE_MISSION":{const row=byId(readback.missions,json.mission);exact=!!row&&row.id===body.missionId&&row.status===json.mission.status;break;}
            case "ADD_EVIDENCE":{const row=byId(readback.evidence,json.evidence);exact=!!row&&row.id===body.requestId&&row.missionId===body.missionId&&row.title===body.title&&row.verified===false;break;}
            case "CREATE_REVIEW":exact=!!byId(readback.reviews,json.review);break;
            case "REVIEW_FREQUENCY":exact=readback.journey?.reviewFrequency===body.reviewFrequency;break;
            case "REASSESS":case "RECOMMEND":exact=!!readback.journey&&Array.isArray(json.recommendations)&&Array.isArray(readback.recommendations)&&json.recommendations.every((row:any)=>typeof row?.id==="string"&&!!byId(readback.recommendations,row));break;
            default:exact=typeof body.consentFollowUp==="boolean"&&readback.journey?.consentFollowUp===body.consentFollowUp;
          }
        }
        if(!exact)throw Error("Lecture de confirmation non concordante.");
        recoveryRef.current=null;setRecovery(null);
      }
      setMessage("Action confirmée par le serveur.");return true;
    }catch(e){if(active()){
      if(recover){const uncertain=dispatched&&!rejected;setRecovery({owner:expected,payload:body,state:uncertain?"uncertain":"rejected"});}
      setMessage(dispatched&&!rejected?"Résultat non confirmé. Vérifiez le parcours avant toute nouvelle action.":e instanceof Error?e.message:"Action impossible.");
    }return false;}
    finally{busyRef.current=false;if(active())setBusy(false);}
  }

  async function openNativeJourney(){
    const expected=ownerRef.current;const route="/career-journey";
    const bridge=(window as unknown as {joblyNativeJobs?:{postMessage:(v:string)=>void;onmessage:((e:MessageEvent)=>void)|null}}).joblyNativeJobs;
    if(!alpha||!bridge||!expected||!navigator.onLine||preview.current||location.pathname+location.search!==route||location.hash)return;
    const state=busy||loading?"loading":recovery?"recovery":data?.journey?"ready":"error";
    const record=data??{};const journey=record.journey??{};
    const epoch=epochRef.current;const attempt=++previewSeq.current;
    const active=()=>epochRef.current===epoch&&previewSeq.current===attempt&&ownerRef.current===expected&&navigator.onLine&&location.pathname+location.search===route&&!location.hash;
    try{await authHeaders(expected);}catch{return;}if(!active())return;
    preview.current?.();
    const count=(v:unknown)=>Array.isArray(v)&&v.length<=10000?v.length:null;
    const readiness=record.journey?.latestReadiness;
    const snapshot={readiness:typeof readiness==="number"&&Number.isInteger(readiness)&&readiness>=0&&readiness<=100?readiness:null,gaps:count(journey.latestSnapshot?.gaps),missions:count(record.missions),goals:count(record.goals),followUp:typeof journey.consentFollowUp==="boolean"?journey.consentFollowUp:null,nextAction:typeof journey.latestSnapshot?.nextBestAction==="string"?journey.latestSnapshot.nextBestAction.replace(/[\u0000-\u001f\u007f-\u009f]/g," ").slice(0,1000):null};
    const clean=(v:unknown,max:number)=>typeof v==="string"?v.replace(/[\u0000-\u001f\u007f-\u009f]/g," ").trim().slice(0,max):null;
    const validId=(v:unknown):v is string=>typeof v==="string"&&/^[A-Za-z0-9_-]{1,160}$/.test(v);
    const sourceMissions=Array.isArray(record.missions)?record.missions:[];
    const sourceGoals=Array.isArray(record.goals)?record.goals:[];
    const missionRows=sourceMissions.filter((m:any)=>m&&validId(m.id)&&clean(m.title,240)&&typeof m.status==="string"&&/^[A-Z_]{1,32}$/.test(m.status)).slice(0,20).map((m:any)=>({id:m.id,title:clean(m.title,240),objective:clean(m.objective,600),status:m.status,progress:typeof m.progressPercent==="number"&&Number.isInteger(m.progressPercent)&&m.progressPercent>=0&&m.progressPercent<=100?m.progressPercent:null}));
    const goalRows=sourceGoals.filter((g:any)=>g&&validId(g.id)&&clean(g.title,240)).slice(0,20).map((g:any)=>({id:g.id,title:clean(g.title,240),description:clean(g.description,600)}));
    const frequencies=["OFF","WEEKLY","MONTHLY"];
    const reviewFrequency=frequencies.includes(journey.reviewFrequency)?journey.reviewFrequency:null;
    const canPeriodicReview=typeof record.entitlements?.canPeriodicReview==="boolean"?record.entitlements.canPeriodicReview:null;
    const sourceRecommendations=Array.isArray(record.recommendations)?record.recommendations:[];
    const sourceReviews=Array.isArray(record.reviews)?record.reviews:[];
    const recommendationRows=sourceRecommendations.filter((r:any)=>r&&validId(r.id)&&clean(r.title,240)).slice(0,10).map((r:any)=>({id:r.id,title:clean(r.title,240),rationale:clean(r.rationale,1000),type:clean(r.type,40),alternatives:Array.isArray(r.alternatives)?r.alternatives.map((v:any)=>clean(typeof v==="string"?v:v?.label,240)).filter(Boolean).slice(0,3):[]}));
    const day=(v:unknown)=>typeof v==="string"&&Number.isFinite(Date.parse(v))?new Date(v).toISOString().slice(0,10):null;
    const reviewCount=(v:unknown)=>typeof v==="number"&&Number.isInteger(v)&&v>=0&&v<=10000?v:null;
    const reviewRows=sourceReviews.filter((r:any)=>r&&validId(r.id)&&clean(r.summary,1000)).slice(0,5).map((r:any)=>({id:r.id,summary:clean(r.summary,1000),frequency:frequencies.includes(r.frequency)?r.frequency:null,periodStart:day(r.periodStart),periodEnd:day(r.periodEnd),completed:reviewCount(r.completedMissions),pending:reviewCount(r.pendingMissions)}));
    const sourceEvidence=Array.isArray(record.evidence)?record.evidence:[];
    const sourceScenarios=Array.isArray(record.scenarios)?record.scenarios:[];
    const evidenceRows=sourceEvidence.filter((e:any)=>e&&validId(e.id)&&clean(e.title,240)).slice(0,50).map((e:any)=>({id:e.id,title:clean(e.title,240),description:clean(e.description,2000),verified:typeof e.verified==="boolean"?e.verified:null,metric:clean(e.metadata?.metric,200),value:typeof e.metadata?.value==="number"&&Number.isFinite(e.metadata.value)&&Math.abs(e.metadata.value)<=1e12?e.metadata.value:null,unit:clean(e.metadata?.unit,30)}));
    const scenarioRows=sourceScenarios.filter((s:any)=>s&&validId(s.id)&&clean(s.title,240)).slice(0,50).map((s:any)=>({id:s.id,title:clean(s.title,240),targetRole:clean(s.targetRole,240)}));
    const missingData=Array.isArray(journey.latestSnapshot?.missingData)?journey.latestSnapshot.missingData.map((v:unknown)=>clean(v,400)).filter(Boolean).slice(0,50):[];
    const management={...snapshot,evidenceRows,scenarioRows,missingData,missionRows,goalRows,recommendationRows,reviewRows,reviewFrequency,canPeriodicReview,partial:evidenceRows.length!==sourceEvidence.length||scenarioRows.length!==sourceScenarios.length||recommendationRows.length!==sourceRecommendations.length||reviewRows.length!==sourceReviews.length||missionRows.length!==sourceMissions.length||goalRows.length!==sourceGoals.length||missionRows.some((m:any)=>m.title?.length===240||m.objective?.length===600)||goalRows.some((g:any)=>g.title?.length===240||g.description?.length===600)};
    const destinations:Record<string,string>={careerOs:"/career-os",careerGps:"/career-gps",careerGap:"/career-gap",careerReadiness:"/readiness",careerRadar:"/opportunity-radar"};
    const expiresAt=Date.now()+120000;
    const nonce=crypto.randomUUID();let timer:number|undefined;let connected=false;
    const close=()=>{window.clearTimeout(timer);try{bridge.postMessage(JSON.stringify({type:"close",owner:expected,nonce}));}catch{}if(bridge.onmessage===receive)bridge.onmessage=null;if(preview.current===close)preview.current=null;};
    const receive=async(event:MessageEvent)=>{try{
      const msg=JSON.parse(String(event.data));if(preview.current!==close||!active()||msg.nonce!==nonce)return;
      if(msg.action!=="journeyMutation"&&msg.value!=="")return;
      if(msg.action==="ready"){connected=true;window.clearTimeout(timer);return;}
      if(msg.action==="web"||msg.action==="closed"){close();return;}
      if(connected&&["refresh","journeyRecoveryDismiss","journeyRecoveryRetry"].includes(msg.action)&&msg.value===""){
        await authHeaders(expected);if(preview.current!==close||!active()||busyRef.current)return;
        if(msg.action==="journeyRecoveryRetry"&&(!recovery||recovery.owner!==expected||recovery.payload.action!=="ADD_EVIDENCE"||typeof recovery.payload.requestId!=="string"||recoveryRef.current!==recovery.payload||!data))return;
        if(msg.action==="journeyRecoveryDismiss"&&(!recovery||recovery.owner!==expected||recovery.state==="pending"))return;
        close();autoOpened.current=null;
        if(msg.action==="journeyRecoveryRetry"){await post(recovery!.payload,true);return;}
        if(msg.action==="journeyRecoveryDismiss"){recoveryRef.current=null;setRecovery(null);}
        await load();return;
      }
      if(state!=="ready"||expiresAt<=Date.now())return;
      if(connected&&msg.action==="journeyMutation"){
        if(typeof msg.value!=="string"||msg.value.length>6000||busyRef.current)return;
        const raw=JSON.parse(msg.value);if(!raw||typeof raw!=="object"||Array.isArray(raw))return;
        const exact=(keys:string[])=>Object.keys(raw).every(k=>keys.includes(k));
        const text=(v:unknown,max:number)=>typeof v==="string"&&v.trim().length>0&&v.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/.test(v);
        const transitions:Record<string,string[]>={ACCEPT:["PROPOSED","DEFERRED"],REFUSE:["PROPOSED","DEFERRED"],DEFER:["PROPOSED","ACCEPTED","IN_PROGRESS"],COMPLETE:["IN_PROGRESS","ACCEPTED"],ABANDON:["ACCEPTED","IN_PROGRESS","DEFERRED"]};
        let payload:Record<string,unknown>|null=null;
        if(raw.action==="CREATE_GOAL"&&exact(["action","title","description"])&&text(raw.title,240)&&typeof raw.description==="string"&&raw.description.length<=2000&&(raw.description===""||text(raw.description,2000)))payload={action:raw.action,title:raw.title.trim(),description:raw.description.trim()};
        if(raw.action==="CREATE_MISSION"&&exact(["action","title","objective"])&&text(raw.title,240)&&text(raw.objective,2000))payload={action:raw.action,title:raw.title.trim(),objective:raw.objective.trim()};
        if(raw.action==="UPDATE_MISSION"&&exact(["action","missionId","missionAction","expectedStatus"])&&typeof raw.missionAction==="string"&&Object.prototype.hasOwnProperty.call(transitions,raw.missionAction)&&missionRows.some((m:any)=>m.id===raw.missionId&&m.status===raw.expectedStatus&&transitions[raw.missionAction].includes(m.status)))payload={action:raw.action,missionId:raw.missionId,missionAction:raw.missionAction,expectedStatus:raw.expectedStatus};
        if(raw.action==="ADD_EVIDENCE"&&exact(["action","missionId","title","description","metric","value","unit"])&&missionRows.some((m:any)=>m.id===raw.missionId)&&text(raw.title,240)&&[["description",2000],["metric",200],["unit",30]].every(([key,max])=>typeof raw[key as string]==="string"&&(raw[key as string]===""||text(raw[key as string],max as number)))&&(raw.value===null||typeof raw.value==="number"&&Number.isFinite(raw.value)&&Math.abs(raw.value)<=1e12)&&((raw.value===null&&!raw.unit.trim())||raw.metric.trim()))payload={action:"ADD_EVIDENCE",requestId:crypto.randomUUID(),missionId:raw.missionId,title:raw.title.trim(),description:raw.description.trim(),metric:raw.metric.trim(),value:raw.value,unit:raw.unit.trim(),acceptedByUser:true};
        if((raw.action==="REASSESS"||raw.action==="RECOMMEND")&&exact(["action"]))payload={action:raw.action};
        if(raw.action==="CREATE_REVIEW"&&exact(["action"])&&canPeriodicReview===true&&snapshot.followUp===true&&["WEEKLY","MONTHLY"].includes(reviewFrequency))payload={action:"CREATE_REVIEW",expectedFrequency:reviewFrequency};
        if(raw.action==="REVIEW_FREQUENCY"&&exact(["action","reviewFrequency"])&&canPeriodicReview===true&&snapshot.followUp===true&&reviewFrequency!==null&&frequencies.includes(raw.reviewFrequency)&&raw.reviewFrequency!==reviewFrequency)payload={action:"REVIEW_FREQUENCY",reviewFrequency:raw.reviewFrequency,expectedFrequency:reviewFrequency};
        if(raw.action==="FOLLOW_UP"&&exact(["action","consentFollowUp"])&&typeof raw.consentFollowUp==="boolean"&&typeof snapshot.followUp==="boolean"&&raw.consentFollowUp!==snapshot.followUp)payload={consentFollowUp:raw.consentFollowUp};
        if(!payload)return;
        await authHeaders(expected);if(preview.current!==close||!active()||busyRef.current)return;
        close();autoOpened.current=null;await post(payload,true);return;
      }
      if(!connected||typeof msg.action!=="string"||!Object.prototype.hasOwnProperty.call(destinations,msg.action))return;
      await authHeaders(expected);if(preview.current!==close||!active())return;
      close();router.push(destinations[msg.action]);
    }catch{if(preview.current===close)close();}};
    preview.current=close;bridge.onmessage=receive;timer=window.setTimeout(close,3000);
    const payload=state==="ready"?management:state==="recovery"?{state,recoveryState:recovery!.state,canRetryEvidence:!!data&&recovery!.payload.action==="ADD_EVIDENCE"&&typeof recovery!.payload.requestId==="string"}:{state};
    try{bridge.postMessage(JSON.stringify({type:"open",owner:expected,nonce,lang,snapshot:payload,expiresAt}));}catch{close();}
  }

  useEffect(()=>{
    if(!nativeReady||!owner||!navigator.onLine)return;
    const key=owner+":"+lang+":"+(busy||loading?"loading":recovery?"recovery":"ready") + ":"+loadSeq.current;
    const timer=window.setTimeout(()=>{if(autoOpened.current===key||preview.current)return;autoOpened.current=key;void openNativeJourney();},150);
    return()=>{window.clearTimeout(timer);previewSeq.current++;preview.current?.();};
  },[nativeReady,owner,lang,loading,busy,data,recovery]);

  function recoveryPanel(){
    if(!recovery||recovery.owner!==owner||!owner)return null;
    const p=recovery.payload;const evidence=p.action==="ADD_EVIDENCE"&&typeof p.requestId==="string";
    return <section role="status" className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-slate-900"><h2 className="font-semibold">Action native à rapprocher</h2><p className="mt-2 text-sm">{recovery.state==="pending"?"Enregistrement en cours.":recovery.state==="uncertain"?"Résultat incertain : vérifiez les données serveur. Aucun renvoi automatique.":"Action refusée ou non transmise. La saisie reste disponible dans cette session."}</p>{typeof p.title==="string"&&<p className="mt-2 font-medium break-words">{p.title}</p>}{typeof (p.description??p.objective)==="string"&&<p className="whitespace-pre-wrap break-words text-sm">{String(p.description??p.objective)}</p>}{typeof p.metric==="string"&&p.metric&&<p className="text-sm">{p.metric} : {String(p.value??"—")} {String(p.unit??"")}</p>}<div className="mt-3 flex flex-wrap gap-2">{evidence&&recovery.state!=="pending"&&data&&<button disabled={busy} onClick={()=>void post(p,true)} className="min-h-12 rounded-xl border px-3 font-semibold">Renvoyer la même déclaration</button>}<button disabled={busy} onClick={()=>void load()} className="min-h-12 rounded-xl border px-3">Actualiser le parcours</button><button disabled={busy} onClick={()=>{recoveryRef.current=null;setRecovery(null);}} className="min-h-12 rounded-xl border px-3">Fermer après vérification</button></div></section>;
  }

  if (loading) return <main className="min-h-screen p-8"><p>J’IA prépare ton Career Journey…</p></main>;

  if(!owner||!data)return <main className="min-h-screen p-8"><p role="alert">{message||"Career Journey indisponible."}</p>{recoveryPanel()}{owner&&<button onClick={()=>void load()} className="mt-4 rounded-xl border p-3">Réessayer</button>}</main>;
  const journey = data?.journey;
  const snapshot = journey?.latestSnapshot || {};
  return (
    <main className="min-h-screen bg-white px-4 py-8 text-slate-900 md:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
          <p className="text-sm font-medium text-slate-500">J’IA · Career Journey</p>
          <h1 className="mt-1 text-3xl font-semibold">Votre carrière, suivie dans le temps.</h1>
          <p className="mt-2 max-w-3xl text-slate-600">J’IA relie objectif, écarts, actions, preuves facultatives et réévaluation. Vous acceptez, refusez ou modifiez chaque proposition.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            {alpha&&<button disabled={busy||!!recovery} onClick={()=>void openNativeJourney()} className="rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold">Aperçu Android natif</button>}
            <button disabled={busy} onClick={() => post({ action: "REASSESS" })} className="rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Réévaluer avec J’IA</button>
            <button disabled={busy} onClick={() => post({ consentFollowUp: !journey?.consentFollowUp })} className="rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold">{journey?.consentFollowUp ? "Suivi activé" : "Activer le suivi"}</button>
          </div>
          {message && <p className="mt-3 text-sm text-slate-600">{message}</p>}
          {recoveryPanel()}
        </header>

        <section className="grid gap-4 md:grid-cols-4">
          <Stat title="Préparation" value={journey?.latestReadiness ?? "—"} suffix={journey?.latestReadiness == null ? "" : "/100"} />
          <Stat title="Écarts" value={Array.isArray(snapshot?.gaps)?snapshot.gaps.length:"—"} />
          <Stat title="Missions" value={Array.isArray(data?.missions)?data.missions.length:"—"} />
          <Stat title="Objectifs" value={Array.isArray(data?.goals)?data.goals.length:"—"} />
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <Panel title="Prochaine priorité">
            <p className="text-lg font-medium">{snapshot?.nextBestAction || "Complète ton objectif professionnel pour commencer."}</p>
            {snapshot?.missingData?.length > 0 && <p className="mt-3 text-sm text-slate-500">Données manquantes : {snapshot.missingData.join(", ")}.</p>}
          </Panel>
          <Panel title="Recommandations">
            <div className="space-y-3">
              {(data?.recommendations || []).slice(0, 4).map((r: any) => (
                <div key={r.id} className="rounded-2xl border border-slate-200 p-4">
                  <p className="font-semibold">{r.title}</p>
                  <p className="mt-1 text-sm text-slate-600">{r.rationale}</p>
                  <p className="mt-2 text-xs font-medium uppercase tracking-wide text-slate-400">{r.type === "LEARN" ? "Formation / apprentissage" : r.type}</p>
                  {r.type === "LEARN" && Array.isArray(r.alternatives) && r.alternatives.length > 0 && (
                    <div className="mt-3 space-y-1 text-xs text-slate-500">
                      {r.alternatives.slice(0, 3).map((option: any, index: number) => (
                        <p key={index}>• {typeof option === "string" ? option : option.label}</p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {!data?.recommendations?.length && <p className="text-sm text-slate-500">Aucune recommandation enregistrée.</p>}
            </div>
          </Panel>
        </section>

        <Panel title="Missions">
          <div className="grid gap-3 md:grid-cols-2">
            {(data?.missions || []).map((m: any) => (
              <div key={m.id} className="rounded-2xl border border-slate-200 p-4">
                <div className="flex items-start justify-between gap-3"><h3 className="font-semibold">{m.title}</h3><span className="text-xs text-slate-400">{m.status}</span></div>
                <p className="mt-2 text-sm text-slate-600">{m.objective}</p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-slate-900" style={{ width: `${m.progressPercent || 0}%` }} /></div>
                <button disabled={busy} onClick={() => { setEvidenceFor(m.id); setEvidenceTitle(""); setEvidenceDescription(""); setEvidenceMetric(""); setEvidenceValue(""); }} className="mt-3 rounded-full border border-slate-300 px-3 py-1.5 text-xs font-semibold">Ajouter une preuve terrain</button>
                {evidenceFor === m.id && <div className="mt-3 space-y-2 rounded-2xl bg-slate-50 p-3">
                  <input value={evidenceTitle} onChange={e => setEvidenceTitle(e.target.value)} placeholder="Ex. Résultat terrain / challenge géré" className="w-full rounded-xl border border-slate-200 bg-white p-2 text-sm" />
                  <textarea value={evidenceDescription} onChange={e => setEvidenceDescription(e.target.value)} placeholder="Ce qui a réellement été réalisé…" className="w-full rounded-xl border border-slate-200 bg-white p-2 text-sm" />
                  <div className="grid grid-cols-2 gap-2"><input value={evidenceMetric} onChange={e => setEvidenceMetric(e.target.value)} placeholder="Métrique (ex. CA)" className="rounded-xl border border-slate-200 bg-white p-2 text-sm" /><input value={evidenceValue} onChange={e => setEvidenceValue(e.target.value)} placeholder="Valeur" inputMode="decimal" className="rounded-xl border border-slate-200 bg-white p-2 text-sm" /></div>
                  <div className="flex gap-2"><button disabled={busy || !evidenceTitle.trim()} onClick={async () => { const saved=await post({ action: "ADD_EVIDENCE", missionId: m.id, title: evidenceTitle, description: evidenceDescription, type: "DOCUMENT", terrainKind: "PHOTO_OR_TERRAIN", metric: evidenceMetric, value: evidenceValue ? Number(evidenceValue) : undefined, acceptedByUser: true }); if(saved)setEvidenceFor(null); }} className="rounded-full bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">Enregistrer</button><button onClick={() => setEvidenceFor(null)} className="rounded-full border border-slate-300 px-3 py-1.5 text-xs">Annuler</button></div>
                </div>}
              </div>
            ))}
            {!data?.missions?.length && <p className="text-sm text-slate-500">J’IA pourra proposer une mission après identification d’un écart concret.</p>}
          </div>
        </Panel>

        <Panel title="Preuves de terrain et matière carrière">
          <div className="grid gap-3 md:grid-cols-2">
            {(data?.evidence || []).slice(0, 10).map((e: any) => <div key={e.id} className="rounded-2xl border border-slate-200 p-4"><div className="flex justify-between gap-3"><p className="font-semibold">{e.title}</p><span className="text-xs text-slate-400">{e.verified ? "Vérifiée" : "À vérifier"}</span></div><p className="mt-1 text-sm text-slate-600">{e.description || "Preuve capturée dans Career Journey."}</p>{e.metadata?.metric && <p className="mt-2 text-xs font-medium text-slate-500">{e.metadata.metric} : {e.metadata.value ?? "—"} {e.metadata.unit || ""}</p>}</div>)}
            {!data?.evidence?.length && <p className="text-sm text-slate-500">Chaque mission peut produire une preuve : photo terrain, résultat, document, cas concret ou challenge géré.</p>}
          </div>
        </Panel>

        <Panel title="Parcours alternatifs">
          <div className="grid gap-3 md:grid-cols-3">
            {(data?.scenarios || []).map((s: any) => <div key={s.id} className="rounded-2xl border border-slate-200 p-4"><p className="font-semibold">{s.title}</p><p className="mt-1 text-sm text-slate-600">{s.targetRole}</p></div>)}
            {!data?.scenarios?.length && <p className="text-sm text-slate-500">Les scénarios restent exploratoires : aucune trajectoire n’est imposée.</p>}
          </div>
        </Panel>
      </div>
    </main>
  );
}

function Stat({ title, value, suffix = "" }: { title: string; value: any; suffix?: string }) {
  return <div className="rounded-3xl border border-slate-200 p-5"><p className="text-sm text-slate-500">{title}</p><p className="mt-2 text-3xl font-semibold">{value}<span className="text-sm font-normal text-slate-400">{suffix}</span></p></div>;
}
function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-lg font-semibold">{title}</h2>{children}</section>;
}
