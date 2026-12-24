import {JIA_VOICE_PROFILES,type VoiceLanguage} from "./voiceProfiles";
import type {PhonemeEvent} from "./phonemeTrack";
type Payload={profileId:string;durationMs:number;audioBase64:string;events:PhonemeEvent[]};
export function localVoice(text:string,lang:VoiceLanguage,signal:AbortSignal){
 return new Promise<Payload>((resolve,reject)=>{
  signal.throwIfAborted();
  const worker=new Worker("/jia/local-voice.mjs",{type:"module"});
  const stop=()=>{clearTimeout(timer);signal.removeEventListener("abort",fail);worker.terminate();};
  const fail=()=>{stop();reject(Error("Voice unavailable"));};
  const timer=setTimeout(fail,30000);
  signal.addEventListener("abort",fail,{once:true});
  worker.onerror=fail;worker.onmessageerror=fail;
  worker.onmessage=({data})=>{if(!data)return fail();stop();resolve(data);};
  worker.postMessage({text,profile:JIA_VOICE_PROFILES[lang]});
 });
}
