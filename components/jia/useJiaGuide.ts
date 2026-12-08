"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {GUIDE_FADE_MS,guideSelector,guidePlacement,type GuidePlacement,type GuideRect} from "@/lib/jia/guidePlacement";
export type ActiveGuide={rect:GuideRect;placement:GuidePlacement;id:string;label:string};
export function useJiaGuide(path:string,allowed:boolean,proactive:boolean,viewportRef:React.RefObject<HTMLDivElement|null>){
 const [guide,setGuide]=useState<ActiveGuide|null>(null);
 const [phase,setPhase]=useState<"idle"|"out"|"guide"|"return">("idle");
 const phaseRef=useRef(phase);phaseRef.current=phase;
 const timers=useRef<number[]>([]);
 const clear=useCallback(()=>{timers.current.forEach(t=>window.clearTimeout(t));timers.current=[];},[]);
 const cancel=useCallback((immediate=false)=>{
  clear();setGuide(null);
  if(immediate||phaseRef.current==="idle"){setPhase("idle");return;}
  setPhase("return");timers.current.push(window.setTimeout(()=>setPhase("idle"),GUIDE_FADE_MS));
 },[clear]);
 const start=useCallback((id:string)=>{
  if(!allowed||!proactive||document.hidden||phaseRef.current!=="idle")return false;
  // Only stable, app-authored semantic control IDs on an exact route.
  const selector=guideSelector(id,path);if(!selector)return false;
  const matches=document.querySelectorAll<HTMLElement>(selector);if(matches.length!==1)return false;
  const target=matches[0];
  if(!target.matches("button,a[href],[role=button]")||target.matches(":disabled,[aria-disabled=true]")||target.closest("[inert],[aria-hidden=true],[role=dialog],form[data-sensitive]"))return false;
  if(document.activeElement?.matches("input,textarea,select,[contenteditable=true]"))return false;
  const bounds=viewportRef.current?.getBoundingClientRect(),r=target.getBoundingClientRect();
  if(!bounds||!target.isConnected||getComputedStyle(target).visibility!=="visible"||getComputedStyle(target).display==="none"||target.getClientRects().length===0)return false;
  const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!hit||!target.contains(hit))return false;
  const rect={left:r.left,top:r.top,width:r.width,height:r.height};
  const placement=guidePlacement(rect,bounds,96);if(!placement)return false;
  const label=(target.getAttribute("aria-label")||target.textContent||"").trim().slice(0,100);if(!label)return false;
  clear();setPhase("out");
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  timers.current.push(window.setTimeout(()=>{
   if(!target.isConnected||target.matches(":disabled,[aria-disabled=true]")){cancel(true);return;}
   setGuide({rect,placement,id,label});setPhase("guide");
   timers.current.push(window.setTimeout(()=>cancel(reduced),4000));
  },reduced?0:GUIDE_FADE_MS));
  return true;
 },[allowed,proactive,path,viewportRef,clear,cancel]);
 useEffect(()=>{cancel(true);},[path,allowed,proactive,cancel]);
 useEffect(()=>{
  const interrupt=()=>cancel(true);
  const key=(e:KeyboardEvent)=>{if(e.key==="Escape"||e.key==="Tab")interrupt();};
  window.addEventListener("pointerdown",interrupt,true);window.addEventListener("scroll",interrupt,true);window.addEventListener("resize",interrupt);window.addEventListener("keydown",key);document.addEventListener("visibilitychange",interrupt);document.addEventListener("focusin",interrupt);
  return()=>{clear();window.removeEventListener("pointerdown",interrupt,true);window.removeEventListener("scroll",interrupt,true);window.removeEventListener("resize",interrupt);window.removeEventListener("keydown",key);document.removeEventListener("visibilitychange",interrupt);document.removeEventListener("focusin",interrupt);};
 },[clear,cancel]);
 useEffect(()=>{if(!guide)return;const selector=guideSelector(guide.id,path);if(!selector)return;const interval=window.setInterval(()=>{const target=document.querySelector<HTMLElement>(selector);if(!target||target.matches(":disabled,[aria-disabled=true]")){cancel(true);return;}const r=target.getBoundingClientRect();const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!hit||!target.contains(hit)||Math.abs(r.left-guide.rect.left)>2||Math.abs(r.top-guide.rect.top)>2||Math.abs(r.width-guide.rect.width)>2||Math.abs(r.height-guide.rect.height)>2)cancel(true);},150);return()=>window.clearInterval(interval);},[guide,path,cancel]);
 return {guide,phase,start,cancel};
}
