"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {getSupabaseClient} from "@/lib/supabase";
import {getJoblyDeviceHeaders} from "@/lib/device-identity";

type Photo={url:string|null;heroUrl:string|null;visibility:"PRIVATE"|"PUBLIC";hasPhoto:boolean;legacy:boolean};
export default function ProfilePhotoPrivacy(){
 const [photo,setPhoto]=useState<Photo|null>(null),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const busyRef=useRef(false);
 const call=useCallback(async(method="GET",body?:FormData|Record<string,unknown>)=>{
  const session=(await getSupabaseClient().auth.getSession()).data.session;
  if(!session)throw Error("Session requise.");
  const headers:Record<string,string>={Authorization:"Bearer "+session.access_token,...getJoblyDeviceHeaders()};
  if(body&&!(body instanceof FormData))headers["Content-Type"]="application/json";
  const r=await fetch("/api/auth/profile-photo",{method,headers,cache:"no-store",body:body instanceof FormData?body:body?JSON.stringify(body):undefined});
  const d=await r.json();if(!r.ok)throw Error(d.message??"Photo indisponible.");
  return d as Photo;
 },[]);
 useEffect(()=>{
  let active=true;
  const load=async()=>{if(busyRef.current)return;try{const d=await call();if(active&&!busyRef.current)setPhoto(d)}catch(e){if(active)setMessage(e instanceof Error?e.message:"Photo indisponible.")}};
  void load();const timer=window.setInterval(()=>{if(document.visibilityState==="visible")void load()},45000);
  return()=>{active=false;window.clearInterval(timer)};
 },[call]);
 async function change(method:string,body:FormData|Record<string,unknown>){
  if(busyRef.current)return;busyRef.current=true;setBusy(true);setMessage("");
  try{const d=await call(method,body);setPhoto(d);setConsent(false);setMessage(d.visibility==="PUBLIC"?"Photo publiée avec votre consentement.":"Votre photo est privée.")}
  catch(e){setMessage(e instanceof Error?e.message:"Modification impossible.")}
  finally{busyRef.current=false;setBusy(false)}
 }
 return <section className="mx-auto my-4 max-w-5xl rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm" aria-label="Confidentialité de la photo">
  <h2 className="text-lg font-bold">Photo et confidentialité</h2>
  <p className="mt-1 text-sm text-slate-600">Votre photo est privée par défaut. Une nouvelle photo n'est jamais publiée automatiquement.</p>
  <div className="mt-3 flex flex-wrap items-center gap-3">
   {photo?.url&&<img src={photo.url} alt="Votre photo de profil" className="h-20 w-20 rounded-full object-cover" referrerPolicy="no-referrer"/>}
   <div className="min-w-0 flex-1"><p className="font-semibold">{photo?.visibility==="PUBLIC"?"Publique — consentement actif":"Privée"}</p>
   {photo?.legacy&&<p className="text-sm">Importez une nouvelle photo pour pouvoir la publier.</p>}
   <label className="mt-2 block text-sm font-medium">Choisir une photo (JPEG, PNG, WebP)
   <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} className="mt-1 block w-full text-sm" onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(!file)return;const f=new FormData();f.append("photo",file);f.append("kind","profile");void change("POST",f)}}/></label></div>
  </div>
  {photo?.hasPhoto&&!photo.legacy&&photo.visibility!=="PUBLIC"&&<div className="mt-3 space-y-2">
   <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)} className="mt-1"/>J'accepte que ma photo soit accessible publiquement sur JOBLY. Je peux retirer ce consentement à tout moment.</label>
   <button type="button" disabled={busy||!consent} onClick={()=>void change("PATCH",{visibility:"PUBLIC",consent:true})} className="rounded-lg bg-slate-900 px-4 py-2 text-white disabled:opacity-50">Publier ma photo</button>
  </div>}
  {photo?.visibility==="PUBLIC"&&<button type="button" disabled={busy} onClick={()=>void change("PATCH",{visibility:"PRIVATE"})} className="mt-3 rounded-lg border border-slate-300 px-4 py-2 font-semibold">Retirer mon consentement</button>}
  <p role="status" className="mt-2 text-sm text-slate-700">{busy?"Enregistrement…":message}</p>
 </section>
}
