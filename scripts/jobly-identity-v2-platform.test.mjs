import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {runInNewContext} from "node:vm";
const sw=readFileSync(new URL("../public/sw.js",import.meta.url),"utf8");
test("worker excludes auth, private requests and callback URLs",()=>{
 const handlers={};const self={location:{origin:"https://jobly.test"},addEventListener:(name,fn)=>handlers[name]=fn};
 runInNewContext(sw,{self,URL,Response,fetch:()=>{throw Error("network not expected");}});
 for(const [path,headers] of [["/auth/activation",{}],["/api/auth/recovery",{}],["/?code=synthetic",{}],["/?token_hash=synthetic",{}],["/institution",{"Authorization":"Bearer synthetic"}],["/institution",{"RSC":"1"}],["/?_rsc=synthetic",{}]]){
  let intercepted=false;
  handlers.fetch({request:{method:"GET",url:"https://jobly.test"+path,headers:new Headers(headers),mode:"navigate"},respondWith(){intercepted=true;}});
  assert.equal(intercepted,false,path);
 }
});

 test("institution cockpit clears data on session and visibility changes",()=>{const s=readFileSync(new URL("../components/InstitutionNativeOverview.tsx",import.meta.url),"utf8");assert.match(s,/SIGNED_OUT/);assert.match(s,/jobly:device-session-revoked/);assert.match(s,/visibilitychange/);assert.match(s,/setData\(null\);setSelected/);});

test("institution discards late responses after logout, revocation and offline transition",()=>{
 const source=readFileSync(new URL("../components/InstitutionNativeOverview.tsx",import.meta.url),"utf8");
 assert.match(source,/requestGeneration===generation.current/);
 assert.match(source,/if\(current\(\)&&navigator.onLine\)setData\(payload\)/);
 assert.match(source,/const offline=\(\)=>\{generation.current\+\+;setData\(null\)/);
 assert.match(source,/async function logout\(\)\{\s*generation.current\+\+/);
});
