"use client";
import dynamic from "next/dynamic";
import {useEffect,useState} from "react";
import manifest from "@/assets/jia/ultra/runtime-candidate.json";
import {resolveUltraCandidate} from "@/lib/jia/ultraRuntime";
import {isJoblyAndroidShellAvailable} from "@/lib/jia/android-bridge";
import JiaPresenceMark from "@/components/JiaPresenceMark";
import type {GuideDirection} from "@/lib/jia/ultraRig";
import type {VisemeCue} from "@/lib/jia/ultraVisemes";
const Stage=dynamic(()=>import("./JiaUltraStage"),{ssr:false});
const candidate=resolveUltraCandidate(manifest);
export default function JiaFloatingUltra({direction,intent="idle",speaking,listening,active=true,speech}:{direction?:GuideDirection;intent?:string;speaking:boolean;listening:boolean;active?:boolean;speech?:{cues:readonly VisemeCue[];audioMs:()=>number}}){
 const [android,setAndroid]=useState(false);
 useEffect(()=>{setAndroid(isJoblyAndroidShellAvailable());},[]);
 // The marker is not a face. No asset is loaded until the approved manifest exists.
 if(!android||!candidate||!active)return <JiaPresenceMark size={direction?"md":"lg"} speaking={speaking} listening={listening}/>;
 return <Stage candidate={candidate} compact direction={direction} intent={intent} active={active} speech={speaking&&active?speech:undefined}/>;
}
