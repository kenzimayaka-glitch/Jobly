"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { Search, SlidersHorizontal, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { getSupabaseClient } from "../lib/supabase";

type TalentHeroProps={photoUrl?:string|null;heroPhotoUrl?:string|null;firstName?:string;ownerKey?:string;alpha?:boolean};
type Portrait={key:string;url:string;cutout:boolean};
const MAX_PIXELS=16_000_000;
async function blobFrom(url:string,signal:AbortSignal){
  const r=await fetch(url,{credentials:"omit",cache:"no-store",signal});
  if(!r.ok)throw Error("Photo indisponible");
  const b=await r.blob();
  if(!b.type.startsWith("image/")||b.size>10*1024*1024)throw Error("Photo invalide");
  return b;
}
// The segmentation model supplies alpha ONLY. Original RGB values of opaque
// pixels come from the original photograph, not the model's rendered subject.
// No persistent derivative, photo upload, facial retouch or public publication.
async function applyAlpha(original:Blob,mask:Blob):Promise<Blob>{
  const src=await createImageBitmap(original);
  let alpha:ImageBitmap|undefined;
  try{
    alpha=await createImageBitmap(mask);
    if(src.width*src.height>MAX_PIXELS||src.width!==alpha.width||src.height!==alpha.height)throw Error("Masque incompatible");
    const canvas=document.createElement("canvas");canvas.width=src.width;canvas.height=src.height;
    const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)throw Error("Canvas indisponible");
    ctx.drawImage(alpha,0,0);
    const rgba=ctx.getImageData(0,0,src.width,src.height);
    let clear=0,solid=0;
    for(let i=3;i<rgba.data.length;i+=4){if(rgba.data[i]<16)clear++;if(rgba.data[i]>240)solid++;}
    const pixels=src.width*src.height;
    if(clear<pixels*.01||solid<pixels*.01)throw Error("Détourage inutilisable");
    ctx.clearRect(0,0,src.width,src.height);ctx.drawImage(src,0,0);
    const originalPixels=ctx.getImageData(0,0,src.width,src.height);
    for(let i=3;i<originalPixels.data.length;i+=4)originalPixels.data[i]=Math.round(originalPixels.data[i]*rgba.data[i]/255);
    ctx.putImageData(originalPixels,0,0);
    return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Détourage indisponible")),"image/png"));
  }finally{src.close();alpha?.close();}
}
export default function TalentHero({photoUrl,heroPhotoUrl,firstName="",ownerKey,alpha=false}:TalentHeroProps){
  const {lang}=useI18n(),en=lang==="en";
  const key=JSON.stringify([ownerKey??"",photoUrl??"",heroPhotoUrl??""]);
  const [portrait,setPortrait]=useState<Portrait|null>(null);
  const [animating,setAnimating]=useState(false);
  const played=useRef(false);
  useEffect(()=>{
    const controller=new AbortController();
    let active=true;
    const urls:string[]=[];
    const publish=(blob:Blob,cutout:boolean)=>{
      if(!active)return;
      const url=URL.createObjectURL(blob);urls.push(url);
      setPortrait({key,url,cutout});
    };
    const run=async()=>{
      if(!photoUrl||!ownerKey)return;
      try{
        const original=await blobFrom(photoUrl,controller.signal);
        if(!active)return;
        publish(original,false);
        let cutout:Blob|null=null;
        if(heroPhotoUrl){
          try{cutout=await applyAlpha(original,await blobFrom(heroPhotoUrl,controller.signal));}catch{/* expired or incompatible existing mask */}
        }
        if(!active)return;
        if(!cutout){
          const {removeBackground}=await import("@imgly/background-removal");
          if(!active)return;
          const mask=await removeBackground(original,{model:"isnet",output:{format:"image/png",quality:1}});
          if(!active)return;
          cutout=await applyAlpha(original,mask);
        }
        if(active){
          publish(cutout,true);
          if(!played.current){played.current=true;if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)setAnimating(true);}
        }
      }catch{/* keep authentic original or neutral empty state; never log signed URLs */}
    };
    const {data:{subscription}}=getSupabaseClient().auth.onAuthStateChange((event)=>{
      if(event==="SIGNED_OUT"){active=false;controller.abort();setPortrait(null);urls.forEach(URL.revokeObjectURL);}
    });
    void run();
    return()=>{active=false;controller.abort();subscription.unsubscribe();urls.forEach(URL.revokeObjectURL);};
  },[key,photoUrl,heroPhotoUrl,ownerKey]);
  const current=portrait?.key===key?portrait:null;
  const stageRef=useRef<HTMLDivElement>(null);
  const cutoutReady=Boolean(current?.cutout);
  useEffect(()=>{
    const stage=stageRef.current;
    if(!stage||!cutoutReady)return;
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    const dataSaver=window.matchMedia("(prefers-reduced-data: reduce)");
    const connection=(navigator as Navigator & {connection?:EventTarget & {saveData?:boolean}}).connection;
    let frame=0,visible=false;
    const reset=()=>{
      if(frame)cancelAnimationFrame(frame);
      frame=0;
      stage.style.removeProperty("--identity-depth");
      stage.style.removeProperty("--identity-angle");
    };
    const schedule=()=>{
      if(!visible||document.hidden||motion.matches||dataSaver.matches||connection?.saveData){reset();return;}
      if(frame)return;
      frame=requestAnimationFrame(()=>{
        frame=0;
        const rect=stage.getBoundingClientRect();
        const viewport=window.innerHeight;
        // Bidirectional, bounded and scroll-driven only: no idle animation loop.
        const progress=Math.max(-1,Math.min(1,(viewport/2-(rect.top+rect.height/2))/Math.max(1,viewport/2)));
        stage.style.setProperty("--identity-depth",String(progress));
        stage.style.setProperty("--identity-angle",String(progress*1.2)+"deg");
      });
    };
    if(typeof IntersectionObserver==="undefined")return;
    const observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);schedule();});
    observer.observe(stage);
    window.addEventListener("scroll",schedule,{passive:true,capture:true});
    window.addEventListener("resize",schedule,{passive:true});
    document.addEventListener("visibilitychange",schedule);
    motion.addEventListener("change",schedule);
    dataSaver.addEventListener("change",schedule);
    connection?.addEventListener("change",schedule);
    return()=>{
      observer.disconnect();
      window.removeEventListener("scroll",schedule,true);
      window.removeEventListener("resize",schedule);
      document.removeEventListener("visibilitychange",schedule);
      motion.removeEventListener("change",schedule);
      dataSaver.removeEventListener("change",schedule);
      connection?.removeEventListener("change",schedule);
      reset();
    };
  },[cutoutReady,key]);
  return <section className="jobly-identity-hero" aria-label={en?"Your professional space":"Votre espace professionnel"}>
    <div className="jobly-identity-copy" dir="auto">
      <p className="jobly-identity-greeting">{en?"Welcome":"Bonjour"}{firstName?", "+firstName:""} !</p>
      <h1>{en?"Your career deserves a real copilot.":"Votre carrière mérite un vrai copilote."}</h1>
      <p className="jobly-identity-description">{en?"Find opportunities, grow your skills and move forward with confidence.":"Je cherche, j’analyse, je prépare et je vous accompagne vers les meilleures opportunités."}</p>
      {alpha&&<Link href="/ai/companion" className="jobly-identity-assistant"><Sparkles size={18} aria-hidden="true"/>{en?"Talk to J’IA":"Parler à J’IA"}</Link>}
    </div>
    <div ref={stageRef} className={"jobly-identity-stage"+(current?.cutout?" is-cutout":"")+(current?.cutout&&animating?" is-revealing":"")} data-testid="talent-identity-stage" onAnimationEnd={e=>{if(e.animationName==="jobly-identity-reveal")setAnimating(false);}}>
      <div className="jobly-identity-halo" aria-hidden="true"/>
      <div className="jobly-identity-glass" aria-hidden="true"/>
      <div className="jobly-identity-glass second" aria-hidden="true"/>
      {current&&<img src={current.url} alt={en?"Your profile portrait":"Votre portrait de profil"} className="jobly-identity-portrait" decoding="async" onError={()=>setPortrait(p=>p?.url===current.url?null:p)}/>}
      {current?.cutout&&<div className="jobly-identity-orbit" aria-hidden="true"/>}
    </div>
    <form action="/jobs" method="get" className="jobly-identity-search">
      <Search size={20} aria-hidden="true"/>
      <input name="q" placeholder={en?"What job are you looking for?":"Quel poste recherchez-vous ?"} aria-label={en?"Search jobs":"Rechercher une offre"}/>
      <button type="submit" aria-label={en?"Search":"Rechercher"}><SlidersHorizontal size={20} aria-hidden="true"/></button>
    </form>
  </section>;
}
