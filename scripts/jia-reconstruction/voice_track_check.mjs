import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {phonemeTrack} from "../../lib/jia/phonemeTrack.ts";
import {visemeAt,neutralViseme} from "../../lib/jia/ultraVisemes.ts";
const lines=readFileSync(process.argv[2],"utf8").trim().split("\n");
const events=[];let languages=0;
for(const line of lines){
 const [kind,a,b]=line.split("\t");
 if(kind==="P"){events.push({atMs:Number(a),phoneme:b??""});continue;}
 assert.equal(kind,"D");const duration=Number(b),cues=phonemeTrack(events,duration);assert.ok(cues.length>3);
 assert.ok(cues.some(c=>c.weights.mouthClose===1));
 for(let i=0;i<cues.length-1;i++){
   const weights=visemeAt(cues,cues[i].atMs);
   assert.ok(weights.mouthClose<=weights.jawOpen);
   assert.ok(Object.values(weights).every(v=>Number.isFinite(v)&&v>=0&&v<=1));
 }
 assert.deepEqual(visemeAt(cues,duration),neutralViseme());
 console.log("JIA_VOICE_TRACK "+JSON.stringify({language:a,providerEvents:events.length,cues:cues.length,durationMs:duration,actualAdapter:true,visualSyncQualified:false,runtimeConnected:false}));
 events.length=0;languages++;
}
assert.equal(languages,2);assert.equal(events.length,0);
assert.deepEqual(phonemeTrack([{atMs:30,phoneme:"m"},{atMs:10,phoneme:"a"}],100),[]);
