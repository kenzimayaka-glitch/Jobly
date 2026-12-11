"use client";
import { useEffect, useRef, useState } from "react";
import {useIdentityLanguage,IdentityLanguageToggle} from "@/components/IdentityLanguage";
import AuthExperienceShell from "@/components/AuthExperienceShell";
import { validateRecoveryPassword, isRecoveryCode, EMAIL_OTP_MAX_LENGTH } from "@/lib/recovery-policy";

const field = "h-[52px] w-full rounded-2xl border border-slate-300 bg-white px-4 text-slate-900 outline-none focus:ring-2 focus:ring-blue-500";
const primary = "h-[52px] w-full rounded-2xl bg-[#FFDE00] font-extrabold text-[#0A1931] disabled:opacity-50";
export default function RecoveryPage() {
  const {language,change,t}=useIdentityLanguage();
  const [stage, setStage] = useState<"request"|"verify"|"reset"|"done">("request");
  const [mode, setMode] = useState<"password"|"identifier">("password");
  const [email, setEmail] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [recovered, setRecovered] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const [nativeAvailable, setNativeAvailable] = useState(false);
  const nativeOpened=useRef(false);
  useEffect(()=>{
    const bridge=(window as unknown as {joblyNativeRecovery?:{postMessage:(value:string)=>void;onmessage?:((event:MessageEvent)=>void)|null}}).joblyNativeRecovery;
    const exact=()=>window.top===window&&location.pathname==="/auth/recovery"&&!location.search&&!location.hash;
    const available=exact()&&typeof bridge?.postMessage==="function";
    setNativeAvailable(available);if(!available||!bridge)return;
    const send=()=>{if(!exact())return;let lang="fr";try{if(localStorage.getItem("jobly-lang")==="en")lang="en";}catch{}bridge.postMessage("open:"+lang+":"+(process.env.NEXT_PUBLIC_JOBLY_RECOVERY_CODE_ENABLED==="true"?"enabled":"disabled"));};
    const receive=(event:MessageEvent)=>{if(!exact())return;const value=String(event.data);if(value==="lang:fr"||value==="lang:en"){try{localStorage.setItem("jobly-lang",value.slice(5));}catch{}}};
    bridge.onmessage=receive;
    const timer=window.setTimeout(()=>{if(!nativeOpened.current){nativeOpened.current=true;try{send();}catch{}}},0);
    return()=>{window.clearTimeout(timer);if(bridge.onmessage===receive)bridge.onmessage=null;};
  },[]);
  function openNativeRecovery() { const bridge = (window as unknown as {joblyNativeRecovery?: {postMessage: (value: string) => void}}).joblyNativeRecovery; if (!busy && stage === "request" && process.env.NEXT_PUBLIC_JOBLY_RECOVERY_CODE_ENABLED==="true") bridge?.postMessage("open:"+language+":enabled"); }
  async function submit(action: string) {
    if (busy) return;
    setBusy(true); setMessage("");
    try {
      if (action === "verify" && !isRecoveryCode(code)) throw new Error(t("Saisissez le code de 6 à 10 chiffres reçu par e-mail.","Enter the 6–10 digit code received by email."));
      if (action === "reset") {
        const invalid = validateRecoveryPassword(password);
        if (invalid) throw new Error(invalid);
        if (password !== confirmation) throw new Error("Les mots de passe ne correspondent pas.");
      }
      const payload = action === "request" ? {action,email,identifier,mode} : action === "verify" ? {action,code} : {action,password,confirmation};
      const response = await fetch("/api/auth/recovery", { method:"POST", credentials:"same-origin", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload), cache:"no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Réessayez.");
      if (action === "request") { setCode(""); setStage("verify"); setMessage(language==="en"?"If the information matches an account, a recovery email will be sent.":data.message); }
      else if (action === "verify") {
        setCode("");
        if (data.identifier) { setRecovered(data.identifier); setStage("done"); }
        else if (data.verified) setStage("reset");
        else throw new Error("Vérification non confirmée.");
      } else if (data.changed) {
        setPassword(""); setConfirmation(""); setStage("done");
        setMessage(data.revocationConfirmed ? t("Mot de passe réinitialisé. Reconnectez-vous.","Password reset. Sign in again.") : t("Mot de passe modifié. La révocation complète des anciennes sessions n’a pas été confirmée ; contactez l’assistance.","Password changed. Full session revocation was not confirmed; contact support."));
      } else throw new Error("Modification non confirmée.");
    } catch (error) { setMessage(language==="en"?"Recovery failed. Check your details or try again.":error instanceof Error ? error.message : "Service indisponible."); }
    finally { setBusy(false); }
  }
  const titles = { request:t("Retrouvez votre accès","Recover your access"), verify:t("Vérifiez votre identité","Verify your identity"), reset:t("Nouveau mot de passe","New password"), done:t("Récupération terminée","Recovery completed") };
  return <main><AuthExperienceShell language={language} headerAction={<IdentityLanguageToggle language={language} change={change}/>} eyebrow={t("RÉCUPÉRATION JOBLY","JOBLY RECOVERY")} title={titles[stage]} description={stage==="request"?t("Utilisez l’adresse e-mail vérifiée associée à votre compte.","Use the verified email linked to your account."):stage==="verify"?t("Saisissez le code reçu par e-mail.","Enter the code received by email."):stage==="reset"?t("Choisissez un nouveau mot de passe, sans ressaisir l’ancien.","Choose a new password without entering the old one."):t("Retournez à la connexion.","Return to sign-in.")}>
    {process.env.NEXT_PUBLIC_JOBLY_RECOVERY_CODE_ENABLED !== "true" ? <><p>{t("La récupération par code sera disponible après validation du service d’envoi.","Code recovery is not available yet.")}</p><a className="text-blue-700 underline" href="/?screen=forgot">{t("Récupérer par lien e-mail","Recover using an email link")}</a></> :
    <form className="flex flex-col gap-4" onSubmit={e=>{e.preventDefault(); if(stage!=="done") void submit(stage);}}>
      {stage==="request" && <>
        {nativeAvailable && <button type="button" onClick={openNativeRecovery} disabled={busy} className="min-h-12 text-blue-700 underline">Récupération sur Android</button>}
        <label className="block">{t("Votre besoin","What do you need?")}<select className={field} value={mode} onChange={e=>{setMode(e.target.value==="identifier"?"identifier":"password");setIdentifier("");}}><option value="password">{t("Mot de passe oublié","Forgot password")}</option><option value="identifier">{t("Identifiant oublié","Forgot identifier")}</option></select></label>
        {mode==="password" && <label>{t("Identifiant (facultatif)","Identifier (optional)")}<input className={field} value={identifier} onChange={e=>setIdentifier(e.target.value)} autoComplete="username" maxLength={40}/></label>}
        <label>{t("Adresse e-mail","Email address")}<input className={field} required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
        <button className={primary} disabled={busy}>{t("Recevoir le code","Receive code")}</button>
      </>}
      {stage==="verify" && <><label>{t("Code reçu par e-mail (6 à 10 chiffres)","Email code (6–10 digits)")}<input className={field} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,EMAIL_OTP_MAX_LENGTH))} required maxLength={EMAIL_OTP_MAX_LENGTH}/></label><button className={primary} disabled={busy}>{t("Vérifier","Verify")}</button><button type="button" disabled={busy} onClick={()=>void submit("request")}>{t("Renvoyer le code","Resend code")}</button></>}
      {stage==="reset" && <><label>{t("Nouveau mot de passe","New password")}<input className={field} type={visible?"text":"password"} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} required/></label><label>{t("Confirmer le mot de passe","Confirm password")}<input className={field} type={visible?"text":"password"} autoComplete="new-password" value={confirmation} onChange={e=>setConfirmation(e.target.value)} required/></label><button type="button" onClick={()=>setVisible(!visible)}>{visible?t("Masquer","Hide"):t("Afficher","Show")} {t("les mots de passe","passwords")}</button><p className="text-sm">{t("8 caractères minimum.","At least 8 characters.")}</p><button className={primary} disabled={busy}>{t("Enregistrer","Save")}</button></>}
      {stage==="done" && recovered && <p>{t("Votre identifiant :","Your identifier:")} <strong>{recovered}</strong></p>}
      {message && <p role="status" aria-live="polite" className="text-sm">{message}</p>}
      <a className="text-center text-blue-700 underline" href="/?screen=login">{t("Retour à la connexion","Back to sign in")}</a>
    </form>}
  </AuthExperienceShell></main>;
}
