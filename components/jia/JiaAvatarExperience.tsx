"use client";
import dynamic from "next/dynamic";
import {useEffect,useState} from "react";
import JiaPresenceMark from "@/components/JiaPresenceMark";
import {JIA3DErrorBoundary} from "@/components/JIA/JIAFallback";
const Avatar=dynamic(()=>import("@/components/JIA/JIA3D"),{ssr:false,loading:()=> <JiaPresenceMark size="lg"/>});
export default function JiaAvatarExperience({speaking,listening}:{speaking:boolean;listening:boolean}){
 const [enabled,setEnabled]=useState(false);const [visible,setVisible]=useState(true);const [reduced,setReduced]=useState(false);
 useEffect(()=>{const mq=matchMedia("(prefers-reduced-motion: reduce)");const update=()=>setReduced(mq.matches);const visibility=()=>setVisible(!document.hidden);update();visibility();mq.addEventListener("change",update);document.addEventListener("visibilitychange",visibility);return()=>{mq.removeEventListener("change",update);document.removeEventListener("visibilitychange",visibility);};},[]);
 return <div className="grid min-w-0 gap-1"><button type="button" aria-pressed={enabled} disabled={reduced} onClick={()=>setEnabled(v=>!v)} className="min-h-11 rounded-full border border-white/20 px-3 text-xs font-bold text-white">{enabled?"Présence légère":"Voir J’IA en 3D"}</button>{enabled&&visible&&!reduced&&<div className="relative h-44 w-full max-w-[220px] rounded-2xl bg-[#0a1931]" data-jia-3d-preview><JIA3DErrorBoundary fallback={<JiaPresenceMark size="lg" speaking={speaking} listening={listening}/> }><Avatar speaking={speaking}/></JIA3DErrorBoundary></div>}</div>;
}
