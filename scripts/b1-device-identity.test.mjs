import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import ts from "typescript";
const source=readFileSync(new URL("../lib/device-identity.ts",import.meta.url),"utf8");
function storage(seed={},fail=false){const data=new Map(Object.entries(seed));return {getItem(k){if(fail)throw Error("denied");return data.get(k)??null},setItem(k,v){if(fail)throw Error("denied");data.set(k,v)}}}
function moduleFor(local,session){let n=0;const exports={};const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;vm.runInNewContext(code,{exports,window:{localStorage:local,sessionStorage:session},navigator:{userAgent:"Linux"},crypto:{randomUUID:()=> "device-"+(++n)}});return exports}
test("persisted identity and common headers agree",()=>{const m=moduleFor(storage({"jobly-device-id-v1":"e2e-stable"}),storage());assert.equal(m.getJoblyDeviceId(),"e2e-stable");assert.equal(m.getJoblyDeviceHeaders()["x-jobly-device-id"],"e2e-stable");assert.equal(m.getJoblyDeviceHeaders()["x-jobly-device-name"],"Linux");});
test("session storage fallback survives module reload",()=>{const local=storage({},true),session=storage();const first=moduleFor(local,session);const id=first.getJoblyDeviceId();assert.equal(first.getJoblyDeviceId(),id);assert.equal(moduleFor(local,session).getJoblyDeviceId(),id);assert.equal(session.getItem("jobly-device-id-v1"),id);});
test("both storage denied still yield one device per document",()=>{const m=moduleFor(storage({},true),storage({},true));const id=m.getJoblyDeviceId();for(let i=0;i<10;i++)assert.equal(m.getJoblyDeviceHeaders()["x-jobly-device-id"],id);});
