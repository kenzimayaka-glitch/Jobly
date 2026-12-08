import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {spawnSync} from "node:child_process";import {resolveUltraCandidate} from "../lib/jia/ultraRuntime.ts";
const read=p=>JSON.parse(readFileSync(p,"utf8"));
test("runtime manifest cannot activate an unqualified or mismatched asset",()=>{
 const runtime=read("assets/jia/ultra/runtime-candidate.json"),release=read("assets/jia/ultra/release-candidate.json");
 const candidate=resolveUltraCandidate(runtime);
 if(runtime.asset===null&&runtime.sha256===null){assert.equal(candidate,null);return;}
 assert.ok(candidate);assert.equal(release.status,"approved");assert.equal(release.rendererQualified,true);
 assert.equal("public"+candidate.asset,release.asset);assert.equal(candidate.sha256,release.assetSha256);
 const result=spawnSync(process.execPath,["scripts/jia-ultra-qualify.mjs","--release"],{encoding:"utf8"});assert.equal(result.status,0,result.stdout+result.stderr);
});
test("reject legacy, cross-origin, malformed and partial candidates",()=>{
 const sha256="a".repeat(64);
 for(const asset of ["/jia/jia-officielle.glb","https://example.com/jia/ultra/a.glb","/jia/ultra/../a.glb","/jia/ultra/a.glb?x=1"])assert.equal(resolveUltraCandidate({asset,sha256}),null);
 assert.equal(resolveUltraCandidate({asset:"/jia/ultra/a.glb",sha256:null}),null);
 assert.deepEqual(resolveUltraCandidate({asset:"/jia/ultra/a.glb",sha256}),{asset:"/jia/ultra/a.glb",sha256});
});
test("Android gate mounts dedicated renderer only, not legacy",()=>{
 const source=readFileSync("components/jia/JiaAvatarExperience.tsx","utf8");
 assert.match(source,/if\(platform==="android"&&ultraCandidate&&visible&&!reduced\)return <UltraStage/);
 assert.match(source,/if\(platform==="android"\)return/);
});
