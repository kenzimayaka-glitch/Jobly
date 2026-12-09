/** Stable, bilingual J'IA voice policy.
 * Native voices are optional device-provided alternatives, not measured
 * gender or naturalness guarantees. Never select a different language.
 */
export const JIA_VOICE_PROFILES={
 fr:{id:"jia-fr-female-v1",locale:"fr-FR",engine:"fr+f3",speed:155,pitch:53,rate:.94,browserPitch:1.04},
 en:{id:"jia-en-female-v1",locale:"en-US",engine:"en-us+f3",speed:155,pitch:53,rate:.94,browserPitch:1.04},
 ar:{id:"jia-ar-female-v1",locale:"ar",engine:"ar+f3",speed:155,pitch:53,rate:.94,browserPitch:1.04},
 pt:{id:"jia-pt-female-v1",locale:"pt-PT",engine:"pt+f3",speed:155,pitch:53,rate:.94,browserPitch:1.04},
 es:{id:"jia-es-female-v1",locale:"es-ES",engine:"es+f3",speed:155,pitch:53,rate:.94,browserPitch:1.04},
 sw:{id:"jia-sw-female-v1",locale:"sw-KE",engine:"sw+f3",speed:155,pitch:53,rate:.94,browserPitch:1.04}
} as const;
// No gender inference from arbitrary voice names: only named female profiles
// known on common devices are preferred. Local unclassified voice is a
// compatibility fallback, not a guaranteed female voice.
export type VoiceLanguage=keyof typeof JIA_VOICE_PROFILES;
export function isVoiceLanguage(value:unknown):value is VoiceLanguage{return typeof value==="string"&&Object.prototype.hasOwnProperty.call(JIA_VOICE_PROFILES,value);}
type DeviceVoice={name:string;lang:string;localService:boolean;default?:boolean};
const femaleNames:Partial<Record<VoiceLanguage,readonly string[]>>={fr:["audrey","amélie","amelie","denise","hortense","julie","marie","sylvie"],en:["samantha","ava","allison","zira","jenny","aria","susan","victoria","karen","moira"]};
export function selectJiaDeviceVoice<T extends DeviceVoice>(voices:readonly T[],lang:VoiceLanguage):T|undefined{
 const locale=JIA_VOICE_PROFILES[lang].locale.toLowerCase();
 const eligible=voices.filter(v=>v.localService&&v.lang.toLowerCase().split(/[-_]/)[0]===lang);
 const rank=(v:T)=>{
  const words=v.name.toLowerCase().split(/[^a-zà-ÿ]+/i);
  const known=(femaleNames[lang]??[]).some(n=>words.includes(n));
  return (known?100:0)+(v.lang.toLowerCase().replace("_","-")===locale?10:0)+(v.default?1:0);
 };
 return [...eligible].sort((a,b)=>rank(b)-rank(a)||a.name.localeCompare(b.name))[0];
}
