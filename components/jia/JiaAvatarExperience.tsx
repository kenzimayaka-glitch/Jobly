"use client";
import dynamic from "next/dynamic";
import {useEffect,useState} from "react";
import {useI18n} from "@/lib/i18n";
const AVATAR_COPY={fr:["Avatar Ultra en préparation. Conversation et voix disponibles.","Présence légère","Voir J’IA en 3D"],en:["Ultra avatar in preparation. Conversation and voice available.","Lightweight presence","View J’IA in 3D"],ar:["تجري تهيئة الصورة الرمزية Ultra. المحادثة والصوت متاحان.","حضور مبسط","عرض J’IA بتقنية ثلاثية الأبعاد"],pt:["Avatar Ultra em preparação. Conversa e voz disponíveis.","Presença leve","Ver J’IA em 3D"],es:["Avatar Ultra en preparación. Conversación y voz disponibles.","Presencia ligera","Ver J’IA en 3D"],sw:["Avatar Ultra inaandaliwa. Mazungumzo na sauti vinapatikana.","Mwonekano mwepesi","Tazama J’IA katika 3D"]} as const;
import JiaPresenceMark from "@/components/JiaPresenceMark";
import runtimeCandidate from "@/assets/jia/ultra/runtime-candidate.json";
import {resolveUltraCandidate} from "@/lib/jia/ultraRuntime";
import {JIA_ULTRA_POLICY} from "@/lib/jia/ultraPolicy";
import {isJoblyAndroidShellAvailable} from "@/lib/jia/android-bridge";
import {JIA3DErrorBoundary} from "@/components/JIA/JIAFallback";
const UltraStage=dynamic(()=>import("@/components/jia/JiaUltraStage"),{ssr:false});
const ultraCandidate=resolveUltraCandidate(runtimeCandidate);
const Avatar=dynamic(()=>import("@/components/JIA/JIA3D"),{ssr:false,loading:()=> <JiaPresenceMark size="lg"/>});
import type {VisemeCue} from "@/lib/jia/ultraVisemes";
export default function JiaAvatarExperience({speaking,listening,speech}:{speaking:boolean;listening:boolean;speech?:{cues:readonly VisemeCue[];audioMs:()=>number}}){
 const {displayLanguage}=useI18n();
 const copy=AVATAR_COPY[displayLanguage];
 const [platform,setPlatform]=useState<"pending"|"android"|"web">("pending");
 useEffect(()=>{setPlatform(isJoblyAndroidShellAvailable()?"android":"web");},[]);
 const [enabled,setEnabled]=useState(false);const [visible,setVisible]=useState(true);const [reduced,setReduced]=useState(false);
 useEffect(()=>{const mq=matchMedia("(prefers-reduced-motion: reduce)");const update=()=>setReduced(mq.matches);const visibility=()=>setVisible(!document.hidden);update();visibility();mq.addEventListener("change",update);document.addEventListener("visibilitychange",visibility);return()=>{mq.removeEventListener("change",update);document.removeEventListener("visibilitychange",visibility);};},[]);
 if(platform==="pending")return null;
 // A04-P2: isolated Ultra stage, never legacy; runtime manifest stays null until release gate passes.
 if(platform==="android"&&ultraCandidate&&visible&&!reduced)return <UltraStage candidate={ultraCandidate} speech={speaking?speech:undefined}/>;
 if(platform==="android")return <p role="status" data-jia-ultra-status={JIA_ULTRA_POLICY.release} className="max-w-[150px] text-xs text-white/85">{copy[0]}</p>;
 return <div className="grid min-w-0 gap-1"><button type="button" aria-pressed={enabled} disabled={reduced} onClick={()=>setEnabled(v=>!v)} className="min-h-11 rounded-full border border-white/20 px-3 text-xs font-bold text-white">{enabled?copy[1]:copy[2]}</button>{enabled&&visible&&!reduced&&<div className="relative h-44 w-full max-w-[220px] rounded-2xl bg-[#0a1931]" data-jia-3d-preview><JIA3DErrorBoundary fallback={<JiaPresenceMark size="lg" speaking={speaking} listening={listening}/> }><Avatar speaking={speaking}/></JIA3DErrorBoundary></div>}</div>;
}
