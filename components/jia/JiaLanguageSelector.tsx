"use client";
import {useState} from "react";
import {useI18n} from "@/lib/i18n";
import {AFRICA_COUNTRY_LANGUAGES,AFRICA_LANGUAGES,CORE_LANGUAGES,countryLanguages,isCoreLanguage,voiceSupport,type AfricanLanguage} from "@/lib/i18n/africaLanguages";
export type LanguageMode="conversation"|"translation";
export default function JiaLanguageSelector({value,mode,disabled,onChange,onMode}:{value:AfricanLanguage;mode:LanguageMode;disabled:boolean;onChange:(v:AfricanLanguage)=>void;onMode:(v:LanguageMode)=>void}){
 const {displayLanguage,setDisplayLanguage,lang}=useI18n();const [country,setCountry]=useState("");
 const preferred=countryLanguages(country);const ordered=[...new Set([...preferred.filter(isCoreLanguage),...CORE_LANGUAGES])];
 let regionNames:Intl.DisplayNames|undefined;try{regionNames=new Intl.DisplayNames([lang],{type:"region"});}catch{}
 const fr=lang==="fr";
 return <div className="shrink-0 grid grid-cols-2 gap-2 border-b bg-white px-3 py-2 text-xs text-slate-900" data-jia-africa-languages>
  <label className="grid gap-1">{fr?"Pays (suggestions)":"Country (suggestions)"}<select disabled={disabled} className="min-h-10 w-full rounded border p-1" value={country} onChange={e=>setCountry(e.target.value)}><option value="">{fr?"Tous les pays":"All countries"}</option>{Object.keys(AFRICA_COUNTRY_LANGUAGES).map(c=><option key={c} value={c}>{regionNames?.of(c)??c}</option>)}</select></label>
  <label className="grid gap-1">{fr?"Langue de J’IA":"J’IA language"}<select disabled={disabled} className="min-h-10 w-full rounded border p-1" value={value} onChange={e=>{if(isCoreLanguage(e.target.value))onChange(e.target.value);}}>{ordered.map(l=><option key={l} value={l}>{AFRICA_LANGUAGES[l]}</option>)}</select></label>
  <label className="grid gap-1">{fr?"Interface (traduction partielle)":"Interface (partial translation)"}<select disabled={disabled} className="min-h-10 w-full rounded border p-1" value={displayLanguage} onChange={e=>{if(isCoreLanguage(e.target.value))setDisplayLanguage(e.target.value);}}>{CORE_LANGUAGES.map(l=><option key={l} value={l}>{AFRICA_LANGUAGES[l]}</option>)}</select></label>
  <label className="grid gap-1">{fr?"Mode":"Mode"}<select disabled={disabled} className="min-h-10 w-full rounded border p-1" value={mode} onChange={e=>onMode(e.target.value==="translation"?"translation":"conversation")}><option value="conversation">Conversation</option><option value="translation">{fr?"Traduire mon texte":"Translate my text"}</option></select></label>
  <p className="col-span-2 text-[10px] text-slate-600">{fr?"Six langues actives ; autres langues prévues ultérieurement. ":"Six active languages; other languages planned for later. "}{voiceSupport(value)==="TIMED_PROFILE_IMPLEMENTED"?(fr?"Voix synthétique : selon disponibilité du moteur ; écoute à valider.":"Synthetic voice: engine availability required; listening review pending."):(fr?"Texte uniquement ; voix et qualité linguistique à qualifier.":"Text only; voice and language quality pending.")} {mode==="translation"||value!=="fr"&&value!=="en"?(fr?"Échange sans action automatique.":"No automatic actions."):""}</p>
 </div>;
}
