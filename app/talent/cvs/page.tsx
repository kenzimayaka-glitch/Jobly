"use client";

import { ChangeEvent, useEffect, useMemo, useState, useRef } from "react";
import { getSupabaseClient } from "../../../lib/supabase";
import { useRouter } from "next/navigation";
import PageHeader from "../../../components/PageHeader";
import BottomNav, { TALENT_NAV } from "../../../components/BottomNav";
import TalentBackground from "../../../components/TalentBackground";
import { PremiumDiamond } from "../../../components/ui/PremiumDiamond";
import JoblyToast from "../../../components/JoblyToast";
import {useAndroidAlphaNavigation} from "../../../components/useAndroidAlphaNavigation";
import {createCvImportTransfer} from "../../../components/native-android-cv-import";

type CV = {
  id: string; name: string; source: string; fullName: string; headline: string; email: string; phone: string;
  summary: string; skills: string; experience: string; education: string;
  activities: string[]; interests: string[]; references: string[]; referencesVisible: boolean;
  languages: string[]; achievements: string[]; atsKeywords: string[];
  ats: number; createdAt: string;
};
// Legacy unscoped CV drafts are deliberately never read or reassigned to another account.
const CV_TEMPLATES = [
  { id: "classic", name: "Jobly Classic", access: "FREE", description: "Sobre, lisible et ATS-friendly." },
  { id: "modern", name: "Jobly Modern", access: "FREE", description: "Équilibre visuel et impact professionnel." },
  { id: "executive", name: "Jobly Executive", access: "PREMIUM", description: "Hiérarchie premium pour profils expérimentés." },
  { id: "impact", name: "Jobly Impact", access: "PREMIUM", description: "Mise en avant des réalisations et résultats." },
  { id: "minimal", name: "Jobly Minimal", access: "PREMIUM", description: "Élégant, dense et très lisible." },
] as const;
const empty: CV = { id: "", name: "Mon CV Jobly", source: "Créé dans Jobly", fullName: "", headline: "", email: "", phone: "", summary: "", skills: "", experience: "", education: "", activities: [], interests: [], references: [], referencesVisible: false, languages: [], achievements: [], atsKeywords: [], ats: 0, createdAt: "" };

function score(c: CV) {
  let n = 0;
  if (c.fullName.trim()) n += 15;
  if (c.headline.trim()) n += 10;
  if (c.email.trim()) n += 10;
  if (c.phone.trim()) n += 5;
  if (c.summary.trim().length >= 80) n += 15; else if (c.summary.trim()) n += 7;
  if (c.skills.split(",").filter(Boolean).length >= 5) n += 20; else if (c.skills.trim()) n += 10;
  if (c.experience.trim().length >= 120) n += 15; else if (c.experience.trim()) n += 7;
  if (c.education.trim()) n += 10;
  return Math.min(100, n);
}

export default function TalentCVs(){
  const [owner,setOwner]=useState<string|null>(null);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{
    const client=getSupabaseClient();let live=true;let generation=0;let revoked=false;
    const clear=()=>{generation++;revoked=true;setOwner(null);setLoading(false);};
    const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{
      if(!live)return;generation++;
      if(event==="SIGNED_OUT"||!session){clear();return;}
      if(event==="SIGNED_IN")revoked=false;
      if(!revoked){setOwner(session.user.id);setLoading(false);}
    });
    window.addEventListener("jobly:device-session-revoked",clear);
    const epoch=generation;
    void client.auth.getSession().then(({data})=>{if(live&&generation===epoch&&!revoked){setOwner(data.session?.user.id??null);setLoading(false);}}).catch(()=>{if(live&&generation===epoch)clear();});
    return()=>{live=false;subscription.unsubscribe();window.removeEventListener("jobly:device-session-revoked",clear);};
  },[]);
  if(!owner)return <main className="grid min-h-[100dvh] place-items-center p-6 text-sm font-bold">{loading?"Chargement…":"Session requise pour accéder à vos CV."}</main>;
  return <TalentCVWorkspace key={owner} owner={owner}/>;
}

