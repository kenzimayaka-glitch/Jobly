import test from "node:test";import assert from "node:assert/strict";import {synthesizeTimedVoice} from "../../lib/jia/serverTimedVoice.ts";import {createTimedVoicePlayer} from "../../lib/jia/timedVoicePlayer.ts";import {visemeAt,neutralViseme} from "../../lib/jia/ultraVisemes.ts";
import {JIA_VOICE_PROFILES,selectJiaDeviceVoice} from "../../lib/jia/voiceProfiles.ts";
const binary=process.env.JIA_TIMED_VOICE_BINARY;
test("actual provider produces WAV and matching FR/EN events",async()=>{
 for(const [lang,text] of [["fr","Papa, maman, bonjour."],["en","Bob, mum, welcome."]]){
  const p=await synthesizeTimedVoice(binary,text,lang);const wav=Buffer.from(p.audioBase64,"base64");
  assert.equal(p.profileId,JIA_VOICE_PROFILES[lang].id);assert.equal(wav.toString("ascii",0,4),"RIFF");assert.ok(p.durationMs>100);assert.ok(p.events.some(e=>["m","b","p"].includes(e.phoneme)));assert.ok(p.events.every(e=>e.atMs<=p.durationMs+20));
 }
 await assert.rejects(synthesizeTimedVoice(binary,"a".repeat(2049),"fr"));
});
function harness(load){
 const log=[];let port;const player=createTimedVoicePlayer({load,open:()=>port={currentTime:0,paused:false,ended:false,onended:null,onerror:null,play:async()=>{},pause(){this.paused=true;},dispose(){log.push("dispose");}},fallback:(t,l,end)=>log.push("fallback"),cancelFallback:()=>{},state:(s,t)=>log.push({s,t})});
 return {player,log,get port(){return port;}};
}
test("real provider track uses playback clock and stops cleanly",async()=>{
 const h=harness((t,l,s)=>synthesizeTimedVoice(binary,t,l,s));await h.player.speak("Papa, maman.","fr");
 const track=h.log.at(-1).t;assert.ok(track);h.port.currentTime=.15;assert.equal(track.audioMs(),150);assert.ok(Object.values(visemeAt(track.cues,track.audioMs())).every(Number.isFinite));
 h.port.paused=true;assert.equal(track.audioMs(),-1);h.player.stop();assert.equal(track.audioMs(),-1);assert.deepEqual(visemeAt(track.cues,track.audioMs()),neutralViseme());assert.equal(h.log.at(-1).s,false);
});
test("fallback has no fabricated track; stale response cannot restart audio",async()=>{
 const a=harness(async()=>{throw Error("unavailable")});await a.player.speak("hello","en");assert.equal(a.log.at(-1),"fallback");assert.equal(a.log.at(-2).t,undefined);
 let resolve;const b=harness(()=>new Promise(r=>resolve=r));const pending=b.player.speak("hello","en");b.player.stop();resolve(await synthesizeTimedVoice(binary,"hello","en"));await pending;assert.equal(b.port,undefined);assert.equal(b.log.at(-1).s,false);
});

test("two stable female profiles and locale-safe device fallback",()=>{
 assert.notEqual(JIA_VOICE_PROFILES.fr.id,JIA_VOICE_PROFILES.en.id);
 assert.equal(JIA_VOICE_PROFILES.fr.engine,"fr+f3");assert.equal(JIA_VOICE_PROFILES.en.engine,"en-us+f3");
 const voices=[{name:"Thomas",lang:"fr-FR",localService:true,default:true},{name:"Audrey",lang:"fr-FR",localService:true},{name:"Samantha",lang:"en-US",localService:true},{name:"Jenny",lang:"en-US",localService:false}];
 assert.equal(selectJiaDeviceVoice(voices,"fr").name,"Audrey");assert.equal(selectJiaDeviceVoice(voices,"en").name,"Samantha");
 assert.equal(selectJiaDeviceVoice(voices.slice(3),"en"),undefined);assert.equal(selectJiaDeviceVoice(voices.slice(2),"fr"),undefined);
});
test("reject mismatched voice profile before opening audio",async()=>{
 const p=await synthesizeTimedVoice(binary,"Bonjour, maman.","fr");const h=harness(async()=>p);
 await h.player.speak("Hello","en");assert.equal(h.port,undefined);assert.equal(h.log.at(-1),"fallback");
});


test("four additional real synthesis profiles",async()=>{for(const [lang,phrase] of [["ar","مَرْحَبًا بِكُمْ"],["pt","Bom dia, como posso ajudar?"],["es","Buenos días, ¿cómo puedo ayudar?"],["sw","Habari, ninaweza kukusaidiaje?"]]){const p=await synthesizeTimedVoice(binary,phrase,lang);assert.equal(p.profileId,JIA_VOICE_PROFILES[lang].id);assert.ok(p.durationMs>0);assert.ok(p.events.length>=2);assert.ok(p.events.every(e=>e.atMs<=p.durationMs+20));}});

test("six actual speech waveforms contain audible signal and bounded expression tracks",async()=>{
 const phrases={fr:"Papa, maman, bonjour.",en:"Bob, mum, welcome.",ar:"مَرْحَبًا بِكُمْ",pt:"Bom dia, mamãe.",es:"Buenos días, mamá.",sw:"Habari, mama."};
 for(const [lang,phrase] of Object.entries(phrases)){
  const p=await synthesizeTimedVoice(binary,phrase,lang);
  const wav=Buffer.from(p.audioBase64,"base64");
  let energy=0,peak=0,n=0;
  for(let i=44;i+1<wav.length;i+=2){const x=wav.readInt16LE(i);energy+=x*x;peak=Math.max(peak,Math.abs(x));n++;}
  assert.ok(n>0&&Math.sqrt(energy/n)>10&&peak>100,lang+" PCM must not be silent");
  const h=harness(async()=>p);await h.player.speak(phrase,lang);const track=h.log.at(-1).t;
  assert.ok(track&&track.cues.length>=2,lang);
  assert.ok(track.cues.every(c=>c.atMs>=0&&c.atMs<=p.durationMs),lang);
  let animated=false;
  for(let ms=0;ms<p.durationMs;ms+=10){h.port.currentTime=ms/1000;const w=visemeAt(track.cues,track.audioMs());assert.ok(Object.values(w).every(x=>Number.isFinite(x)&&x>=0&&x<=1),lang);if(Object.values(w).some(x=>x>0))animated=true;}
  assert.ok(animated,lang+" no mapped expression");
  h.player.stop();assert.deepEqual(visemeAt(track.cues,track.audioMs()),neutralViseme());
 }
});
