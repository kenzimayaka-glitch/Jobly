"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {GUIDE_FADE_MS,guideSelector,guidePlacement,type GuidePlacement,type GuideRect} from "@/lib/jia/guidePlacement";
export type ActiveGuide={rect:GuideRect;placement:GuidePlacement;id:string;label:string};
type Phase="idle"|"out"|"guide"|"return";
function resolveGuide(id:string,path:string,viewport:HTMLDivElement|null):ActiveGuide|null{
 const selector=guideSelector(id,path);if(!selector)return null;
 const matches=document.querySelectorAll<HTMLElement>(selector);if(matches.length!==1)return null;
 const target=matches[0];
 if(!target.matches("button,a[href],[role=button]")||target.matches(":disabled,[aria-disabled=true]")||target.closest("[inert],[aria-hidden=true],[role=dialog],form[data-sensitive]"))return null;
 if(document.activeElement?.matches("input,textarea,select,[contenteditable=true]"))return null;
 const bounds=viewport?.getBoundingClientRect(),r=target.getBoundingClientRect();
 if(!bounds||!target.isConnected||getComputedStyle(target).visibility!=="visible"||getComputedStyle(target).display==="none"||target.getClientRects().length===0)return null;
 const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!hit||!target.contains(hit))return null;
 const rect={left:r.left,top:r.top,width:r.width,height:r.height};
 const placement=guidePlacement(rect,bounds,96);if(!placement)return null;
 const label=(target.getAttribute("aria-label")||target.textContent||"").trim().slice(0,100);if(!label)return null;
 return {rect,placement,id,label};
}
export function useJiaGuide(path:string,allowed:boolean,proactive:boolean,viewportRef:React.RefObject<HTMLDivElement|null>){
 const [guide,setGuide]=useState<ActiveGuide|null>(null);
 const [phase,setPhase]=useState<Phase>("idle");
 const [reduced,setReduced]=useState(false);
 const phaseRef=useRef<Phase>("idle");
 const timers=useRef<number[]>([]);
 const epoch=useRef(0);
 const transition=useCallback((next:Phase)=>{phaseRef.current=next;setPhase(next);},[]);
 const clear=useCallback(()=>{epoch.current++;timers.current.forEach(t=>window.clearTimeout(t));timers.current=[];},[]);
 const cancel=useCallback((immediate=false)=>{
  clear();setGuide(null);
  if(immediate||phaseRef.current==="idle"||window.matchMedia("(prefers-reduced-motion: reduce)").matches){transition("idle");return;}
  transition("return");timers.current.push(window.setTimeout(()=>transition("idle"),GUIDE_FADE_MS));
 },[clear,transition]);
 const start=useCallback((id:string)=>{
  if(!allowed||!proactive||document.hidden||phaseRef.current!=="idle")return false;
  if(!resolveGuide(id,path,viewportRef.current))return false;
  clear();const token=epoch.current;transition("out");
  const noMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  timers.current.push(window.setTimeout(()=>{
   if(token!==epoch.current)return;
   const fresh=resolveGuide(id,path,viewportRef.current);
   if(!fresh){cancel(true);return;}
   setGuide(fresh);transition("guide");
   timers.current.push(window.setTimeout(()=>{if(token===epoch.current)cancel(noMotion);},4000));
  },noMotion?0:GUIDE_FADE_MS));
  return true;
 },[allowed,proactive,path,viewportRef,clear,cancel,transition]);
 useEffect(()=>{cancel(true);},[path,allowed,proactive,cancel]);
 useEffect(()=>{
  const mq=window.matchMedia("(prefers-reduced-motion: reduce)");
  const update=()=>{setReduced(mq.matches);cancel(true);};update();mq.addEventListener("change",update);
  const interrupt=()=>cancel(true);
  const key=()=>interrupt();
  window.addEventListener("pointerdown",interrupt,true);window.addEventListener("scroll",interrupt,true);window.addEventListener("resize",interrupt);window.addEventListener("keydown",key);document.addEventListener("visibilitychange",interrupt);document.addEventListener("focusin",interrupt);
  return()=>{clear();mq.removeEventListener("change",update);window.removeEventListener("pointerdown",interrupt,true);window.removeEventListener("scroll",interrupt,true);window.removeEventListener("resize",interrupt);window.removeEventListener("keydown",key);document.removeEventListener("visibilitychange",interrupt);document.removeEventListener("focusin",interrupt);};
 },[clear,cancel]);
 useEffect(()=>{if(!guide)return;const interval=window.setInterval(()=>{const fresh=resolveGuide(guide.id,path,viewportRef.current);if(!fresh||["left","top","width","height"].some(k=>Math.abs(fresh.rect[k as keyof GuideRect]-guide.rect[k as keyof GuideRect])>2))cancel(true);},150);return()=>window.clearInterval(interval);},[guide,path,viewportRef,cancel]);
 return {guide,phase,start,cancel,reduced};
}