function TalentCVWorkspace({owner}:{owner:string}) {
  const router = useRouter();
  const alpha=useAndroidAlphaNavigation();
  const [cvs, setCvs] = useState<CV[]>([]);
  const live=useRef(false);
  const cvHub=useRef<(()=>void)|null>(null);
  const hubEpoch=useRef(0);
  useEffect(()=>{
    live.current=true;
    const close=()=>{hubEpoch.current++;cvHub.current?.();};
    window.addEventListener("pagehide",close);
    return()=>{live.current=false;close();window.removeEventListener("pagehide",close);};
  },[owner]);
  const [cv, setCv] = useState<CV>({ ...empty, id: crypto.randomUUID(), createdAt: new Date().toISOString() });
  const [file, setFile] = useState("");
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [extracted, setExtracted] = useState<any>(null);
  const [originalMeta, setOriginalMeta] = useState<{ pages?: number; storagePath?: string } | null>(null);
  const [message, setMessage] = useState("");
  const [messageKind, setMessageKind] = useState<"info" | "error" | "success">("info");
  const [templateId, setTemplateId] = useState("classic");
  const [busy, setBusy] = useState(false);
  const [nativeImportReady,setNativeImportReady]=useState(false);
  useEffect(()=>{if(alpha&&nativeImportReady&&!busy){setNativeImportReady(false);void openNativeCvHub();}},[alpha,nativeImportReady,busy]);
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 5000);
    return () => window.clearTimeout(timer);
  }, [message]);
  const [originalBusy, setOriginalBusy] = useState(false);
  const [plan, setPlan] = useState("FREE");
  const [cvAtsPaymentAmount, setCvAtsPaymentAmount] = useState(500);
  const [cvOptimizedPaymentAmount, setCvOptimizedPaymentAmount] = useState(500);
  const [cvPaymentFeature, setCvPaymentFeature] = useState<"CV_ATS_DOWNLOAD" | "CV_OPTIMIZED_DOWNLOAD">("CV_ATS_DOWNLOAD");
  const [cvPaymentOpen, setCvPaymentOpen] = useState(false);
  const [cvPaymentPhone, setCvPaymentPhone] = useState("");
  const [cvPaymentMethod, setCvPaymentMethod] = useState("MTN MoMo");
  const [cvPaymentBusy, setCvPaymentBusy] = useState(false);
  const [cvPaymentId, setCvPaymentId] = useState("");
  const [cvPaymentMessage, setCvPaymentMessage] = useState("");
  const [previewVersion, setPreviewVersion] = useState<"jobly" | "ats" | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const activeTemplate = CV_TEMPLATES.find(item => item.id === templateId) || CV_TEMPLATES[0];
  const selectTemplate = (id: string) => {
    const template = CV_TEMPLATES.find(item => item.id === id);
    if (!template) return;
    setTemplateId(id);
  };

  useEffect(() => {
    let active=true;
    void getAccessToken().then(token=>token?fetch("/api/entitlements", { cache: "no-store",headers:{Authorization:"Bearer "+token} }):null).then(r => r?.ok ? r.json() : null).then(x => {
      if(!active||!live.current)return;
      if (x?.subscription?.plan) setPlan(x.subscription.plan);
      if (Number.isFinite(Number(x?.entitlements?.cvAtsDownloadPriceXaf))) setCvAtsPaymentAmount(Number(x.entitlements.cvAtsDownloadPriceXaf));
      if (Number.isFinite(Number(x?.entitlements?.cvOptimizedDownloadPriceXaf))) setCvOptimizedPaymentAmount(Number(x.entitlements.cvOptimizedDownloadPriceXaf));
    }).catch(() => {});
    return()=>{active=false;};
  }, [owner]);

  const ats = useMemo(() => score(cv), [cv]);
  const update = (k: keyof CV, v: string) => setCv(x => ({ ...x, [k]: v }));
  const notify = (text: string, kind: "info" | "error" | "success" = "info") => { if(live.current){setMessageKind(kind); setMessage(text);} };
  async function removeImportedCv() {
    setBusy(true);
    try {
      const token = await getAccessToken();
      if(originalMeta?.storagePath&&!token)throw new Error("Session requise pour supprimer le document original.");
      if (originalMeta?.storagePath && token) {
        const res = await fetch("/api/talent/cv/original", { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message || "Suppression impossible.");
      }
      setFile(""); setOriginalFile(null); setOriginalMeta(null); setExtracted(null);
      setCv({ ...empty, id: cv.id, createdAt: cv.createdAt });
      notify("Le CV importé a été supprimé. Tu peux en importer un nouveau.", "success");
    } catch (err) { notify(err instanceof Error ? err.message : "Suppression impossible.", "error"); }
    finally { setBusy(false); }
  }

  async function getAccessToken() {
    try {
      const supabase = getSupabaseClient();
      const { data } = await supabase.auth.getSession();
      const session = data.session;
      if (!live.current||session?.user.id!==owner||!session.access_token) return null;
      const expiresAt = Number(session.expires_at || 0) * 1000;
      if (!expiresAt || expiresAt - Date.now() > 60_000) return session.access_token;
      const refreshed = await supabase.auth.refreshSession();
      return live.current&&refreshed.data.session?.user.id===owner?refreshed.data.session.access_token:null;
    } catch { return null; }
  }

  async function extractIntoFields() {
    if (!extracted) { notify("Importe d’abord ton CV PDF.", "error"); return; }
    setBusy(true);
    try {
      const next: CV = {
        ...cv,
        fullName: extracted.fullName || cv.fullName,
        headline: extracted.headline || cv.headline,
        email: extracted.email || cv.email,
        phone: extracted.phone || cv.phone,
        summary: extracted.summary || cv.summary,
        skills: Array.isArray(extracted.skills) ? extracted.skills.join(", ") : cv.skills,
        experience: extracted.experience || cv.experience,
        education: extracted.education || cv.education,
        activities: Array.isArray(extracted.activities) ? extracted.activities : cv.activities,
        interests: Array.isArray(extracted.interests) ? extracted.interests : cv.interests,
        references: Array.isArray(extracted.references) ? extracted.references : cv.references,
        referencesVisible: extracted.referencesVisible === true || cv.referencesVisible,
        languages: Array.isArray(extracted.languages) ? extracted.languages : cv.languages,
        achievements: Array.isArray(extracted.achievements) ? extracted.achievements : cv.achievements,
        atsKeywords: Array.isArray(extracted.atsKeywords) ? extracted.atsKeywords : cv.atsKeywords,
        source: file ? `CV original importé : ${file}` : cv.source,
        ats: Number(extracted.atsScore || 0) || score(cv),
      };
      setCv(next);
      notify("Données extraites : les champs sont remplis. Vérifie-les puis clique sur « Enregistrer » pour les conserver.", "success");
    } catch (err) { notify(err instanceof Error ? err.message : "Extraction impossible.", "error"); }
    finally { setBusy(false); }
  }

  async function save(draft:CV=cv) {
    setBusy(true);
    try {
      const next = { ...draft, ats:score(draft), createdAt: draft.createdAt || new Date().toISOString(), name: draft.name || "Mon CV Jobly" };
      const token = await getAccessToken();
      if (!token) throw new Error("Ta session Jobly n’est plus active. Reconnecte-toi avant d’enregistrer ton CV.");
      {
        const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
        const profileRes = await fetch("/api/profile", { method: "PUT", headers, body: JSON.stringify({ section: "profil", displayName: next.fullName, phone: next.phone, headline: next.headline, summary: next.summary })});
        if (!profileRes.ok) throw new Error((await profileRes.json().catch(() => ({}))).message || "Le profil Jobly n’a pas pu être synchronisé.");
        const freshToken=await getAccessToken();if(!freshToken)throw new Error("Session modifiée : synchronisation interrompue.");
        const skillsRes = await fetch("/api/profile", { method: "PUT", headers:{...headers,Authorization:"Bearer "+freshToken}, body: JSON.stringify({ section: "skills", skills: next.skills.split(",").map(name => ({ name: name.trim() })).filter(x => x.name) })});
        if (!skillsRes.ok) throw new Error("Les compétences n’ont pas pu être synchronisées.");
        if (originalFile) {
          const form = new FormData(); form.append("file", originalFile); if (originalMeta?.pages) form.append("pages", String(originalMeta.pages));
          const originalToken=await getAccessToken();if(!originalToken)throw new Error("Session modifiée : import interrompu.");
          const originalRes = await fetch("/api/talent/cv/original", { method: "POST", headers: { Authorization: `Bearer ${originalToken}` }, body: form });
          const originalBody = await originalRes.json().catch(() => ({}));
          if (!originalRes.ok) throw new Error(originalBody.message || "Le CV original n’a pas pu être enregistré.");
          setOriginalMeta({ storagePath: originalBody.storagePath });
        }
      }
      if(!live.current||!await getAccessToken())return;
      const all = [next, ...cvs.filter(x => x.id !== next.id)];
      setCvs(all); setCv(next);
      notify("Profil et compétences synchronisés"+(originalFile?" ; original enregistré.":".")+" Version éditée disponible dans cette session uniquement.", "success");
    } catch (err) { notify(err instanceof Error ? err.message : "Enregistrement impossible.", "error"); }
    finally { setBusy(false); }
  }

  async function importPdf(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    await importPdfFile(f);
  }
  async function importPdfFile(f:File,native=false){
    setFile(f.name); setBusy(true); notify("J’IA lit ton CV et prépare les champs…");
    try {
      const form = new FormData(); form.append("file", f);
      let token = await getAccessToken();
      if (!token) throw new Error("Impossible de récupérer ta session Jobly active. Recharge la page puis réessaie.");
      let res = await fetch("/api/talent/cv/import", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form });
      if (res.status === 401) {
        token = await (async () => { try { const refreshed = await getSupabaseClient().auth.refreshSession(); return live.current&&refreshed.data.session?.user.id===owner?refreshed.data.session.access_token:null; } catch { return null; } })();
        if (token) res = await fetch("/api/talent/cv/import", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form });
      }
      const responseText = await res.text();
      let data: any = {};
      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        const htmlTitle = responseText.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim();
        throw new Error(htmlTitle ? `Le serveur a renvoyé une page HTML au lieu de la réponse JSON attendue (${htmlTitle}). Réessaie dans un instant.` : `Le serveur a renvoyé une réponse invalide au lieu du JSON attendu (HTTP ${res.status}).`);
      }
      if (!res.ok) {
        if (res.status === 401) throw new Error("Ta session Jobly n’est plus valide. Reconnecte-toi puis réessaie.");
        throw new Error(data.message || "Import impossible.");
      }
      if(!live.current||!await getAccessToken())return;
      setExtracted(data.cv);
      setOriginalMeta({ pages: data.pages });
      setOriginalFile(f);
      if(native){
        const extractedCv=data.cv;
        if(!extractedCv||typeof extractedCv!=="object"||Array.isArray(extractedCv))throw Error("Extraction non confirmée.");
        const limits={fullName:200,headline:250,email:254,phone:40,summary:5000,skills:5000,experience:12000,education:8000} as const;
        const changes:Partial<CV>={};
        for(const key of Object.keys(limits) as (keyof typeof limits)[]){
          const v=key==="skills"&&Array.isArray(extractedCv.skills)?extractedCv.skills.filter((x:unknown)=>typeof x==="string").join(", "):extractedCv[key];
          if(typeof v==="string"&&v.trim()&&v.length<=limits[key]&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/.test(v))changes[key]=v;
        }
        setCv(old=>({...old,...changes,source:"CV original importé : "+(data.fileName||f.name)}));setNativeImportReady(true);
      }
      setFile(data.fileName || f.name); notify(`CV importé en prévisualisation. Clique sur « Extraire les données », vérifie les champs, puis « Enregistrer » pour conserver le CV. ${data.credits ?? 0} crédit(s) IA utilisé(s).`, "success");
    } catch (err) { notify(err instanceof Error ? err.message : "Import impossible.", "error"); }
    finally { setBusy(false); }
  }

  function openOriginalCv() {
    setOriginalBusy(true);
    router.push("/talent/cvs/original");
  }

  function openCvPayment(feature: "CV_ATS_DOWNLOAD" | "CV_OPTIMIZED_DOWNLOAD" = "CV_ATS_DOWNLOAD") {
    setCvPaymentFeature(feature);
    setCvPaymentMessage("");
    setCvPaymentId("");
    setCvPaymentOpen(true);
  }

  async function exportPdf(service: "ATS" | "OPTIMIZED" = "ATS", paymentId?: string) {
    const included = plan !== "FREE";
    if (!included&&!paymentId) {
      openCvPayment(service === "OPTIMIZED" ? "CV_OPTIMIZED_DOWNLOAD" : "CV_ATS_DOWNLOAD");
      return;
    }
    setBusy(true); setMessage(service === "OPTIMIZED" ? "Préparation du CV optimisé…" : "Préparation du CV ATS…");
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Ta session Jobly n’est plus active. Reconnecte-toi puis réessaie.");
      const res = await fetch("/api/talent/cv/export", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ service, cv: { ...cv, skills: cv.skills.split(",").map(x => x.trim()).filter(Boolean) }, ...(paymentId ? { paymentId } : {}) }) });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || "Téléchargement impossible.");
      }
      const blob = await res.blob();
      if(!live.current||!await getAccessToken())return;
      const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `${cv.fullName || "CV-Jobly"}-${service === "OPTIMIZED" ? "Jobly-optimise" : "ATS"}.pdf`; a.click(); URL.revokeObjectURL(url);
      notify(service === "OPTIMIZED" ? "CV Jobly optimisé téléchargé." : "CV ATS téléchargé.", "success");
    } catch (err) { notify(err instanceof Error ? err.message : "Téléchargement impossible.", "error"); }
    finally { setBusy(false); }
  }

  async function startCvPayment() {
    setCvPaymentBusy(true);
    setCvPaymentMessage("");
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Ta session Jobly n’est plus active. Reconnecte-toi puis réessaie.");
      const res = await fetch("/api/talent/cv/payment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({
          feature: cvPaymentFeature,
          provider: "ICLAN",
          phone: cvPaymentPhone.trim(),
          paymentMethod: cvPaymentMethod,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Impossible de lancer le paiement.");
      if(!live.current||!await getAccessToken())return;
      if (data.included) {
        setCvPaymentOpen(false);
        await exportPdf(cvPaymentFeature === "CV_OPTIMIZED_DOWNLOAD" ? "OPTIMIZED" : "ATS");
        return;
      }
      setCvPaymentId(String(data.payment?.id || ""));
      setCvPaymentMessage(data.instructions || "Validez le paiement sur votre téléphone, puis cliquez sur « Vérifier le paiement ».");
    } catch (err) {
      setCvPaymentMessage(err instanceof Error ? err.message : "Impossible de lancer le paiement.");
    } finally {
      setCvPaymentBusy(false);
    }
  }

  async function verifyCvPayment() {
    if (!cvPaymentId) return;
    setCvPaymentBusy(true);
    setCvPaymentMessage("");
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Ta session Jobly n’est plus active. Reconnecte-toi puis réessaie.");
      const res = await fetch(`/api/payments/${cvPaymentId}/verify`, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Vérification impossible.");
      if(!live.current||!await getAccessToken())return;
      if (data.payment?.status !== "SUCCESSFUL") {
        setCvPaymentMessage(`Statut du paiement : ${data.verification?.status || data.payment?.status || "inconnu"}. Validez le paiement puis réessayez.`);
        return;
      }
      setCvPaymentOpen(false);
      setCvPaymentId("");
      notify("Paiement confirmé. Préparation du CV…", "success");
      await exportPdf(cvPaymentFeature === "CV_OPTIMIZED_DOWNLOAD" ? "OPTIMIZED" : "ATS", cvPaymentId);
    } catch (err) {
      setCvPaymentMessage(err instanceof Error ? err.message : "Vérification impossible.");
    } finally {
      setCvPaymentBusy(false);
    }
  }

  async function openNativeCvHub(){
    const route="/talent/cvs";
    const bridge=(window as unknown as {joblyNativeJobs?:{postMessage:(v:string)=>void;onmessage:((e:MessageEvent)=>void)|null}}).joblyNativeJobs;
    if(!alpha||!bridge||!live.current||location.pathname+location.search!==route)return;
    const attempt=++hubEpoch.current;
    if(!await getAccessToken()||!live.current||hubEpoch.current!==attempt||location.pathname+location.search!==route)return;
    cvHub.current?.();
    const limits={fullName:200,headline:250,email:254,phone:40,summary:5000,skills:5000,experience:12000,education:8000} as const;
    const keys=Object.keys(limits) as (keyof typeof limits)[];
    const validDraft=(v:unknown):v is Record<keyof typeof limits,string>=>!!v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).sort().join(",")===keys.slice().sort().join(",")&&keys.every(key=>{const value=(v as Record<string,unknown>)[key];return typeof value==="string"&&value.length<=limits[key]&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/.test(value);});
    const draft=Object.fromEntries(keys.map(key=>[key,cv[key]]));if(!validDraft(draft)){notify("CV trop volumineux pour cet éditeur. Utilise l’éditeur complet.","error");return;}
    const nonce=crypto.randomUUID();let timer:number|undefined;let connected=false,handling=false;const transfer=createCvImportTransfer();const expiry=Date.now()+120000;const expiryTimer=window.setTimeout(()=>transfer.clear(),120000);
    const close=()=>{transfer.clear();window.clearTimeout(expiryTimer);window.clearTimeout(timer);try{bridge.postMessage(JSON.stringify({type:"close",owner,nonce}));}catch{}if(bridge.onmessage===receive)bridge.onmessage=null;if(cvHub.current===close)cvHub.current=null;};
    const receive=async(event:MessageEvent)=>{
      try{
        const msg=JSON.parse(String(event.data));
        if(cvHub.current!==close||msg.nonce!==nonce||!live.current||hubEpoch.current!==attempt||location.pathname+location.search!==route||typeof msg.value!=="string")return;
        if(msg.action==="ready"){connected=true;window.clearTimeout(timer);return;}
        if(msg.action==="closed"||msg.action==="web"){close();return;}
        if(!connected||handling)return;
        if(["cvImportBegin","cvImportChunk","cvImportSubmit"].includes(msg.action)){
          if(Date.now()>expiry||!navigator.onLine)return;
          let file:File|null=null;try{file=transfer.receive(msg.action,msg.value);}catch{close();notify("Transfert PDF incomplet. Vérifiez avant de réessayer.","error");return;}
          if(!file)return;handling=true;
          if(!await getAccessToken()||cvHub.current!==close||!live.current||hubEpoch.current!==attempt||location.pathname+location.search!==route||Date.now()>expiry){close();return;}
          close();await importPdfFile(file,true);return;
        }
        if(!["cvStudio","cvOriginal","cvEditSave","cvEditPreview"].includes(msg.action))return;
        const editing=msg.action==="cvEditSave"||msg.action==="cvEditPreview";let changed:unknown=null;
        if(editing){if(msg.value.length>120000)return;try{changed=JSON.parse(msg.value);}catch{return;}if(!validDraft(changed))return;}else if(msg.value!=="")return;
        handling=true;
        if(!await getAccessToken()||cvHub.current!==close||!live.current||hubEpoch.current!==attempt||location.pathname+location.search!==route)return;
        close();if(editing&&validDraft(changed)){const next={...cv,...changed};setCv(next);if(msg.action==="cvEditSave")await save(next);else setPreviewOpen(true);return;}
        router.push(msg.action==="cvStudio"?"/cv":"/talent/cvs/original");
      }catch{if(cvHub.current===close)close();}
    };
    cvHub.current=close;bridge.onmessage=receive;timer=window.setTimeout(close,3000);
    try{bridge.postMessage(JSON.stringify({type:"open",owner,nonce,lang:document.documentElement.lang.split("-")[0],snapshot:{draft}}));}catch{close();}
  }

  function openVersion(version: "jobly" | "ats") {
    setPreviewVersion(version);
    setPreviewOpen(true);
  }


  return <main className="talent-shell relative min-h-[100dvh] bg-[#F7FAFF] pb-28 text-navy">
    <TalentBackground />
    <div className="relative z-10 print:bg-white">
      <PageHeader label="Mes CV" eyebrow="TALENT" initial="T" onBack={() => router.push(alpha?"/career-os":"/talent/profile")} theme="talent" contextActions={[{id:"preview",label:"Voir le CV",onSelect:()=>setPreviewOpen(true)},{id:"export-ats",label:"Télécharger version ATS",disabled:busy,onSelect:()=>void exportPdf("ATS")},{id:"export-optimized",label:"Télécharger CV optimisé",disabled:busy,onSelect:()=>void exportPdf("OPTIMIZED")}]}/>
      {alpha&&<button type="button" onClick={()=>void openNativeCvHub()} className="mx-4 mt-3 min-h-12 rounded-xl border border-jobly-blue px-4 text-sm font-bold text-jobly-blue">Ouvrir le menu CV natif</button>}
      <div className="mx-auto max-w-4xl space-y-4 px-5 py-5">
        <section className="rounded-[24px] bg-white p-5 shadow-sm print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h1 className="text-xl font-black">CV Builder + ATS</h1><p className="mt-1 text-xs text-jobly-gray">Importe ton PDF : J’IA extrait les données et remplit automatiquement ton CV.</p></div>
            <div className="flex flex-wrap gap-2">
              <label className={`cursor-pointer rounded-full bg-[#FFE135] px-4 py-3 text-xs font-black ${busy ? "pointer-events-none opacity-50" : ""}`}>Importer mon CV PDF<input type="file" accept="application/pdf,.pdf" onChange={importPdf} className="hidden" disabled={busy} /></label>
              <button type="button" onClick={extractIntoFields} disabled={!extracted || busy} className="rounded-full bg-[#BFFF00] px-4 py-3 text-xs font-black text-navy disabled:cursor-not-allowed disabled:opacity-40">Extraire les données</button>
            </div>
          </div>
          {file && <div className="mt-3 flex items-center gap-2 text-xs font-bold text-jobly-blue"><span className="min-w-0 truncate">Fichier : {file}{originalMeta?.pages ? ` · ${originalMeta.pages} page(s)` : ""}</span><button type="button" onClick={removeImportedCv} disabled={busy} aria-label="Supprimer le CV importé" title="Supprimer le CV importé" className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-red-50 text-red-600 transition hover:bg-red-100 disabled:opacity-50">🗑</button></div>}
          {extracted && <p className="mt-2 text-[11px] font-semibold text-jobly-gray">Données prêtes à être injectées dans les champs correspondants. Le PDF original reste séparé du CV interne Jobly.</p>}
          {originalMeta?.storagePath && <button type="button" onClick={openOriginalCv} disabled={busy || originalBusy} className="mt-3 rounded-xl border border-jobly-blue px-4 py-2 text-xs font-black text-jobly-blue disabled:opacity-50">{originalBusy ? "Ouverture…" : "Ouvrir mon CV original"}</button>}
        </section>

        <div className="grid gap-4 lg:grid-cols-[1.4fr_.6fr]">
          <section className="rounded-[24px] bg-white p-5 shadow-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <input value={cv.fullName} onChange={e => update("fullName", e.target.value)} placeholder="Nom complet" className="rounded-xl border px-4 py-3" />
              <input value={cv.headline} onChange={e => update("headline", e.target.value)} placeholder="Titre professionnel" className="rounded-xl border px-4 py-3" />
              <input value={cv.email} onChange={e => update("email", e.target.value)} placeholder="Email" className="rounded-xl border px-4 py-3" />
              <input value={cv.phone} onChange={e => update("phone", e.target.value)} placeholder="Téléphone" className="rounded-xl border px-4 py-3" />
            </div>
            <textarea value={cv.summary} onChange={e => update("summary", e.target.value)} placeholder="Résumé professionnel" rows={4} className="mt-3 w-full rounded-xl border px-4 py-3" />
            <textarea value={cv.skills} onChange={e => update("skills", e.target.value)} placeholder="Compétences (séparées par des virgules)" rows={3} className="mt-3 w-full rounded-xl border px-4 py-3" />
            <textarea value={cv.experience} onChange={e => update("experience", e.target.value)} placeholder="Expériences professionnelles" rows={7} className="mt-3 w-full rounded-xl border px-4 py-3" />
            <textarea value={cv.education} onChange={e => update("education", e.target.value)} placeholder="Formation / certifications" rows={4} className="mt-3 w-full rounded-xl border px-4 py-3" />
            <div className="relative mt-4 space-y-2 print:hidden">
              <button onClick={()=>void save()} className="w-full rounded-xl bg-jobly-blue py-3 font-black text-white">Enregistrer</button>
              <button onClick={() => setPreviewOpen(true)} type="button" className="w-full rounded-xl border-2 border-[#0057B8] bg-white py-3 font-black text-[#0057B8]">Voir le CV</button>
              <div className="grid gap-2 sm:grid-cols-3">
                <button onClick={() => exportPdf("ATS")} disabled={busy} className="rounded-xl bg-[#FFE135] py-3 font-black disabled:opacity-50"><span className="inline-flex items-center gap-1.5"><PremiumDiamond />Télécharger version ATS</span></button>
                <button onClick={() => exportPdf("OPTIMIZED")} disabled={busy} className="rounded-xl border border-jobly-blue py-3 font-black text-jobly-blue disabled:opacity-50"><span className="inline-flex items-center gap-1.5"><PremiumDiamond />Télécharger CV optimisé</span></button>
                <button onClick={() => router.push("/career-os")} className="rounded-xl border py-3 font-black">Career OS →</button>
              </div>
              <p className="text-center text-[9px] font-semibold text-jobly-gray">L’accès aux conditions et au tarif s’affiche lorsque tu sélectionnes le téléchargement.</p>
              {message && <div className="absolute left-full top-0 ml-3 hidden w-[min(92vw,390px)] lg:block"><JoblyToast title={messageKind === "error" ? "Attention" : "Jobly"} message={message} variant={messageKind} placement="inline" onClose={() => setMessage("")} /></div>}
              {message && <div className="mt-2 lg:hidden"><JoblyToast title={messageKind === "error" ? "Attention" : "Jobly"} message={message} variant={messageKind} placement="inline" onClose={() => setMessage("")} /></div>}
            </div>

          </section>
          <aside className="space-y-4 print:hidden">
            <section className="rounded-[24px] bg-white p-5 shadow-sm"><span className="text-xs font-black uppercase text-jobly-gray">Score ATS</span><div className="mt-2 text-5xl font-black text-jobly-blue">{ats}%</div><p className="mt-2 text-xs text-jobly-gray">Score déterministe de lisibilité et de complétude. J’IA peut aussi analyser le contenu importé.</p></section>
            <section className="rounded-[24px] bg-white p-5 shadow-sm"><h2 className="font-black">Mes versions</h2>
              <div className="mt-3 space-y-2">
                <div className="flex items-center justify-between gap-3 rounded-xl border p-3"><div><b className="block text-xs">Mon CV Jobly</b><span className="text-[10px] text-jobly-gray">Version professionnelle Jobly</span></div><button type="button" onClick={() => openVersion("jobly")} className="shrink-0 rounded-lg bg-jobly-blue px-3 py-2 text-[11px] font-black text-white">Ouvrir</button></div>
                <div className="flex items-center justify-between gap-3 rounded-xl border p-3"><div><b className="block text-xs">Mon CV ATS</b><span className="text-[10px] text-jobly-gray">Version structurée pour les ATS</span></div><button type="button" onClick={() => openVersion("ats")} className="shrink-0 rounded-lg bg-jobly-blue px-3 py-2 text-[11px] font-black text-white">Ouvrir</button></div>
              </div></section>
          </aside>
        </div>

        <section id="cv-print" className="mx-auto max-w-3xl rounded-[8px] bg-white p-8 shadow-sm print:mt-0 print:p-0 print:shadow-none">
          <h2 className="text-3xl font-black">{cv.fullName || "Nom complet"}</h2><p className="mt-1 text-lg font-bold text-jobly-blue">{cv.headline || "Titre professionnel"}</p><p className="mt-2 text-xs">{[cv.email, cv.phone].filter(Boolean).join(" · ")}</p><p className="mt-2 text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">{activeTemplate.name}</p>
          {[['Profil', cv.summary], ['Compétences', cv.skills], ['Expérience', cv.experience], ['Formation', cv.education]].map(([h, v]) => v ? <div key={h} className="mt-5"><h3 className="border-b pb-1 text-sm font-black uppercase">{h}</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6">{v}</p></div> : null)}
        </section>
        {cvPaymentOpen && (
          <div className="fixed inset-0 z-[140] grid place-items-center bg-slate-950/45 px-4 py-6 print:hidden" role="dialog" aria-modal="true" aria-label="Paiement d’un service CV Jobly">
            <div className="w-full max-w-md overflow-hidden rounded-[28px] bg-white shadow-2xl">
              <div className="border-b border-slate-100 px-5 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-jobly-gray">Accès CV</p>
                    <h2 className="mt-1 text-xl font-black">{cvPaymentFeature === "CV_OPTIMIZED_DOWNLOAD" ? "Télécharger mon CV optimisé" : "Télécharger mon CV ATS"}</h2>
                  </div>
                  <button type="button" onClick={() => setCvPaymentOpen(false)} className="rounded-full border px-3 py-2 text-sm font-black" aria-label="Fermer">×</button>
                </div>
              </div>
              <div className="space-y-4 p-5">
                <div className="rounded-2xl bg-[#F7FAFF] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div><p className="text-xs font-black text-slate-500">Votre formule</p><p className="mt-1 text-lg font-black">{plan}</p></div>
                    <div className="text-right"><p className="text-xs font-black text-slate-500">Paiement ponctuel</p><p className="mt-1 text-2xl font-black text-jobly-blue">{(cvPaymentFeature === "CV_OPTIMIZED_DOWNLOAD" ? cvOptimizedPaymentAmount : cvAtsPaymentAmount).toLocaleString("fr-FR")} FCFA <span className="text-xs font-bold text-slate-500">· accès 2 h</span></p></div>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-slate-600">Ce paiement est ponctuel : il ouvre pendant 2 heures le service CV choisi. Vous pouvez optimiser/convertir et télécharger autant de fois que nécessaire pendant cette fenêtre. Après expiration, un nouveau paiement est requis.</p>
                </div>
                <label className="block text-xs font-black text-slate-700">Numéro Mobile Money
                  <input value={cvPaymentPhone} onChange={e => setCvPaymentPhone(e.target.value)} placeholder="2376XXXXXXXX" className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-jobly-blue" />
                </label>
                <label className="block text-xs font-black text-slate-700">Mode de paiement
                  <select value={cvPaymentMethod} onChange={e => setCvPaymentMethod(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none">
                    <option>MTN MoMo</option><option>Orange Money</option>
                  </select>
                </label>
                {cvPaymentMessage && <div role="status" aria-live="polite" className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">{cvPaymentMessage}</div>}
                <div className="flex gap-2">
                  <button type="button" onClick={() => setCvPaymentOpen(false)} className="flex-1 rounded-xl border px-4 py-3 text-xs font-black">Annuler</button>
                  {!cvPaymentId ? (
                    <button type="button" onClick={startCvPayment} disabled={cvPaymentBusy || !cvPaymentPhone.trim()} className="flex-1 rounded-xl bg-jobly-blue px-4 py-3 text-xs font-black text-white disabled:opacity-50">{cvPaymentBusy ? "Préparation…" : `Payer ${(cvPaymentFeature === "CV_OPTIMIZED_DOWNLOAD" ? cvOptimizedPaymentAmount : cvAtsPaymentAmount).toLocaleString("fr-FR")} FCFA`}</button>
                  ) : (
                    <button type="button" onClick={verifyCvPayment} disabled={cvPaymentBusy} className="flex-1 rounded-xl bg-jobly-blue px-4 py-3 text-xs font-black text-white disabled:opacity-50">{cvPaymentBusy ? "Vérification…" : "Vérifier le paiement"}</button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {message && <div className="relative min-h-0 print:hidden"><JoblyToast title={messageKind === "error" ? "Attention" : "Jobly"} message={message} variant={messageKind} placement="inline" onClose={() => setMessage("")} /></div>}
        {previewOpen && (
          <div className="fixed inset-0 z-[135] overflow-y-auto bg-slate-950/45 px-4 py-8 print:hidden" role="dialog" aria-modal="true" aria-label="Visualisation du CV">
            <div className={`mx-auto max-w-3xl rounded-[8px] bg-white p-8 shadow-2xl ${templateId === "modern" ? "border-t-8 border-[#0057B8]" : templateId === "executive" ? "border-l-8 border-[#FFD60A]" : templateId === "impact" ? "border-t-8 border-[#7C3AED]" : templateId === "minimal" ? "border border-slate-300" : ""}`}>
              <div className="mb-6 flex items-start justify-between gap-3"><div><p className="text-[10px] font-black uppercase tracking-[0.2em] text-jobly-gray">Visualisation & modèles</p><h2 className="mt-1 text-2xl font-black">Voir le CV</h2></div><button type="button" onClick={() => { setPreviewOpen(false); setPreviewVersion(null); }} className="rounded-full border px-3 py-2 text-sm font-black">Fermer</button></div>
              <div className="mb-6 grid gap-2 sm:grid-cols-2">{CV_TEMPLATES.map(template => <button key={template.id} type="button" onClick={() => selectTemplate(template.id)} className={`rounded-2xl border p-3 text-left transition ${templateId === template.id ? "border-[#0057B8] bg-[#EEF5FF]" : "border-slate-200 bg-white"}`}><div className="flex items-center justify-between gap-2"><span className="text-sm font-black">{template.name}</span>{template.access === "PREMIUM" && <span className="inline-flex items-center gap-1 text-[10px] font-black text-[#0057B8]"><PremiumDiamond />Premium</span>}</div><p className="mt-1 text-[10px] text-jobly-gray">{template.description}</p></button>)}</div>
              <div className={`${templateId === "modern" ? "text-center" : templateId === "executive" ? "border-b-2 border-[#FFD60A] pb-4" : ""}`}><h3 className="text-3xl font-black">{cv.fullName || "Nom complet"}</h3><p className="mt-1 text-lg font-bold text-jobly-blue">{cv.headline || "Titre professionnel"}</p></div><p className="mt-2 text-xs">{[cv.email, cv.phone].filter(Boolean).join(" · ")}</p>
              {[["Profil", cv.summary], ["Compétences", cv.skills], ["Expérience", cv.experience], ["Formation", cv.education]].map(([h,v]) => v ? <div key={h} className="mt-5"><h3 className="border-b pb-1 text-sm font-black uppercase">{h}</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6">{v}</p></div> : null)}
            </div>
          </div>
        )}
      </div>
      <BottomNav active={alpha?"/career-os":"/dashboard"} items={TALENT_NAV} />
    </div>
  </main>;
}
