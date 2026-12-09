"use client";
import {useEffect,useRef,useState} from "react";
import type {AfricanLanguage} from "@/lib/i18n/africaLanguages";
import {useI18n} from "@/lib/i18n";
import {JIA_LANGUAGE_UI} from "@/lib/i18n/jiaLanguageUi";
import {JIA_VOICE_PROFILES,isVoiceLanguage} from "@/lib/jia/voiceProfiles";
type Recognition={lang:string;continuous:boolean;interimResults:boolean;onresult:((e:{results:ArrayLike<ArrayLike<{transcript:string}>>})=>void)|null;onend:(()=>void)|null;onerror:(()=>void)|null;start:()=>void;abort:()=>void;};
export default function JiaDictation({language,disabled,onText}:{language:AfricanLanguage;disabled:boolean;onText:(text:string)=>void}){
 const {displayLanguage}=useI18n();const ui=JIA_LANGUAGE_UI[displayLanguage];
 const recognition=useRef<Recognition|null>(null);const [status,setStatus]=useState("idle");
 useEffect(()=>{setStatus("idle");return ()=>{const r=recognition.current;recognition.current=null;if(r){r.onresult=r.onend=r.onerror=null;r.abort();}};},[language,disabled]);
 function start(){if(disabled||recognition.current||!isVoiceLanguage(language))return;
  const w=window as unknown as {SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition};
  const R=w.SpeechRecognition??w.webkitSpeechRecognition;if(!R){setStatus("unavailable");return;}
  const r=new R();recognition.current=r;r.lang=JIA_VOICE_PROFILES[language].locale;r.continuous=false;r.interimResults=false;
  r.onresult=e=>{if(recognition.current!==r)return;const text=e.results[0]?.[0]?.transcript;if(text)onText(text.slice(0,1200));};
  r.onend=()=>{if(recognition.current===r){recognition.current=null;setStatus("idle");}};
  r.onerror=()=>{if(recognition.current===r){recognition.current=null;setStatus("unavailable");}};
  try{r.start();setStatus("listening");}catch{recognition.current=null;setStatus("unavailable");}
 }
 return <div className="px-3 py-1 text-xs" lang={displayLanguage} dir={displayLanguage==="ar"?"rtl":"ltr"}><button type="button" disabled={disabled} onClick={()=>{if(recognition.current){const r=recognition.current;recognition.current=null;r.onresult=r.onend=r.onerror=null;r.abort();setStatus("idle");}else start();}} className="min-h-9 rounded border px-2">{status==="listening"?ui.stop:ui.dictation}</button><span className="ml-2">{status==="unavailable"?ui.unavailable:ui.privacy}</span></div>;
}
