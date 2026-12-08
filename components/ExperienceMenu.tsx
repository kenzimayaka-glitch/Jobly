"use client";
import {useEffect,useRef} from "react";
import {useRouter} from "next/navigation";
import {X} from "lucide-react";
export type ExperienceMenuItem={label:string;href?:string;onSelect?:()=>void;disabled?:boolean;id?:string};
export default function ExperienceMenu({open,onClose,items,title,side="left"}:{open:boolean;onClose:()=>void;items:ExperienceMenuItem[];title:string;side?:"left"|"right"}){
 const ref=useRef<HTMLDialogElement>(null);const router=useRouter();
 const touch=useRef<{x:number;y:number}|null>(null);
 useEffect(()=>{const d=ref.current;if(!d)return;if(open&&!d.open)d.showModal();else if(!open&&d.open)d.close();},[open]);
 return <dialog ref={ref} className={"jobly-experience-menu jobly-experience-menu-"+side} aria-label={title} onTouchStart={e=>{if(!window.joblyAndroid)return;if(e.touches.length===1)touch.current={x:e.touches[0].clientX,y:e.touches[0].clientY};}} onTouchEnd={e=>{const start=touch.current;touch.current=null;if(!start||!e.changedTouches.length)return;const p=e.changedTouches[0];const dx=p.clientX-start.x,dy=p.clientY-start.y;if(Math.abs(dy)<45&&(side==="left"?dx < -90:dx > 90))onClose();}} onTouchCancel={()=>{touch.current=null;}} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===ref.current)onClose();}}>
 <div className="jobly-menu-content"><header className="flex items-center justify-between gap-4"><h2 className="text-xl font-bold">{title}</h2><button type="button" aria-label="Fermer" className="jobly-menu-button" onClick={onClose}><X size={21}/></button></header>
 <nav aria-label={title} className="mt-5 grid gap-2">{items.map(item=><button key={item.id??item.href??item.label} type="button" disabled={item.disabled} className="jobly-menu-link disabled:opacity-50" onClick={()=>{onClose();if(item.onSelect)item.onSelect();else if(item.href)router.push(item.href);}}>{item.label}</button>)}</nav></div>
 </dialog>;
}
