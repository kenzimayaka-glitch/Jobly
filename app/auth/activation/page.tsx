"use client";
import {useState} from "react";
import AuthExperienceShell from "@/components/AuthExperienceShell";
import {MANAGED_ACTIVATION_ENABLED,isActivationCode} from "@/lib/managed-activation-policy";
import {validateIdentitySetup} from "@/lib/identity-v2";
const field="h-[52px] w-full rounded-2xl border border-slate-300 bg-white px-4 text-slate-900 focus:ring-2 focus:ring-blue-500";
const action="h-[52px] w-full rounded-2xl bg-[#FFDE00] font-extrabold text-[#0A1931] disabled:opacity-50";
export default function ActivationPage(){
 const [stage,setStage]=useState<"code"|"setup"|"contact"|"done">("code");
 const [identifier,setIdentifier]=useState("");
 const [code,setCode]=useState("");
 const [password,setPassword]=useState("");
 const [confirmation,setConfirmation]=useState("");
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 const [visible,setVisible]=useState(false);
 const [contactRequested,setContactRequested]=useState(false);
 async function contact(requesting:boolean){
  if(busy)return;
  setBusy(true);setMessage("");
  try{
   if(!requesting&&!isActivationCode(code))throw Error("Saisissez les six chiffres reçus.");
   const response=await fetch("/api/auth/activation/contact",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",body:JSON.stringify(requesting?{action:"request",identifier}:{action:"verify",identifier,code})});
   const data=await response.json();if(!response.ok)throw Error(data.message||"Vérification impossible.");
   if(requesting){setContactRequested(true);setCode("");setMessage(data.message);}
   else if(data.activated){setCode("");setStage("done");setMessage("Compte activé. Reconnectez-vous.");}
  }catch(e){setMessage(e instanceof Error?e.message:"Vérification impossible.");}finally{setBusy(false);}
 }
 async function submit(){
  if(busy)return;
  setBusy(true);setMessage("");
  try{
   const setup={identifier,password,confirmation};
   if(stage==="code"&&!isActivationCode(code))throw new Error("Saisissez les six chiffres du code.");
   if(stage==="setup"&&!validateIdentitySetup(setup).ok)throw new Error("Vérifiez votre identifiant et les deux mots de passe.");
   const response=await fetch("/api/auth/activation",{method:stage==="code"?"POST":"PUT",headers:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",body:JSON.stringify(stage==="code"?{identifier,code}:setup)});
   const data=await response.json();
   if(!response.ok)throw new Error(data.message||"Activation impossible.");
   if(stage==="code"&&data.verified){setCode("");setIdentifier(data.identifier);setStage("setup");}
   else if(stage==="setup"&&data.configured){setPassword("");setConfirmation("");setCode("");setIdentifier(data.identifier);setContactRequested(false);setStage("contact");setMessage("Confirmez votre adresse e-mail pour ouvrir votre accès.");}
   else throw new Error("Activation non confirmée.");
  }catch(e){setMessage(e instanceof Error?e.message:"Activation impossible.");}
  finally{setBusy(false);}
 }
 return <main><AuthExperienceShell eyebrow="IDENTITÉ JOBLY" title={stage==="code"?"Première connexion":stage==="setup"?"Activez votre accès":stage==="contact"?"Confirmez votre e-mail":"Compte activé"} description={stage==="code"?"Utilisez l’identifiant et le code remis en privé par votre référent.":stage==="setup"?"Personnalisez votre identifiant et choisissez votre mot de passe.":"Retrouvez votre espace JOBLY."}>
 {!MANAGED_ACTIVATION_ENABLED?<p>Ce parcours n’est pas encore disponible.</p>:<form className="flex flex-col gap-4" onSubmit={e=>{e.preventDefault();if(stage==="contact")void contact(!contactRequested);else if(stage!=="done")void submit();}}>
 {stage==="code"&&<><label>Identifiant<input className={field} autoComplete="username" value={identifier} onChange={e=>setIdentifier(e.target.value)} maxLength={40} required placeholder="JB-MENDOMO"/></label><label>Code temporaire<input className={field} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,6))} required maxLength={6}/></label><button className={action} disabled={busy}>Continuer</button></>}
 {stage==="code"&&<button type="button" onClick={()=>{setCode("");setStage("contact");setContactRequested(false);}}>J’ai déjà configuré mon compte : confirmer mon e-mail</button>}
 {stage==="contact"&&<><label>Identifiant<input className={field} autoComplete="username" value={identifier} onChange={e=>{setIdentifier(e.target.value);setContactRequested(false);setCode("");}} required maxLength={40}/></label>{contactRequested&&<label>Code reçu par e-mail<input className={field} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,6))} required maxLength={6}/></label>}<button className={action} disabled={busy}>{contactRequested?"Confirmer":"Recevoir le code"}</button>{contactRequested&&<button type="button" disabled={busy} onClick={()=>void contact(true)}>Renvoyer le code</button>}</>}
 {stage==="setup"&&<><label>Nouvel identifiant<input className={field} autoComplete="username" value={identifier} onChange={e=>setIdentifier(e.target.value)} required maxLength={40}/></label><label>Nouveau mot de passe<input className={field} type={visible?"text":"password"} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} required/></label><label>Confirmer le mot de passe<input className={field} type={visible?"text":"password"} autoComplete="new-password" value={confirmation} onChange={e=>setConfirmation(e.target.value)} required/></label><button type="button" onClick={()=>setVisible(!visible)}>{visible?"Masquer":"Afficher"} les mots de passe</button><p className="text-xs">8 caractères minimum. Le préfixe JB- est conservé.</p><button className={action} disabled={busy}>Activer mon compte</button></>}
 {message&&<p role="status" aria-live="polite" className="text-sm">{message}</p>}
 </form>}
 <a href="/?screen=login" className="mt-4 block text-center text-blue-700 underline">Retour à la connexion</a>
 </AuthExperienceShell></main>;
}
