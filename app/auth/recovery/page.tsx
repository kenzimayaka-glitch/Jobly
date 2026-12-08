"use client";
import { useState } from "react";
import AuthExperienceShell from "@/components/AuthExperienceShell";
import { validateRecoveryPassword, isRecoveryCode } from "@/lib/recovery-policy";

const field = "h-[52px] w-full rounded-2xl border border-slate-300 bg-white px-4 text-slate-900 outline-none focus:ring-2 focus:ring-blue-500";
const primary = "h-[52px] w-full rounded-2xl bg-[#FFDE00] font-extrabold text-[#0A1931] disabled:opacity-50";
export default function RecoveryPage() {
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
  async function submit(action: string) {
    if (busy) return;
    setBusy(true); setMessage("");
    try {
      if (action === "verify" && !isRecoveryCode(code)) throw new Error("Saisissez six chiffres.");
      if (action === "reset") {
        const invalid = validateRecoveryPassword(password);
        if (invalid) throw new Error(invalid);
        if (password !== confirmation) throw new Error("Les mots de passe ne correspondent pas.");
      }
      const payload = action === "request" ? {action,email,identifier,mode} : action === "verify" ? {action,code} : {action,password,confirmation};
      const response = await fetch("/api/auth/recovery", { method:"POST", credentials:"same-origin", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload), cache:"no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Réessayez.");
      if (action === "request") { setCode(""); setStage("verify"); setMessage(data.message); }
      else if (action === "verify") {
        setCode("");
        if (data.identifier) { setRecovered(data.identifier); setStage("done"); }
        else if (data.verified) setStage("reset");
        else throw new Error("Vérification non confirmée.");
      } else if (data.changed) {
        setPassword(""); setConfirmation(""); setStage("done");
        setMessage(data.revocationConfirmed ? "Mot de passe réinitialisé. Reconnectez-vous." : "Mot de passe modifié. La révocation complète des anciennes sessions n’a pas été confirmée ; contactez l’assistance.");
      } else throw new Error("Modification non confirmée.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Service indisponible."); }
    finally { setBusy(false); }
  }
  const titles = { request:"Retrouvez votre accès", verify:"Vérifiez votre identité", reset:"Nouveau mot de passe", done:"Récupération terminée" };
  return <main><AuthExperienceShell eyebrow="RÉCUPÉRATION JOBLY" title={titles[stage]} description={stage==="request"?"Utilisez l’adresse e-mail vérifiée associée à votre compte.":stage==="verify"?"Saisissez le code reçu par e-mail.":stage==="reset"?"Choisissez un nouveau mot de passe, sans ressaisir l’ancien.":"Retournez à la connexion."}>
    {process.env.NEXT_PUBLIC_JOBLY_RECOVERY_CODE_ENABLED !== "true" ? <><p>La récupération par code sera disponible après validation du service d’envoi.</p><a className="text-blue-700 underline" href="/?screen=forgot">Récupérer par lien e-mail</a></> :
    <form className="flex flex-col gap-4" onSubmit={e=>{e.preventDefault(); if(stage!=="done") void submit(stage);}}>
      {stage==="request" && <>
        <label className="block">Votre besoin<select className={field} value={mode} onChange={e=>{setMode(e.target.value==="identifier"?"identifier":"password");setIdentifier("");}}><option value="password">Mot de passe oublié</option><option value="identifier">Identifiant oublié</option></select></label>
        {mode==="password" && <label>Identifiant (facultatif)<input className={field} value={identifier} onChange={e=>setIdentifier(e.target.value)} autoComplete="username" maxLength={40}/></label>}
        <label>Adresse e-mail<input className={field} required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
        <button className={primary} disabled={busy}>Recevoir le code</button>
      </>}
      {stage==="verify" && <><label>Code à 6 chiffres<input className={field} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,6))} required maxLength={6}/></label><button className={primary} disabled={busy}>Vérifier</button><button type="button" disabled={busy} onClick={()=>void submit("request")}>Renvoyer le code</button></>}
      {stage==="reset" && <><label>Nouveau mot de passe<input className={field} type={visible?"text":"password"} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} required/></label><label>Confirmer le mot de passe<input className={field} type={visible?"text":"password"} autoComplete="new-password" value={confirmation} onChange={e=>setConfirmation(e.target.value)} required/></label><button type="button" onClick={()=>setVisible(!visible)}>{visible?"Masquer":"Afficher"} les mots de passe</button><p className="text-sm">8 caractères minimum.</p><button className={primary} disabled={busy}>Enregistrer</button></>}
      {stage==="done" && recovered && <p>Votre identifiant : <strong>{recovered}</strong></p>}
      {message && <p role="status" aria-live="polite" className="text-sm">{message}</p>}
      <a className="text-center text-blue-700 underline" href="/?screen=login">Retour à la connexion</a>
    </form>}
  </AuthExperienceShell></main>;
}
