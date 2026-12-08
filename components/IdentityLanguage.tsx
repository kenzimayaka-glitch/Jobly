"use client";
import {useEffect,useState} from "react";
export type IdentityLanguage="fr"|"en";
export function useIdentityLanguage(){
 const [language,setLanguage]=useState<IdentityLanguage>("fr");
 useEffect(()=>{try{if(localStorage.getItem("jobly-lang")==="en")setLanguage("en");}catch{}},[]);
 function change(next:IdentityLanguage){setLanguage(next);try{localStorage.setItem("jobly-lang",next);}catch{}}
 return {language,change,t:(fr:string,en:string)=>language==="fr"?fr:en};
}
export function IdentityLanguageToggle({language,change}:{language:IdentityLanguage;change:(next:IdentityLanguage)=>void}){
 return <div className="flex justify-end gap-2" aria-label="Language / Langue">{(["fr","en"] as const).map(item=><button key={item} type="button" aria-pressed={language===item} onClick={()=>change(item)} className="rounded-full border px-3 py-1 text-xs font-bold">{item.toUpperCase()}</button>)}</div>;
}
