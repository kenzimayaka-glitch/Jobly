import test from "node:test";import assert from "node:assert/strict";import {synthesizeTimedVoice} from "../../lib/jia/serverTimedVoice.ts";import {createTimedVoicePlayer} from "../../lib/jia/timedVoicePlayer.ts";import {visemeAt,neutralViseme} from "../../lib/jia/ultraVisemes.ts";
const binary=process.env.JIA_TIMED_VOICE_BINARY;
test("actual provider produces WAV and matching FR/EN events",async()=>{
 for(const [lang,text] of [["fr","Papa, maman, bonjour."],["en","Bob, mum, welcome."]]){
  const p=await synthesizeTimedVoice(binary,text,lang);const wav=Buffer.from(p.audioBase64,"base64");
  assert.equal(wav.toString("ascii",0,4),"RIFF");assert.ok(p.durationMs>100);assert.ok(p.events.some(e=>["m","b","p"].includes(e.phoneme)));assert.ok(p.events.every(e=>e.atMs<=p.durationMs+20));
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
