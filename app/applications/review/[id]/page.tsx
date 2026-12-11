"use client";

import { useEffect, useState, useRef } from "react";
import { getSupabaseClient } from "@/lib/supabase";
import { useParams, useRouter } from "next/navigation";

type Review = {
  application: { id: string; status: string; letterText: string | null; tailoredCvText: string | null };
  job: { title: string; company: string; location: string | null };
  channel: string;
  recipient: string | null;
  subject: string;
};

export default function ApplicationReviewPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<Review | null>(null);
  const [letter, setLetter] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [owner, setOwner] = useState<string|null>(null);
  const [result, setResult] = useState<"submitted"|"pendingProof"|null>(null);
  const generation=useRef(0);
  const inFlight=useRef(false);
  const nativeUncertain=useRef(false);
  const preview=useRef<(()=>void)|null>(null);
  const previewAttempt=useRef(0);
  const [nativeAvailable,setNativeAvailable]=useState(false);
  useEffect(()=>{setNativeAvailable(Boolean((window as unknown as {joblyNativeJobs?:unknown}).joblyNativeJobs));},[]);

  useEffect(() => {
    const epoch=++generation.current;
    const controller=new AbortController();
    const client=getSupabaseClient();
    let expected:string|null=null;
    const clear=()=>{preview.current?.();generation.current++;controller.abort();setOwner(null);setData(null);setLetter("");setLoading(false);setSending(false);setResult(null);setError("Session modifiée. Revenez aux offres.");};
    const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"||(expected&&session?.user.id!==expected))clear();});
    window.addEventListener("jobly:device-session-revoked",clear);
    const hide=()=>{previewAttempt.current++;preview.current?.();};window.addEventListener("pagehide",hide);
    nativeUncertain.current=false;setData(null);setLetter("");setOwner(null);setResult(null);setError("");setLoading(true);setSending(false);
    void (async()=>{
      try{
        if(!/^[A-Za-z0-9_-]{1,160}$/.test(params.id))throw Error("Candidature invalide.");
        const {data:{session}}=await client.auth.getSession();
        if(generation.current!==epoch)return;
        if(!session)throw Error("Session requise.");
        expected=session.user.id;
        const r=await fetch("/api/applications/"+encodeURIComponent(params.id)+"/submit",{signal:controller.signal,cache:"no-store",headers:{Authorization:"Bearer "+session.access_token}});
        const body=await r.json().catch(()=>({}));
        if(!r.ok)throw Error(body.message||"Impossible de charger la préparation.");
        const latest=await client.auth.getSession();
        if(generation.current!==epoch||latest.data.session?.user.id!==expected)return;
        if(body.application?.id!==params.id)throw Error("Candidature incohérente.");
        setOwner(expected);setData(body as Review);setLetter(body.application.letterText||"");
      }catch(e){if(generation.current===epoch)setError(e instanceof Error?e.message:"Impossible de charger la préparation.");}
      finally{if(generation.current===epoch)setLoading(false);}
    })();
    return()=>{preview.current?.();generation.current++;controller.abort();subscription.unsubscribe();window.removeEventListener("jobly:device-session-revoked",clear);window.removeEventListener("pagehide",hide);};
  }, [params.id]);

  const eligible=!!(data&&owner&&data.application.id===params.id&&["PREPARED","USER_REVIEW"].includes(data.application.status)&&data.channel==="EMAIL"&&data.recipient&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.recipient)&&data.application.tailoredCvText?.trim()&&data.application.tailoredCvText.trim()!=="CV non disponible." );
  const validLetter=(value:string)=>value.trim().length>0&&value.length<=30000;
  const ready=eligible&&validLetter(letter)&&!nativeUncertain.current;
  async function openPreview(mode:"overview"|"editor"="overview",verified?:Review){
    const current=verified??data;
    const route="/applications/review/"+params.id;
    const bridge=(window as unknown as {joblyNativeJobs?:{postMessage:(v:string)=>void;onmessage:((e:MessageEvent)=>void)|null}}).joblyNativeJobs;
    if(!bridge||!current||!owner||(!verified&&(sending||result))||current.application.id!==params.id||location.pathname+location.search!==route||mode==="editor"&&nativeUncertain.current)return;
    const epoch=generation.current;const attempt=++previewAttempt.current;const session=await getSupabaseClient().auth.getSession().catch(()=>null);
    if(generation.current!==epoch||previewAttempt.current!==attempt||session?.data.session?.user.id!==owner||location.pathname+location.search!==route)return;
    preview.current?.();
    const nonce=crypto.randomUUID();const clean=(v:string,max:number)=>v.replace(/[\u0000-\u001f\u007f-\u009f]/g," ").slice(0,max);
    const snapshot={id:params.id,title:clean(current.job.title,240),company:clean(current.job.company||"",180),status:clean(current.application.status,32),channel:clean(current.channel,32),hasLetter:!!letter.trim(),hasCv:!!current.application.tailoredCvText?.trim()&&current.application.tailoredCvText.trim()!=="CV non disponible.",hasRecipient:!!current.recipient};
    let timer:number|undefined;
    const close=()=>{window.clearTimeout(timer);try{bridge.postMessage(JSON.stringify({type:"close",owner,nonce}));}catch{}if(bridge.onmessage===receive)bridge.onmessage=null;preview.current=null;};
    let connected=false;
    const receive=async(event:MessageEvent)=>{
      try{
        const v=JSON.parse(String(event.data));
        if(preview.current!==close||v.nonce!==nonce||generation.current!==epoch||previewAttempt.current!==attempt||location.pathname+location.search!==route)return;
        if(v.action==="ready"){connected=true;window.clearTimeout(timer);return;}
        if(v.action==="web"||v.action==="closed"){close();return;}
        if(mode!=="editor"||!connected||!["reviewDraft","reviewConfirm"].includes(v.action)||typeof v.value!=="string"||v.value.length>30000)return;
        const edited=v.value as string;
        const fresh=await getSupabaseClient().auth.getSession();
        if(preview.current!==close||generation.current!==epoch||previewAttempt.current!==attempt||fresh.data.session?.user.id!==owner||location.pathname+location.search!==route)return;
        if(v.action==="reviewConfirm"&&(!eligible||!validLetter(edited)))return;
        close();setLetter(edited);
        if(v.action==="reviewConfirm")await confirmNative(edited);
      }catch{if(preview.current===close)close();}
    };
    const payload=mode==="editor"?{review:snapshot,letter,cv:current.application.tailoredCvText||"",recipient:current.recipient||"",subject:current.subject||"",eligible}:snapshot;
    if(mode==="editor"&&(letter.length>30000||(current.application.tailoredCvText||"").length>120000||(current.recipient||"").length>254||(current.subject||"").length>1000))return;
    preview.current=close;bridge.onmessage=receive;timer=window.setTimeout(close,3000);
    try{bridge.postMessage(JSON.stringify({type:"open",owner,nonce,mode,lang:document.documentElement.lang.split("-")[0],snapshot:payload}));}catch{close();}
  }
  async function confirmNative(edited:string){
    if(!eligible||!validLetter(edited)||!data||!owner||inFlight.current||nativeUncertain.current||result)return;
    inFlight.current=true;const epoch=generation.current,expected=owner,route="/applications/review/"+params.id;
    setSending(true);setError("");let attempted=false;
    const current=async()=>{const {data:{session}}=await getSupabaseClient().auth.getSession();return generation.current===epoch&&session?.user.id===expected&&location.pathname+location.search===route?session:null;};
    const read=async(token:string)=>{const response=await fetch("/api/applications/"+encodeURIComponent(params.id)+"/submit",{cache:"no-store",redirect:"error",headers:{Authorization:"Bearer "+token}});if(!response.ok)return null;const body=await response.json();return body.application?.id===params.id?body as Review:null;};
    try{
      const session=await current();if(!session)return;
      const before=await read(session.access_token);const fresh=await current();if(!fresh)return;
      if(!before||!["PREPARED","USER_REVIEW"].includes(before.application.status)||before.channel!==data.channel||before.recipient!==data.recipient||before.subject!==data.subject||before.application.tailoredCvText!==data.application.tailoredCvText||before.application.letterText!==data.application.letterText){
        if(before){setData(before);setLetter(before.application.letterText||"");}
        setError("La préparation a changé. Relisez la version actuelle avant tout envoi.");return;
      }
      attempted=true;nativeUncertain.current=true;
      const response=await fetch("/api/applications/"+encodeURIComponent(params.id)+"/submit",{method:"POST",redirect:"error",headers:{"Content-Type":"application/json",Authorization:"Bearer "+fresh.access_token},body:JSON.stringify({letterText:edited})});
      const body=await response.json().catch(()=>({}));const afterSession=await current();if(!afterSession)return;
      const after=await read(afterSession.access_token);if(!await current())return;
      if(after)setData(after);
      if(response.ok&&body.submitted===true&&after?.application.status==="SUBMITTED"){
        setResult("submitted");setLetter(after.application.letterText||edited);await openPreview("overview",after);return;
      }
      if(response.status===202&&body.submitted===true){setResult("pendingProof");if(after)await openPreview("overview",after);return;}
      if(after?.application.status==="SUBMITTED"){setResult("submitted");await openPreview("overview",after);return;}
      setError("Envoi non confirmé. Vérifiez le suivi avant toute nouvelle tentative.");
    }catch{if(generation.current===epoch)setError(attempted?"Résultat incertain. Vérifiez le suivi ; aucun nouvel envoi automatique.":"Préparation indisponible. Actualisez avant de confirmer.");}
    finally{inFlight.current=false;if(generation.current===epoch)setSending(false);}
  }
  async function confirm(edited=letter) {
    if (!eligible||!validLetter(edited)||!data||!owner||inFlight.current||result||nativeUncertain.current) return;
    inFlight.current=true;const epoch=generation.current;setSending(true);setError("");
    try{
      const {data:{session}}=await getSupabaseClient().auth.getSession();
      if(generation.current!==epoch||session?.user.id!==owner)return;
      const r=await fetch("/api/applications/"+encodeURIComponent(params.id)+"/submit",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({letterText:edited})});
      const body=await r.json().catch(()=>({}));
      if(generation.current!==epoch)return;
      if(!r.ok||body.submitted!==true)throw Error(body.message||"Envoi non confirmé. Vérifiez le suivi avant de réessayer.");
      setResult(r.status===202||body.pendingProof===true?"pendingProof":"submitted");
    }catch(e){if(generation.current===epoch)setError(e instanceof Error?e.message:"Envoi non confirmé. Vérifiez le suivi.");}
    finally{inFlight.current=false;if(generation.current===epoch)setSending(false);}
  }

  if (loading) return <main className="min-h-[100dvh] grid place-items-center bg-[#F7FAFF] font-bold text-[#17212B]">Préparation de votre candidature…</main>;
  if (error && !data) return <main className="min-h-[100dvh] bg-[#F7FAFF] p-5"><div className="mx-auto mt-12 max-w-2xl rounded-[28px] bg-white p-6 shadow-sm"><h1 className="text-xl font-black">Préparation indisponible</h1><p className="mt-2 text-sm text-slate-600">{error}</p><button onClick={() => router.back()} className="mt-5 rounded-full bg-[#22448B] px-5 py-3 text-sm font-black text-white">Retour</button></div></main>;

  return <main className="min-h-[100dvh] bg-[#F7FAFF] px-4 py-6 text-[#17212B]">
    <div className="mx-auto max-w-2xl">
      <button onClick={() => router.back()} className="mb-4 text-sm font-black text-[#22448B]">← Retour à l'offre</button>
      {nativeAvailable&&data&&owner&&!sending&&!result&&<button type="button" onClick={()=>void openPreview()} className="mb-3 min-h-12 w-full rounded-2xl border border-slate-200 bg-white p-3 text-sm font-bold">Aperçu natif de la candidature</button>}
      {nativeAvailable&&data&&owner&&!sending&&!result&&!nativeUncertain.current&&["PREPARED","USER_REVIEW"].includes(data.application.status)&&<button type="button" onClick={()=>void openPreview("editor")} className="mb-3 min-h-12 w-full rounded-2xl bg-[#22448B] p-3 text-sm font-bold text-white">Relire et modifier sur Android</button>}
      <section className="rounded-[28px] bg-white p-6 shadow-sm">
        <p className="text-[10px] font-black uppercase tracking-[1.8px] text-[#B59A00]">J’IA · traitement de candidature</p>
        <h1 className="mt-2 text-2xl font-black">{result==="submitted"||data?.application.status==="SUBMITTED"?"Candidature envoyée":result==="pendingProof"?"Envoi effectué, preuve en attente":data?.application.status==="SUBMITTING"?"Envoi en cours de traitement":ready?"Relisez votre candidature":"Candidature à vérifier"}</h1>
        <p className="mt-1 text-sm text-slate-500">{data?.job.title} · {data?.job.company}</p>
        <div className="mt-4 space-y-2 rounded-2xl bg-slate-50 p-4 text-xs">
          {data?.recipient && <p><span className="font-black text-slate-400">DESTINATAIRE</span><br/><span className="font-bold text-[#22448B]">{data.recipient}</span></p>}
          {data?.subject && <p><span className="font-black text-slate-400">OBJET</span><br/><span className="font-bold">{data.subject}</span></p>}
        </div>
        <label className="mt-5 block text-xs font-black uppercase tracking-[1.2px] text-slate-400">Lettre de candidature</label>
        <textarea maxLength={30000} disabled={sending||!!result||!["PREPARED","USER_REVIEW"].includes(data?.application.status??"")} value={letter} onChange={e => setLetter(e.target.value)} className="mt-2 min-h-64 w-full rounded-2xl border border-slate-200 p-4 text-sm leading-6 outline-none focus:border-[#FFE135]" />
        <div className="mt-4 rounded-2xl border border-[#FFE135]/60 bg-[#FFFBE0] p-4 text-xs leading-5 text-slate-600"><b className="text-[#17212B]">Pièce jointe :</b> le CV préparé à partir de votre profil Jobly sera envoyé avec le message.</div>
        <details className="mt-4 rounded-2xl border border-slate-200 p-4">
          <summary className="cursor-pointer text-xs font-black">Voir le CV préparé</summary>
          <pre className="mt-3 whitespace-pre-wrap text-xs leading-5 text-slate-600">{data?.application.tailoredCvText || "CV non disponible."}</pre>
        </details>
        {error && <p role="alert" className="mt-4 rounded-2xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
        <p className="mt-4 text-[11px] leading-5 text-slate-500">J’IA prépare. Vous relisez et décidez avant l’envoi. Pour une candidature email, Jobly enverra ensuite le message et le CV via votre connexion Gmail.</p>
        {result?<div role="status" className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm">{result==="pendingProof"?"Gmail a accepté l’envoi. La preuve reste à enregistrer ; ne renvoyez pas cette candidature.":"Envoi confirmé par le serveur."}<button onClick={()=>router.replace("/candidatures")} className="mt-3 block min-h-12 font-bold">Consulter mes candidatures</button></div>:<button disabled={!ready||sending} onClick={() => void confirm()} className="mt-5 w-full rounded-full bg-[#FFE135] px-5 py-3.5 text-sm font-black text-[#2E3F4F] disabled:opacity-50">{sending ? "Envoi en cours…" : "Confirmer et envoyer la candidature"}</button>}
        {!ready&&!result&&<p className="mt-2 text-xs text-slate-600">Vérifiez le statut, le destinataire, la lettre et le CV avant tout envoi.</p>}
      </section>
    </div>
  </main>;
}
