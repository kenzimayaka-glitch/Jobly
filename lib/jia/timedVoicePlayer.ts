import {phonemeTrack,type PhonemeEvent} from "./phonemeTrack";
import type {VisemeCue} from "./ultraVisemes";
import {JIA_VOICE_PROFILES,isVoiceLanguage,type VoiceLanguage} from "./voiceProfiles";
export type TimedSpeech={cues:readonly VisemeCue[];audioMs:()=>number};
type Payload={audioBase64:string;durationMs:number;events:PhonemeEvent[];profileId:string};
export type VoicePort={currentTime:number;paused:boolean;ended:boolean;onended:(()=>void)|null;onerror:(()=>void)|null;play:()=>Promise<void>;pause:()=>void;dispose:()=>void};
type Options={load:(text:string,lang:VoiceLanguage,signal:AbortSignal)=>Promise<Payload>;open:(base64:string)=>VoicePort;fallback:(text:string,lang:VoiceLanguage,end:()=>void)=>void;cancelFallback:()=>void;state:(speaking:boolean,track?:TimedSpeech)=>void};
export function createTimedVoicePlayer(options:Options){
 let generation=0,abort:AbortController|undefined,port:VoicePort|undefined;
 function stop(){generation++;abort?.abort();abort=undefined;const p=port;port=undefined;if(p){p.onended=p.onerror=null;p.pause();p.dispose();}options.cancelFallback();options.state(false);}
 async function speak(text:string,lang:VoiceLanguage){
  stop();if(!text.trim()||!isVoiceLanguage(lang))return;
  const id=generation,controller=new AbortController();abort=controller;
  const end=()=>{if(id===generation)stop();};
  const fallback=()=>{if(id!==generation)return;options.state(true);try{options.fallback(text,lang,end);}catch{end();}};
  if(new TextEncoder().encode(text).length>2048){fallback();return;}
  try{
   const payload=await options.load(text,lang,controller.signal);
   if(id!==generation)return;
   if(!payload||payload.profileId!==JIA_VOICE_PROFILES[lang].id||typeof payload.audioBase64!=="string"||payload.audioBase64.length>4_000_000||!Number.isFinite(payload.durationMs)||payload.durationMs>30000||!Array.isArray(payload.events))throw Error("Invalid voice");
   const cues=phonemeTrack(payload.events,payload.durationMs);if(!cues.length)throw Error("Missing timing");
   const p=options.open(payload.audioBase64);port=p;
   p.onended=end;p.onerror=end;
   await p.play();
   if(id!==generation)return;
   options.state(true,{cues,audioMs:()=>id===generation&&!p.paused&&!p.ended?p.currentTime*1000:-1});
  }catch{
   if(id!==generation)return;
   if(port){port.onended=port.onerror=null;port.pause();port.dispose();port=undefined;}
   fallback();
  }
 }
 return {speak,stop};
}
export function openBrowserVoice(base64:string):VoicePort{
 const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
 const url=URL.createObjectURL(new Blob([bytes],{type:"audio/wav"}));
 const audio=new Audio(url);
 return {
  get currentTime(){return audio.currentTime;},get paused(){return audio.paused;},get ended(){return audio.ended;},
  get onended(){return null;},set onended(fn){audio.onended=fn;},
  get onerror(){return null;},set onerror(fn){audio.onerror=fn;},
  play:()=>audio.play(),pause:()=>audio.pause(),
  dispose:()=>{audio.removeAttribute("src");audio.load();URL.revokeObjectURL(url);}
 };
}
