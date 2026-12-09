"use client";
import {useState} from "react";
import {useI18n} from "@/lib/i18n";
import {JIA_LANGUAGE_UI} from "@/lib/i18n/jiaLanguageUi";
import {AFRICA_COUNTRY_LANGUAGES,AFRICA_LANGUAGES,CORE_LANGUAGES,countryLanguages,isCoreLanguage,type AfricanLanguage} from "@/lib/i18n/africaLanguages";
export type LanguageMode="conversation"|"translation";
export default function JiaLanguageSelector({value,mode,disabled,onChange,onMode}:{value:AfricanLanguage;mode:LanguageMode;disabled:boolean;onChange:(v:AfricanLanguage)=>void;onMode:(v:LanguageMode)=>void}){
 const {displayLanguage,setDisplayLanguage}=useI18n();const [country,setCountry]=useState("");
 const preferred=countryLanguages(country);const ordered=[...new Set([...preferred.filter(isCoreLanguage),...CORE_LANGUAGES])];
 let regionNames:Intl.DisplayNames|undefined;try{regionNames=new Intl.DisplayNames([displayLanguage],{type:"region"});}catch{}
 const ui=JIA_LANGUAGE_UI[displayLanguage];
 return <div className="shrink-0 grid grid-cols-2 gap-2 border-b bg-white px-3 py-2 text-xs text-slate-900" data-jia-africa-languages lang={displayLanguage} dir={displayLanguage==="ar"?"rtl":"ltr"}>
  <label className="grid gap-1">{ui.country}<select disabled={disabled} className="min-h-10 w-full rounded border p-1" value={country} onChange={e=>setCountry(e.target.value)}><option value="">{ui.all}</option>{Object.keys(AFRICA_COUNTRY_LANGUAGES).map(c=><option key={c} value={c}>{regionNames?.of(c)??c}</option>)}</select></label>
  <label className="grid gap-1">{ui.assistant}<select disabled={disabled} className="min-h-10 w-full rounded border p-1" value={value} onChange={e=>{if(isCoreLanguage(e.target.value))onChange(e.target.value);}}>{ordered.map(l=><option key={l} value={l}>{AFRICA_LANGUAGES[l]}</option>)}</select></label>
  <label className="grid gap-1">{ui.interface}<select disabled={disabled} className="min-h-10 w-full rounded border p-1" value={displayLanguage} onChange={e=>{if(isCoreLanguage(e.target.value))setDisplayLanguage(e.target.value);}}>{CORE_LANGUAGES.map(l=><option key={l} value={l}>{AFRICA_LANGUAGES[l]}</option>)}</select></label>
  <label className="grid gap-1">{ui.mode}<select disabled={disabled} className="min-h-10 w-full rounded border p-1" value={mode} onChange={e=>onMode(e.target.value==="translation"?"translation":"conversation")}><option value="conversation">{ui.conversation}</option><option value="translation">{ui.translation}</option></select></label>
  <p className="col-span-2 text-[10px] text-slate-600">{ui.scope} {ui.voice} {mode==="translation"||value!=="fr"&&value!=="en"?ui.readOnly:""}</p>
 </div>;
}
