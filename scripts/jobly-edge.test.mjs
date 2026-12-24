import assert from "node:assert/strict";
import test from "node:test";
import {readJoblyPdf} from "../lib/recruiter-pdf.ts";
import {JIA_VOICE_PROFILES} from "../lib/jia/voiceProfiles.ts";
import init from "@echogarden/espeak-ng-emscripten";
test("All six J’IA engine profiles load without server binaries",async()=>{
 const m=await init(),engine=new m.eSpeakNGWorker();
 assert.equal(Object.keys(JIA_VOICE_PROFILES).length,6);
 for(const profile of Object.values(JIA_VOICE_PROFILES)){
   assert.equal(engine.set_voice(profile.engine),0);
   engine.set_rate(profile.speed);engine.set_pitch(profile.pitch);engine.set_range(55);
   assert.equal(engine.get_samplerate(),22050);
 }
});
test("Reject redirects, foreign origins and malformed responses before using PDF contents",async t=>{
 const env={...process.env,NEXT_PUBLIC_JOBLY_EDGE:"1",SUPABASE_SERVICE_ROLE_KEY:"fixture",NEXT_PUBLIC_SUPABASE_URL:"https://example.org"};
 const previous=process.env;process.env=env;t.after(()=>{process.env=previous});
 const file=Buffer.from("%PDF-fixture");
 let count=0;
 t.mock.method(globalThis,"fetch",async(url,opts)=>{
   count++;
   assert.equal(url,"https://ofqqrryamslxoqkklraw.supabase.co/functions/v1/jobly-pdf");
   assert.equal(opts.redirect,"error");assert.equal(opts.headers.authorization,"Bearer fixture");
   assert.equal(opts.headers["x-jobly-photo"],"1");
   return Response.json({text:"CV",total:1,photo:count===1?"invalid":""});
 });
 await assert.rejects(readJoblyPdf(file,true));assert.equal(count,0);
 env.NEXT_PUBLIC_SUPABASE_URL="https://ofqqrryamslxoqkklraw.supabase.co";
 await assert.rejects(readJoblyPdf(file,true));assert.equal(count,1);
 assert.equal((await readJoblyPdf(file,true)).text,"CV");assert.equal(count,2);
});
