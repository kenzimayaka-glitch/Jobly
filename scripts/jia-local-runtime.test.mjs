import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {JIA_VOICE_PROFILES} from "../lib/jia/voiceProfiles.ts";
import {phonemeTrack} from "../lib/jia/phonemeTrack.ts";
import init from "@echogarden/espeak-ng-emscripten";
const runtime=await readFile(new URL("../public/jia/local-voice.mjs",import.meta.url),"utf8");
const module=await init();
const messages={fr:"Bonjour Jobly",en:"Hello Jobly",ar:"مرحبا بك",es:"Hola Jobly",pt:"Olá Jobly",sw:"Habari Jobly"};
async function run(text,profile){
 let result;
 const self={postMessage:value=>{result=value}};
 const body=runtime.slice(runtime.indexOf("function wavBase64"));
 const factory=new Function("init","self",body);
 factory(async()=>module,self);
 await self.onmessage({data:{text,profile}});
 return result;
}
for(const [lang,text] of Object.entries(messages))test("local timing "+lang,async()=>{
 const p=JIA_VOICE_PROFILES[lang],result=await run(text,p);
 assert.equal(result?.profileId,p.id);
 const bytes=Buffer.from(result.audioBase64,"base64");
 assert.equal(bytes.toString("ascii",0,4),"RIFF");
 assert.equal(bytes.readUInt32LE(40),bytes.length-44);
 assert.equal((bytes.length-44)/2/bytes.readUInt32LE(24)*1000,result.durationMs);
 assert.ok(result.durationMs>0&&result.durationMs<=30000);
 assert.ok(result.events.length>=2);
 const cues=phonemeTrack(result.events,result.durationMs);
 assert.ok(cues.length>2 && cues.some(c=>c.weights.jawOpen>0));
 assert.equal(cues.at(-1).atMs,result.durationMs);
});
test("no empty, NUL or oversized input",async()=>{
 for(const text of [" ","a\0b","é".repeat(1025)])assert.equal(await run(text,JIA_VOICE_PROFILES.fr),null);
});
