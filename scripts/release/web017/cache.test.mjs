import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {runInNewContext} from "node:vm";
const origin="https://example.invalid";
function harness(){
 const handlers={},cached=new Response("old"),writes=[];
 const cache={match:async()=>cached,put:async (k,r)=>writes.push([k,await r.text()])};
 const worker={self:{location:{origin},navigator:{onLine:true},addEventListener:(n,h)=>handlers[n]=h},caches:{open:async()=>cache},URL,Response,Headers,fetch:async()=>{throw Error("no network")}};
 runInNewContext(readFileSync("public/sw.js","utf8"),worker);
 return {worker,writes,visit:async(path)=>{
   let response; handlers.fetch({request:{method:"GET",mode:"navigate",url:origin+path,headers:new Headers()},respondWith:r=>{response=r}});
   return response;
 }};
}
test("Offline shell only caches public same-origin files and Vercel static deployment IDs",()=>{
 const {worker}=harness();
 for(const path of ["/_next/static/a.js?dpl=dpl_Ab92","/manifest.webmanifest"])assert.equal(worker.publicAsset(new URL(path,origin)),true);
 for(const path of ["/?dpl=dpl_ab","/_next/static/a.js?dpl=dpl_Ab92&code=private","/_next/static/a.js?token=private","/auth/activation","/dashboard","https://other.invalid/_next/static/a.js"])assert.equal(worker.publicAsset(new URL(path,origin)),false);
});
test("When offline, only a previously cached public shell can replace a navigation",async()=>{
 const {worker,visit,writes}=harness();
 worker.self.navigator.onLine=false;
 assert.equal(await visit("/auth/callback"),undefined);
 assert.equal(await visit("/api/me"),undefined);
 assert.equal((await visit("/jobs")).headers.get("location"),origin+"/offline");
 assert.equal(await (await visit("/offline")).text(),"old");
 assert.deepEqual(writes,[]);
});
test("When online a public offline page refreshes the cache without cookies",async()=>{
 const {worker,visit,writes}=harness();
 worker.fetch=async(path,init)=>{
   assert.equal(init.credentials,"omit");
   const data=new Response("current");
   Object.defineProperties(data,{type:{value:"basic"},url:{value:origin+path}});
   return data;
 };
 assert.equal(await (await visit("/offline")).text(),"current");
 assert.deepEqual(writes,[["/offline","current"]]);
});
test("All 117 page sources, manifest icon sizes and PWA share target remain present",()=>{
 const pages=readdirSync("app",{recursive:true}).filter(n=>n.endsWith("/page.tsx")||n==="page.tsx");
 assert.equal(pages.length,117);
 const m=JSON.parse(readFileSync("public/manifest.webmanifest"));
 assert.equal(m.share_target.action,"/jia/share");
 assert.equal(m.scope,"/");
 for(const icon of m.icons){
   const bytes=readFileSync("public"+icon.src);
   assert.equal(bytes.readUInt32BE(16)+"x"+bytes.readUInt32BE(20),icon.sizes);
 }
});
