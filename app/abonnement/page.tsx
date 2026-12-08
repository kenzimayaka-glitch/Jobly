"use client";
import { useEffect, useRef, useState } from "react";
import {useRouter} from "next/navigation";
import Link from "next/link";
import { PLAN_CATALOG, RECRUITER_PLAN_CATALOG, PlanCode } from "../../lib/billingCatalog";
import { getSupabaseClient } from "../../lib/supabase";

type SharedPaymentSms = { body: string; senderId: string };
declare global {
  interface Window {
    __joblyPendingPaymentSmsShare?: SharedPaymentSms | null;
  }
}

const ORDER: PlanCode[] = ["FREE", "START", "PREMIUM", "PRO"];
function fmt(n: number) { return n === Infinity ? "Illimité" : n.toLocaleString("fr-FR"); }

export default function AbonnementPage() {
  const router=useRouter();
  const owner=useRef<string|null>(null),epoch=useRef(0),operation=useRef(false),attempt=useRef<{fingerprint:string;key:string}|null>(null);
  const [online,setOnline]=useState(true),[accountReady,setAccountReady]=useState(false);
  const [annual, setAnnual] = useState(true), [current, setCurrent] = useState<any>(null), [message, setMessage] = useState("");
  const [productType, setProductType] = useState<"TALENT" | "RECRUITER">("TALENT");
  const [phone, setPhone] = useState(""), [paymentMethod, setPaymentMethod] = useState("MTN MoMo"), [busy, setBusy] = useState(false), [paymentId, setPaymentId] = useState("");
  const [checkout, setCheckout] = useState<any>(null), [transactionId, setTransactionId] = useState("");
  const [sharedPaymentSms, setSharedPaymentSms] = useState<SharedPaymentSms | null>(null), [sharedSmsSenderId, setSharedSmsSenderId] = useState(""), [sharedSmsBusy, setSharedSmsBusy] = useState(false), [sharedSmsStatus, setSharedSmsStatus] = useState("");
  const [promoCode, setPromoCode] = useState(""), [promoMessage, setPromoMessage] = useState(""), [promoBusy, setPromoBusy] = useState(false), [promo, setPromo] = useState<any>(null);

  useEffect(()=>{
    let alive=true;
    const requested=new URLSearchParams(window.location.search).get("productType")==="RECRUITER"?"RECRUITER":"TALENT";setProductType(requested);
    const reset=()=>{epoch.current++;owner.current=null;attempt.current=null;operation.current=false;setAccountReady(false);setCurrent(null);setPaymentId("");setCheckout(null);setTransactionId("");setPhone("");setPromo(null);setPromoCode("");setSharedPaymentSms(null);setSharedSmsSenderId("");setSharedSmsStatus("");setPromoMessage("");setBusy(false);setPromoBusy(false);setSharedSmsBusy(false);};
    const load=async()=>{
      const g=++epoch.current;
      setAccountReady(false);
      try{
        const {data:{session}}=await getSupabaseClient().auth.getSession();
        if(!alive||g!==epoch.current)return;
        if(!session){reset();setMessage("Connectez-vous pour consulter votre abonnement.");return;}
        owner.current=session.user.id;
        if(!navigator.onLine){setMessage("Connexion nécessaire pour consulter et modifier votre abonnement.");return;}
        const headers={Authorization:"Bearer "+session.access_token};
        const [sr,er]=await Promise.all([fetch("/api/subscription?productType="+requested,{headers,cache:"no-store"}),fetch("/api/entitlements?productType="+requested,{headers,cache:"no-store"})]);
        if(!alive||g!==epoch.current)return;
        if(!sr.ok){setMessage("Abonnement indisponible. Actualisez pour réessayer.");return;}
        const s=await sr.json(),e=er.ok?await er.json():{};
        if(!alive||g!==epoch.current)return;
        setCurrent(s.subscription||null);setPaymentId(s.payment?.id||"");setCheckout(s.checkout||null);setTransactionId(s.checkout?.reportedTransactionId||"");setPromo(e.promo||null);setMessage("");setAccountReady(true);
      }catch{if(alive&&g===epoch.current)setMessage("Abonnement indisponible. Vérifiez votre connexion.");}
    };
    const auth=getSupabaseClient().auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"){reset();setMessage("Connectez-vous pour consulter votre abonnement.");}else if(event==="SIGNED_IN"&&session?.user.id!==owner.current){reset();window.setTimeout(()=>{if(alive)void load();},0);}});
    const revoked=()=>{reset();setMessage("Session révoquée. Reconnectez-vous.");};
    const network=()=>{setOnline(navigator.onLine);if(navigator.onLine&&!operation.current)void load();};
    setOnline(navigator.onLine);window.addEventListener("online",network);window.addEventListener("offline",network);window.addEventListener("jobly:device-session-revoked",revoked);void load();
    return()=>{alive=false;epoch.current++;auth.data.subscription.unsubscribe();window.removeEventListener("online",network);window.removeEventListener("offline",network);window.removeEventListener("jobly:device-session-revoked",revoked);};
  },[]);

  async function actionToken(g:number){
    const {data:{session}}=await getSupabaseClient().auth.getSession();
    return g===epoch.current&&session&&session.user.id===owner.current?session.access_token:null;
  }
  function startOperation(){
    if(operation.current||!accountReady||!navigator.onLine||!owner.current)return null;
    operation.current=true;return epoch.current;
  }
  function finishOperation(g:number){if(g===epoch.current){operation.current=false;setBusy(false);setSharedSmsBusy(false);setPromoBusy(false);}}


  // Android passes only the exact SMS explicitly selected in the Messages share sheet.
  // The native bridge keeps it in memory until this screen consumes it; it is not stored locally.
  useEffect(() => {
    const consume = (value: unknown) => {
      if (!value || typeof value !== "object") return;
      const candidate = value as Partial<SharedPaymentSms>;
      const body = typeof candidate.body === "string" ? candidate.body.trim().slice(0, 5000) : "";
      const senderId = typeof candidate.senderId === "string" ? candidate.senderId.trim().slice(0, 120) : "";
      if (!body) return;
      setSharedPaymentSms({ body, senderId });
      setSharedSmsSenderId(senderId);
      setSharedSmsStatus("SMS reçu depuis Android. Vérifiez l'expéditeur avant l'analyse.");
    };
    const onShared = (event: Event) => consume((event as CustomEvent<SharedPaymentSms>).detail);
    window.addEventListener("jobly:payment-sms-shared", onShared);
    if (window.__joblyPendingPaymentSmsShare) {
      consume(window.__joblyPendingPaymentSmsShare);
      delete window.__joblyPendingPaymentSmsShare;
    }
    return () => window.removeEventListener("jobly:payment-sms-shared", onShared);
  }, []);

  // Quiet refresh: this never blocks checkout or navigation in Jobly.
  useEffect(() => {
    if (!paymentId) return;
    let alive = true;
    const refresh = async () => {
      if (document.visibilityState !== "visible"||!navigator.onLine||operation.current) return;
      const g=epoch.current;
      try {
        const token=await actionToken(g);
        if (!token) return;
        const response = await fetch("/api/subscription?productType=" + productType, {
          headers: { Authorization: "Bearer " + token },
          cache: "no-store",
        });
        if (!response.ok) return;
        const latest = await response.json();
        if (!alive||g!==epoch.current||operation.current) return;
        setCurrent(latest.subscription || null);
        setPaymentId(latest.payment?.id || "");
        setCheckout(latest.checkout || null);
        setTransactionId(latest.checkout?.reportedTransactionId || "");
      } catch {
        // Transient refresh errors do not interrupt the customer session.
      }
    };
    const timer = window.setInterval(() => { void refresh(); }, 8000);
    window.addEventListener("focus", refresh);
    return () => {
      alive = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [paymentId, productType]);
  async function choose(code: string) {
    setMessage("");
    if (!phone.trim()) { setMessage("Saisissez le numéro Mobile Money à débiter."); return; }
    const g=startOperation();if(g===null){setMessage("Connectez-vous et attendez la fin de l’opération en cours.");return;}
    setBusy(true);
    try {
      const token=await actionToken(g);
      if (!token) { if(g===epoch.current)setMessage("Connectez-vous pour lancer un paiement."); return; }
      const body={plan:code,productType,interval:annual?"ANNUAL":"MONTHLY",provider:paymentMethod==="MTN MoMo"?"SMS_MTN":"SMS_ORANGE",phone:phone.trim(),paymentMethod};
      const fingerprint=JSON.stringify(body);
      if(attempt.current?.fingerprint!==fingerprint)attempt.current={fingerprint,key:crypto.randomUUID()};
      const r = await fetch("/api/subscription", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "Idempotency-Key": attempt.current.key },
        body: fingerprint,
      });
      const b = await r.json();
      if(g!==epoch.current)return;
      if (r.ok) {
        attempt.current=null;
        setCurrent(b.subscription);
        setPaymentId(b.payment?.id || "");
        setCheckout(b.checkout || null);
        setTransactionId("");
        setMessage(b.instructions || "Votre commande est créée.");
      } else setMessage(b.message || "Impossible de lancer le paiement.");
    } catch { if(g===epoch.current)setMessage("Connexion interrompue. Réessayez la même commande ou actualisez son statut avant de payer."); }
    finally { finishOperation(g); }
  }
  async function verify() {
    if (!paymentId) return;
    const g=startOperation();if(g===null)return;
    setBusy(true);
    setMessage("");
    try {
      const token=await actionToken(g);
      if (!token) { if(g===epoch.current)setMessage("Connectez-vous pour vérifier le paiement."); return; }
      const r = await fetch(`/api/payments/${paymentId}/verify`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(transactionId.trim() ? { transactionId: transactionId.trim() } : {}),
      });
      const b = await r.json();
      if(g!==epoch.current)return;
      if (r.ok) {
        const refreshed = await fetch(`/api/subscription?productType=${productType}`, {
          headers: { Authorization: `Bearer ${token}`, "Cache-Control": "no-cache" },
          cache: "no-store",
        });
        if (refreshed.ok) {
          const latest = await refreshed.json();
          if(g!==epoch.current)return;
          setCurrent(latest.subscription || null);
          setPaymentId(latest.payment?.id || "");
          setCheckout(latest.checkout || null);
        }
        if(g!==epoch.current)return;
        setMessage(b.matched ? "Paiement confirmé. Consultez le statut actualisé de votre abonnement." : (b.message || "Confirmation opérateur en cours de rapprochement automatique. Vous pouvez continuer à utiliser Jobly."));
      } else setMessage(b.message || "Vérification impossible.");
    } catch { if(g===epoch.current)setMessage("Erreur réseau pendant la vérification."); }
    finally { finishOperation(g); }
  }
  async function analyzeSharedPaymentSms() {
    if (!paymentId || !sharedPaymentSms?.body) {
      setSharedSmsStatus("Aucun SMS partagé ou aucune commande de paiement en attente.");
      return;
    }
    if (!sharedSmsSenderId.trim()) {
      setSharedSmsStatus("Saisissez l'expéditeur exact affiché au-dessus du SMS dans votre application Messages.");
      return;
    }
    const g=startOperation();if(g===null)return;
    setSharedSmsBusy(true);
    setSharedSmsStatus("J'IA analyse le SMS partagé…");
    try {
      const token=await actionToken(g);
      if (!token) { if(g===epoch.current)setSharedSmsStatus("Connectez-vous pour analyser ce SMS."); return; }
      const analysis = await fetch("/api/payments/sms/customer-share", {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId, senderId: sharedSmsSenderId.trim(), smsBody: sharedPaymentSms.body }),
      });
      const reviewed = await analysis.json();
      if(g!==epoch.current)return;
      if (!analysis.ok) {
        setSharedSmsStatus(reviewed.message || "J'IA n'a pas pu valider les informations de ce SMS.");
        return;
      }
      setTransactionId(reviewed.transactionId || "");
      const confirmation = await fetch("/api/payments/" + paymentId + "/verify", {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ transactionId: reviewed.transactionId }),
      });
      const result = await confirmation.json();
      if(g!==epoch.current)return;
      const refreshed = await fetch("/api/subscription?productType=" + productType, {
        headers: { Authorization: "Bearer " + token, "Cache-Control": "no-cache" },
        cache: "no-store",
      });
      if (refreshed.ok) {
        const latest = await refreshed.json();
        if(g!==epoch.current)return;
        setCurrent(latest.subscription || null);
        setPaymentId(latest.payment?.id || "");
        setCheckout(latest.checkout || null);
      }
      if(g!==epoch.current)return;
      if (confirmation.ok && result.matched) {
        setSharedSmsStatus("Le SMS client a été analysé et la preuve indépendante du marchand correspond. Consultez le statut actualisé de votre abonnement.");
      } else if (confirmation.ok) {
        setSharedSmsStatus("SMS client analysé par J'IA : " + Number(reviewed.amount).toLocaleString("fr-FR") + " XAF, référence " + reviewed.transactionId + ". La référence est associée à la commande ; Jobly attend encore la confirmation indépendante du compte marchand ou du prestataire. Aucun abonnement n'a été activé par le SMS client seul.");
      } else {
        setSharedSmsStatus(result.message || "SMS client analysé ; la confirmation indépendante reste en attente.");
      }
      setSharedPaymentSms(null);
    } catch {
      if(g===epoch.current)setSharedSmsStatus("Erreur réseau pendant l'analyse. Partagez à nouveau le SMS pour réessayer.");
    } finally {
      finishOperation(g);
    }
  }

  async function redeemPromo(){
    setPromoMessage("");
    if(!promoCode.trim()){setPromoMessage("Saisissez un code promo.");return;}
    const g=startOperation();if(g===null)return;
    setPromoBusy(true);
    try {
      const token=await actionToken(g);
      if(!token){if(g===epoch.current)setPromoMessage("Connectez-vous pour utiliser un code promo.");return;}
      const r=await fetch("/api/promo/redeem",{
        method:"POST",
        headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},
        body:JSON.stringify({code:promoCode,productType})
      });
      const b=await r.json();
      if(g!==epoch.current)return;
      if(!r.ok){setPromoMessage(b.message||"Code promo invalide.");return;}
      const [sr,er]=await Promise.all([
        fetch(`/api/subscription?productType=${productType}`,{headers:{Authorization:`Bearer ${token}`}}),
        fetch(`/api/entitlements?productType=${productType}`,{headers:{Authorization:`Bearer ${token}`}})
      ]);
      const [subscriptionData,entitlementsData]=await Promise.all([sr.ok?sr.json():Promise.resolve(null),er.ok?er.json():Promise.resolve(null)]);
      if(g!==epoch.current)return;
      if(!subscriptionData||!entitlementsData){setPromoMessage("Code traité. Actualisez pour consulter vos droits confirmés.");return;}
      setCurrent(subscriptionData.subscription||null);
      setPaymentId(subscriptionData.payment?.id||"");
      setPromo(entitlementsData.promo||null);
      setPromoCode("");
      setPromoMessage(`Accès PRO activé jusqu'au ${new Date(b.redemption.endsAt).toLocaleDateString("fr-FR")}.`);
    } catch { if(g===epoch.current)setPromoMessage("Erreur réseau pendant l'activation du code."); }
    finally { finishOperation(g); }
  }

  const currentPlan=accountReady?current?.plan||"FREE":null;
  const blocked=!online||!accountReady||busy||promoBusy||sharedSmsBusy;
  const pendingPlan=current?.status==="PENDING"?(current?.requestedPlan||current?.planCode||null):null;
  return <main className="min-h-screen bg-slate-50 px-5 py-10"><div className="mx-auto max-w-6xl"><button onClick={()=>router.back()} className="min-h-11 text-sm font-bold text-slate-500">← Retour</button>{!online&&<p role="status" className="mt-3 rounded-xl border p-3">Hors connexion : aucune opération de paiement ou activation ne sera envoyée.</p>}{!accountReady&&online&&<p role="status" className="mt-3">Vérification de l’abonnement requise. <button onClick={()=>window.location.reload()} className="font-bold underline">Actualiser</button></p>}
    <div className="mt-8 text-center"><p className="text-xs font-black uppercase tracking-[.25em] text-slate-500">JOBLY</p><h1 className="mt-2 text-4xl font-black text-slate-900">Choisissez votre niveau {productType==="RECRUITER"?"Recruteur":"Talent"}</h1><p className="mx-auto mt-3 max-w-2xl text-slate-600">FREE → START → PREMIUM → PRO. Paiement direct MTN Mobile Money ou Orange Money. Le code de paiement s'affiche dans Jobly et la confirmation opérateur active automatiquement l'abonnement.</p>
      <div className="mx-auto mt-6 grid max-w-xl gap-3 rounded-2xl bg-white p-4 text-left shadow-sm"><label className="text-sm font-bold text-slate-700">Numéro Mobile Money<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="2376XXXXXXXX" className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none"/></label><label className="text-sm font-bold text-slate-700">Mode de paiement<select value={paymentMethod} onChange={e=>setPaymentMethod(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3"><option>MTN MoMo</option><option>Orange Money</option></select></label></div>
      <div className="mx-auto mt-4 max-w-xl rounded-2xl bg-slate-900 p-4 text-left text-white shadow-sm"><div className="text-sm font-black">Vous avez un code partenaire / institutionnel ?</div><div className="mt-1 text-xs text-slate-300">Un code autorisé peut donner temporairement accès au mode Pro selon votre profil.</div><div className="mt-3 flex gap-2"><input value={promoCode} onChange={e=>setPromoCode(e.target.value.toUpperCase())} placeholder="JOBLY-PRO-..." className="min-w-0 flex-1 rounded-xl px-4 py-3 font-mono text-sm text-slate-900"/><button onClick={redeemPromo} disabled={blocked} className="rounded-xl bg-white px-4 py-3 text-sm font-black text-slate-900 disabled:opacity-50">{promoBusy?"…":"Activer"}</button></div>{promoMessage&&<div className="mt-3 text-sm font-bold text-emerald-200">{promoMessage}</div>}{promo?.endsAt&&<div className="mt-2 text-xs text-slate-300">Accès Pro actif jusqu'au {new Date(promo.endsAt).toLocaleDateString("fr-FR")}.</div>}</div>
      <div className="mx-auto mt-4 inline-flex rounded-full bg-white p-1 shadow-sm"><button onClick={()=>setAnnual(false)} className={`rounded-full px-5 py-2 text-sm font-bold ${!annual?"bg-slate-900 text-white":"text-slate-600"}`}>Mensuel</button><button onClick={()=>setAnnual(true)} className={`rounded-full px-5 py-2 text-sm font-bold ${annual?"bg-slate-900 text-white":"text-slate-600"}`}>Annuel</button></div>
    </div>
    <div className="mt-10 grid gap-5 md:grid-cols-4">{ORDER.map(code=>{
      const isCurrent=currentPlan===code,isPending=pendingPlan===code;
      const shell=`rounded-3xl bg-white p-6 shadow-sm ring-1 ${code==="PREMIUM"?"ring-amber-300":"ring-slate-100"}`;
      const action=code==="FREE"?<div className="mt-7 w-full rounded-2xl bg-slate-100 px-4 py-3 text-center font-black text-slate-500">Formule gratuite</div>:<button disabled={blocked||isCurrent||Boolean(pendingPlan)} onClick={()=>choose(code)} className="mt-7 w-full rounded-2xl bg-slate-900 px-4 py-3 font-black text-white disabled:opacity-50">{isPending?"Commande créée":pendingPlan?"Commande existante":isCurrent?"Formule actuelle":busy?"Traitement…":`Payer avec ${paymentMethod}`}</button>;
      if(productType==="RECRUITER"){
        const p=RECRUITER_PLAN_CATALOG[code];
        return <section key={code} className={shell}><div className="flex items-center justify-between"><h2 className="text-xl font-black">{p.name}</h2>{code==="PREMIUM"&&<span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-800">Recommandé</span>}{isCurrent&&<span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800">Actuel</span>}</div><p className="mt-2 text-sm text-slate-500">{p.tagline}</p><div className="mt-6"><span className="text-3xl font-black">{code==="FREE"?"0":(annual?p.annualPriceXaf:p.monthlyPriceXaf).toLocaleString("fr-FR")}</span><span className="ml-1 text-sm font-bold text-slate-500">FCFA / {annual?"an":"mois"}</span></div><ul className="mt-4 space-y-1 text-xs font-bold text-slate-500"><li>{p.aiCredits} crédits IA / mois</li><li>Préparation multi-pays : {p.multiCountryDraft?"Incluse":"—"}</li><li>Optimisation marché : {p.marketOptimization?"Incluse":"—"}</li><li>Diffusion panafricaine : {p.panAfricanDistribution?"Incluse":"—"}</li></ul><ul className="mt-6 space-y-2 text-sm text-slate-700">{p.features.map(f=><li key={f}>✓ {f}</li>)}</ul>{action}</section>;
      }
      const p=PLAN_CATALOG[code];
      return <section key={code} className={shell}><div className="flex items-center justify-between"><h2 className="text-xl font-black">{p.name}</h2>{code==="PREMIUM"&&<span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-800">Recommandé</span>}{isCurrent&&<span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800">Actuel</span>}</div><p className="mt-2 text-sm text-slate-500">{p.tagline}</p><div className="mt-6"><span className="text-3xl font-black">{code==="FREE"?"0":(annual?p.annualPriceXaf:p.monthlyPriceXaf).toLocaleString("fr-FR")}</span><span className="ml-1 text-sm font-bold text-slate-500">FCFA / {annual?"an":"mois"}</span></div><ul className="mt-4 space-y-1 text-xs font-bold text-slate-500"><li>{fmt(p.applicationsPerWeek)} candidatures / semaine</li><li>Multi-postulation : {p.bulkApplicationLimit>1?`jusqu'à ${p.bulkApplicationLimit}`:"—"}</li><li>{p.aiCredits} crédits IA / mois</li><li>{p.storageMb} Mo de stockage</li><li>CV → ATS : {p.atsConversionIncluded?"inclus":`${p.atsConversionPriceXaf.toLocaleString("fr-FR")} FCFA / conversion`}</li></ul><ul className="mt-6 space-y-2 text-sm text-slate-700">{p.features.map(f=><li key={f}>✓ {f}</li>)}</ul>{action}</section>;
    })}</div>
    {accountReady&&checkout&&<section className="mx-auto mt-6 max-w-xl rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm"><div className="text-xs font-black uppercase tracking-wide text-slate-500">{checkout.providerLabel} · Code court de paiement</div><div className="mt-2 flex items-center gap-2"><div className="min-w-0 flex-1 rounded-xl bg-slate-50 px-4 py-3 font-mono text-2xl font-black text-slate-900">{checkout.paymentCode}</div><button onClick={()=>navigator.clipboard?.writeText(checkout.paymentCode)} className="rounded-xl bg-slate-900 px-3 py-3 text-xs font-black text-white">Copier</button></div><div className="mt-3 grid grid-cols-2 gap-3 text-sm"><div><div className="text-xs text-slate-500">Compte marchand</div><div className="font-black text-slate-900">{checkout.merchantAccount}</div></div><div><div className="text-xs text-slate-500">Montant exact</div><div className="font-black text-slate-900">{Number(checkout.amount).toLocaleString("fr-FR")} {checkout.currency}</div></div></div><div className="mt-3 text-xs text-slate-500">Référence Jobly : <span className="font-mono font-bold text-slate-800">{checkout.paymentReference}</span></div>{online&&checkout.ussdCode&&<a href={"tel:" + String(checkout.ussdCode).replace(/#/g, "%23")} className="mt-4 block rounded-xl bg-amber-400 px-4 py-3 text-center font-black text-slate-900">Ouvrir le composeur USSD</a>}<p className="mt-3 text-xs leading-relaxed text-slate-600">Effectuez le paiement sur votre téléphone et validez-le dans le menu de l’opérateur. Ne communiquez jamais votre PIN à Jobly.</p></section>}{accountReady&&paymentId&&checkout&&<div className="mx-auto mt-4 max-w-xl rounded-2xl bg-white p-4"><p className="text-sm font-bold text-slate-700">Confirmation automatique par J’IA</p><p className="mt-1 text-xs leading-relaxed text-slate-500">Le téléphone marchand Jobly rapproche le SMS d’encaissement. Sur Android, vous pouvez aussi partager ici le SMS de débit reçu sur votre propre téléphone : J’IA en analysera la référence et le montant, sans lire toute votre boîte SMS. Cette preuve client ne suffit jamais à activer seule un abonnement.</p>{sharedPaymentSms&&<div className="mt-4 rounded-xl border border-sky-200 bg-sky-50 p-4 text-left"><div className="text-sm font-black text-slate-800">SMS partagé depuis votre téléphone</div><p className="mt-1 text-xs leading-relaxed text-slate-600">J’IA analysera uniquement ce message. Le contenu brut ne sera pas conservé. Vérifiez l'expéditeur exact tel qu'il apparaît dans votre application Messages.</p><label className="mt-3 block text-xs font-bold text-slate-700">Expéditeur SMS<input value={sharedSmsSenderId} onChange={e=>setSharedSmsSenderId(e.target.value)} placeholder="Ex. nom ou code expéditeur MTN / Orange" maxLength={120} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm"/></label><details className="mt-2"><summary className="cursor-pointer text-xs font-bold text-slate-600">Vérifier le SMS sélectionné</summary><p className="mt-2 max-h-36 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-white p-3 text-xs text-slate-700">{sharedPaymentSms.body}</p></details><button disabled={blocked} onClick={analyzeSharedPaymentSms} className="mt-3 w-full rounded-xl bg-sky-700 px-4 py-3 text-sm font-black text-white disabled:opacity-50">{sharedSmsBusy?"Analyse J’IA…":"Analyser ce SMS avec J’IA"}</button></div>}<details className="mt-3"><summary className="cursor-pointer text-xs font-bold text-slate-600">Ajouter une référence SMS (facultatif)</summary><input value={transactionId} onChange={e=>setTransactionId(e.target.value)} placeholder="Référence exacte de la transaction" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-mono outline-none"/></details><button disabled={blocked} onClick={verify} className="mt-3 w-full rounded-2xl bg-emerald-700 px-6 py-3 font-black text-white disabled:opacity-50">{busy?"Actualisation…":"Actualiser le statut"}</button>{sharedSmsStatus&&<p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs font-semibold leading-relaxed text-slate-700">{sharedSmsStatus}</p>}</div>}{accountReady&&current&&<div className="mx-auto mt-8 max-w-xl rounded-2xl bg-white p-4 text-center text-sm font-bold text-slate-700">{current.status==="PENDING" ? ("Plan actuel : " + (current.plan || "FREE") + " · demande " + (current.requestedPlan || current.planCode) + " enregistrée. Vous pouvez continuer à utiliser Jobly ; la confirmation est automatique.") : ("Plan actuel : " + current.plan + " · statut " + current.status)}</div>}{message&&<p className="mx-auto mt-5 max-w-2xl rounded-2xl bg-amber-50 p-4 text-center text-sm font-bold text-amber-900">{message}</p>}
  </div></main>;
}
