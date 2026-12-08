"use client";
import {useEffect} from "react";
import {usePathname} from "next/navigation";
import {useAndroidAlphaNavigation} from "./useAndroidAlphaNavigation";

// Progressive, non-blocking motion only on existing Android card surfaces.
// Never hide content, animate focus targets, or alter the scroll position.
export default function AlphaScrollMotion(){
 const android=useAndroidAlphaNavigation();const path=usePathname();
 useEffect(()=>{
  if(!android||!path||!(/^(\/dashboard|\/jobs|\/career-os|\/candidatures|\/recruiter|\/partner|\/admin|\/institution|\/bons-plans\/mobility\/partner)(\/|$)/.test(path))||!window.IntersectionObserver)return;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  if(reduced.matches)return;
  const seen=new Set<Element>(),active=new Map<Element,Animation>();
  const io=new IntersectionObserver(entries=>{
   for(const entry of entries){
    const el=entry.target;
    if(!entry.isIntersecting){seen.delete(el);continue;}
    if(seen.has(el)||reduced.matches||document.hidden||el.contains(document.activeElement)||el.closest("dialog,[aria-modal=true],form"))continue;
    seen.add(el);
    if(typeof el.animate!=="function")continue;
    active.get(el)?.cancel();
    const anim=el.animate([{opacity:0.84,transform:"translateY(5px)"},{opacity:1,transform:"translateY(0)"}],{duration:220,easing:"cubic-bezier(.2,.75,.25,1)"});
    active.set(el,anim);anim.onfinish=()=>{if(active.get(el)===anim)active.delete(el);};
   }
  },{threshold:.15});
  const registered=new Set<Element>();
  const scan=()=>{for(const el of registered){if(!el.isConnected){io.unobserve(el);registered.delete(el);seen.delete(el);active.get(el)?.cancel();active.delete(el);}}
   for(const el of document.querySelectorAll("main .jobly-card-unified,main .talent-card")){if(!registered.has(el)){registered.add(el);io.observe(el);}}
  };
  let frame=0;const mo=new MutationObserver(()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;scan();});});
  const cancel=()=>{for(const anim of active.values())anim.cancel();active.clear();};
  scan();mo.observe(document.body,{childList:true,subtree:true});reduced.addEventListener("change",cancel);document.addEventListener("visibilitychange",cancel);
  return()=>{cancelAnimationFrame(frame);mo.disconnect();io.disconnect();cancel();reduced.removeEventListener("change",cancel);document.removeEventListener("visibilitychange",cancel);};
 },[android,path]);
 return null;
}
