"use client";
import {useEffect,useRef,useState} from "react";
import {useIdentityLanguage,IdentityLanguageToggle} from "@/components/IdentityLanguage";
import FixedJoblyIdentifier from "@/components/FixedJoblyIdentifier";
import AuthExperienceShell from "@/components/AuthExperienceShell";
import {MANAGED_ACTIVATION_ENABLED,isActivationCode} from "@/lib/managed-activation-policy";
import {isProviderEmailOtp,EMAIL_OTP_MAX_LENGTH} from "@/lib/recovery-policy";
import {validateIdentitySetup} from "@/lib/identity-v2";
const field="h-[52px] w-full rounded-2xl border border-slate-300 bg-white px-4 text-slate-900 focus:ring-2 focus:ring-blue-500";
const action="h-[52px] w-full rounded-2xl bg-[#FFDE00] font-extrabold text-[#0A1931] disabled:opacity-50";
export default function ActivationPage(){
 const {language,change,t}=useIdentityLanguage();
 const [stage,setStage]=useState<"code"|"setup"|"contact"|"done">("code");
 const [identifier,setIdentifier]=useState("");
 const [code,setCode]=useState("");
 const [password,setPassword]=useState("");
 const [confirmation,setConfirmation]=useState("");
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 const [visible,setVisible]=useState(false);
 const [contactRequested,setContactRequested]=useState(false);
 const [nativeAvailable,setNativeAvailable]=useState(false);
  const nativeOpened=useRef(false);
  useEffect(()=>{
    const bridge=(window as unknown as {joblyNativeActivation?:{postMessage:(value:string)=>void;onmessage?:((event:MessageEvent)=>void)|null}}).joblyNativeActivation;
    const exact=()=>window.top===window&&location.pathname==="/auth/activation"&&!location.search&&!location.hash;
    const available=exact()&&typeof bridge?.postMessage==="function";
    setNativeAvailable(available);if(!available||!bridge)return;
    const send=()=>{if(!exact())return;let lang="fr";try{if(localStorage.getItem("jobly-lang")==="en")lang="en";}catch{}bridge.postMessage("open:"+lang+":"+(MANAGED_ACTIVATION_ENABLED?"enabled":"disabled"));};
    const receive=(event:MessageEvent)=>{if(!exact())return;const value=String(event.data);if(value==="lang:fr"||value==="lang:en"){try{localStorage.setItem("jobly-lang",value.slice(5));}catch{}}};
    bridge.onmessage=receive;
    const timer=window.setTimeout(()=>{if(!nativeOpened.current){nativeOpened.current=true;try{send();}catch{}}},0);
    return()=>{window.clearTimeout(timer);if(bridge.onmessage===receive)bridge.onmessage=null;};
  },[]);
 function openNativeActivation(){const bridge=(window as unknown as {joblyNativeActivation?:{postMessage:(value:string)=>void}}).joblyNativeActivation;if(!busy&&stage==="code"&&MANAGED_ACTIVATION_ENABLED)bridge?.postMessage("open:"+language+":enabled");}
 async function contact(requesting:boolean){
  if(busy)return;
  setBusy(true);setMessage("");
  try{
   if(!requesting&&!isProviderEmailOtp(code))throw Error(t("Saisissez le code reçu par e-mail (6 à 10 chiffres).","Enter the email code (6–10 digits)."));
   const response=await fetch("/api/auth/activation/contact",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",body:JSON.stringify(requesting?{action:"request",identifier}:{action:"verify",identifier,code})});
   const data=await response.json();if(!response.ok)throw Error(data.message||"Vérification impossible.");
   if(requesting){setContactRequested(true);setCode("");setMessage(language==="en"?"If your access is configured, an email code will be sent.":data.message);}
   else if(data.activated){setCode("");setStage("done");setMessage(t("Compte activé. Reconnectez-vous.","Account activated. Sign in again."));}
  }catch(e){setMessage(language==="en"?"Verification failed. Check your code or try again.":e instanceof Error?e.message:"Vérification impossible.");}finally{setBusy(false);}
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
   else if(stage==="setup"&&data.configured){setPassword("");setConfirmation("");setCode("");setIdentifier(data.identifier);setContactRequested(false);setStage("contact");setMessage(t("Confirmez votre adresse e-mail pour ouvrir votre accès.","Confirm your email to open your account."));}
   else throw new Error("Activation non confirmée.");
  }catch(e){setMessage(language==="en"?"Activation failed. Check your details or contact support.":e instanceof Error?e.message:"Activation impossible.");}
  finally{setBusy(false);}
 }
 return <main><AuthExperienceShell language={language} headerAction={<IdentityLanguageToggle language={language} change={change}/>} eyebrow={t("IDENTITÉ JOBLY","JOBLY IDENTITY")} title={stage==="code"?t("Première connexion","First sign-in"):stage==="setup"?t("Activez votre accès","Set up your access"):stage==="contact"?t("Confirmez votre e-mail","Confirm your email"):t("Compte activé","Account activated")} description={stage==="code"?t("Utilisez l’identifiant et le code remis en privé par votre référent.","Use the identifier and code privately provided by your administrator."):stage==="setup"?t("Personnalisez votre identifiant et choisissez votre mot de passe.","Customize your identifier and choose your password."):t("Retrouvez votre espace JOBLY.","Return to your JOBLY workspace.")}>
 {!MANAGED_ACTIVATION_ENABLED?<p>{t("Ce parcours n’est pas encore disponible.","This flow is not available yet.")}</p>:<form className="flex flex-col gap-4" onSubmit={e=>{e.preventDefault();if(stage==="contact")void contact(!contactRequested);else if(stage!=="done")void submit();}}>
 {stage==="code"&&<>{nativeAvailable&&<button type="button" disabled={busy} onClick={openNativeActivation} className="min-h-12 text-blue-700 underline">Activation sur Android</button>}<label>{t("Identifiant","Identifier")}<input className={field} autoComplete="username" value={identifier} onChange={e=>setIdentifier(e.target.value)} maxLength={40} required placeholder="JB-MENDOMO"/></label><label>{t("Code temporaire","Temporary code")}<input className={field} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,6))} required maxLength={6}/></label><button className={action} disabled={busy}>{t("Continuer","Continue")}</button></>}
 {stage==="code"&&<button type="button" disabled={busy} onClick={()=>{setCode("");setStage("contact");setContactRequested(false);setMessage("");}}>{t("J’ai déjà configuré mon compte : confirmer mon e-mail","I already set up my account: confirm email")}</button>}
 {stage==="contact"&&<><label>{t("Identifiant","Identifier")}<input className={field} autoComplete="username" value={identifier} onChange={e=>{setIdentifier(e.target.value);setContactRequested(false);setCode("");}} required maxLength={40}/></label>{contactRequested&&<label>{t("Code reçu par e-mail (6 à 10 chiffres)","Email code (6–10 digits)")}<input className={field} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,EMAIL_OTP_MAX_LENGTH))} required maxLength={EMAIL_OTP_MAX_LENGTH}/></label>}<button className={action} disabled={busy}>{contactRequested?t("Confirmer","Confirm"):t("Recevoir le code","Receive code")}</button>{contactRequested&&<button type="button" disabled={busy} onClick={()=>void contact(true)}>{t("Renvoyer le code","Resend code")}</button>}</>}
 {stage==="setup"&&<><FixedJoblyIdentifier label={t("Nouvel identifiant","New identifier")} value={identifier} onChange={setIdentifier} disabled={busy}/><label>{t("Nouveau mot de passe","New password")}<input className={field} type={visible?"text":"password"} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} required/></label><label>{t("Confirmer le mot de passe","Confirm password")}<input className={field} type={visible?"text":"password"} autoComplete="new-password" value={confirmation} onChange={e=>setConfirmation(e.target.value)} required/></label><button type="button" onClick={()=>setVisible(!visible)}>{visible?t("Masquer","Hide"):t("Afficher","Show")} {t("les mots de passe","passwords")}</button><p className="text-xs">{t("8 caractères minimum. Le préfixe JB- est conservé.","At least 8 characters. The JB- prefix stays fixed.")}</p><button className={action} disabled={busy}>{t("Activer mon compte","Set up my account")}</button></>}
 {message&&<p role="status" aria-live="polite" className="text-sm">{message}</p>}
 </form>}
 <a href="/?screen=login" className="mt-4 block text-center text-blue-700 underline">{t("Retour à la connexion","Back to sign in")}</a>
 </AuthExperienceShell></main>;
}
