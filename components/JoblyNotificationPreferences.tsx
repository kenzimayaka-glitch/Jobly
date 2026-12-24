"use client";
import {useEffect,useRef,useState} from "react";
import {getJoblySessionManager} from "@/lib/session-manager";
import {useI18n} from "@/lib/i18n";
const labels:Record<string,[string,string]>={
 matching:["Offres et talents compatibles à 90 %","Offers and talents with ≥90% compatibility"],
 applications:["Suivi des candidatures","Application updates"],recruitment:["Recrutement et entretiens","Recruitment and interviews"],
 messages:["Messages","Messages"],support:["Assistance","Support"],billing:["Paiements et abonnements","Billing and subscriptions"],
 security:["Sécurité du compte","Account security"],events:["Événements et formations","Events and training"],community:["Communautés","Communities"],
 jia:["J’IA","J’IA"],updates:["Mises à jour","App updates"],other:["Autres notifications","Other notifications"]
};
export default function JoblyNotificationPreferences(){
 const {lang}=useI18n(),en=lang==="en";
 const [settings,setSettings]=useState<Record<string,boolean>|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const generation=useRef(0);
 useEffect(()=>{const g=++generation.current;
   getJoblySessionManager().authenticatedFetch("/api/notifications/preferences",{cache:"no-store"}).then(async r=>{
     if(!r.ok)throw Error();const result=await r.json();if(g===generation.current)setSettings(result.preferences);
   }).catch(()=>{if(g===generation.current)setError(en?"Preferences unavailable.":"Préférences indisponibles.");});
   return()=>{generation.current++};
 },[en]);
 async function update(key:string,value:boolean){
  if(busy)return;const g=generation.current;setBusy(true);setError("");
  try{const r=await getJoblySessionManager().authenticatedFetch("/api/notifications/preferences",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({[key]:value})});
   if(!r.ok)throw Error();const result=await r.json();if(g===generation.current)setSettings(result.preferences);
  }catch{if(g===generation.current)setError(en?"Could not save. Please try again.":"Enregistrement indisponible. Réessayez.");}
  finally{if(g===generation.current)setBusy(false);}
 }
 return <details className="alpha-candidate-card rounded-2xl border p-4">
 <summary className="cursor-pointer font-bold py-2">{en?"Notification preferences":"Préférences de notifications"}</summary>
 <p className="text-sm mt-2">{en?"Choose your phone alerts. The account inbox retains existing activity history. Enable phone alerts on the Android device.":"Choisissez les alertes de votre téléphone. Le centre Jobly conserve l’historique existant. Activez les notifications téléphone depuis l’app Android."}</p>
 {settings&&<div className="divide-y mt-2">{Object.entries(labels).map(([key,words])=><label key={key} className="flex min-h-12 gap-4 items-center justify-between"><span>{words[en?1:0]}</span><input type="checkbox" checked={settings[key]!==false} disabled={busy} onChange={e=>void update(key,e.target.checked)}/></label>)}
 <button type="button" disabled={busy||settings.push!==true} onClick={()=>void update("push",false)} className="alpha-filter min-h-11 border rounded-full px-3 mt-3">{en?"Turn off phone alerts on all devices":"Désactiver les alertes téléphone sur tous les appareils"}</button></div>}
 {error&&<p role="alert" className="mt-2">{error}</p>}
 </details>
}
