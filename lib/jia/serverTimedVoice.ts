import {spawn} from "node:child_process";
import {isAbsolute,resolve as resolvePath,dirname} from "node:path";
import {accessSync,constants} from "node:fs";
import {phonemeTrack,type PhonemeEvent} from "./phonemeTrack";
import {JIA_VOICE_PROFILES,isVoiceLanguage,type VoiceLanguage} from "./voiceProfiles";
export type TimedVoicePayload={audioBase64:string;durationMs:number;events:PhonemeEvent[];profileId:string};
export function resolveTimedVoiceBinary():string|null{
 const binary=process.env.JIA_TIMED_VOICE_BINARY||resolvePath(process.cwd(),"runtime/jia-voice/jia-timed-voice");
 if(!isAbsolute(binary))return null;
 try{accessSync(binary,constants.X_OK);return binary;}catch{return null;}
}
export async function synthesizeTimedVoice(binary:string,text:string,lang:VoiceLanguage,signal?:AbortSignal):Promise<TimedVoicePayload>{
 if(!isAbsolute(binary)||!text.trim()||Buffer.byteLength(text,"utf8")>2048||text.includes("\0")||!isVoiceLanguage(lang)||signal?.aborted)throw Error("Voice unavailable");
 return new Promise((resolve,reject)=>{
  const child=spawn(binary,[lang],{shell:false,stdio:["pipe","pipe","pipe"],signal,env:{NODE_ENV:process.env.NODE_ENV??"production",PATH:"/usr/bin:/bin",LANG:"C.UTF-8",...(binary===resolvePath(process.cwd(),"runtime/jia-voice/jia-timed-voice")?{JOBLY_ESPEAK_DATA_PARENT:dirname(binary)}:process.env.JOBLY_ESPEAK_DATA_PARENT?{JOBLY_ESPEAK_DATA_PARENT:process.env.JOBLY_ESPEAK_DATA_PARENT}:{})}});
  const audio:Buffer[]=[];const track:Buffer[]=[];let bytes=0,eventsBytes=0,settled=false;
  const timer=setTimeout(()=>fail(),8000);
  function fail(){if(settled)return;settled=true;clearTimeout(timer);child.kill("SIGKILL");reject(Error("Voice unavailable"));}
  child.on("error",fail);child.stdin.on("error",fail);
  child.stdout.on("data",(b:Buffer)=>{bytes+=b.length;if(bytes>3_000_000)fail();else if(!settled)audio.push(b);});
  child.stderr.on("data",(b:Buffer)=>{eventsBytes+=b.length;if(eventsBytes>128_000)fail();else if(!settled)track.push(b);});
  child.on("close",code=>{
   if(settled)return;
   try{
    if(code!==0)throw Error();
    const wav=Buffer.concat(audio);
    if(wav.length<46||wav.toString("ascii",0,4)!=="RIFF"||wav.toString("ascii",8,16)!=="WAVEfmt "||wav.toString("ascii",36,40)!=="data"||wav.readUInt32LE(4)!==wav.length-8||wav.readUInt32LE(16)!==16||wav.readUInt16LE(20)!==1||wav.readUInt16LE(22)!==1||wav.readUInt16LE(34)!==16||wav.readUInt32LE(40)!==wav.length-44)throw Error();
    const rate=wav.readUInt32LE(24),durationMs=(wav.length-44)/2/rate*1000;
    if(rate<8000||rate>48000||durationMs<=0||durationMs>30000||wav.readUInt32LE(28)!==rate*2||wav.readUInt16LE(32)!==2)throw Error();
    const lines=Buffer.concat(track).toString("utf8").split("\n");
    const profiles=lines.filter(l=>l.startsWith("V\t"));
    const profileId=JIA_VOICE_PROFILES[lang].id;
    if(profiles.length!==1||profiles[0]!=="V\t"+profileId)throw Error();
    const events=lines.filter(l=>l.startsWith("P\t")).map(l=>{const [,t,p]=l.split("\t");return {atMs:Number(t),phoneme:p??""};});
    if(events.length<2||!phonemeTrack(events,durationMs).length)throw Error();
    settled=true;clearTimeout(timer);resolve({audioBase64:wav.toString("base64"),durationMs,events,profileId});
   }catch{fail();}
  });
  child.stdin.end(text,"utf8");
 });
}
