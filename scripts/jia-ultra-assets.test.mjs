import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {parseGlb,glbStructure,ultraStructuralErrors,gitBlobSha1,jpegDimensions,REVIEW_KEYS} from "./jia-ultra-asset-core.mjs";
const m=JSON.parse(readFileSync("assets/jia/ultra/reference-manifest.json"));
test("reference sources exactly inventoried and kept outside public",()=>{assert.equal(m.files.length,117);assert.equal(new Set(m.files.map(x=>x.gitBlobSha1)).size,116);for(const f of m.files){assert.match(f.path,/^assets\/jia\/reference-photos\//);const b=readFileSync(f.path);assert.equal(b.length,f.bytes);assert.equal(gitBlobSha1(b),f.gitBlobSha1);if(f.kind==="photo")assert.ok(jpegDimensions(b).width>0);else assert.equal(b.toString("ascii",4,8),"ftyp");}});
test("actual legacy GLBs cannot satisfy Ultra structural gate",()=>{for(const f of m.legacyModels){const b=readFileSync(f.path);assert.equal(gitBlobSha1(b),f.gitBlobSha1);const doc=parseGlb(b),s=glbStructure(doc);assert.equal(s.skins,0);assert.equal(s.morphTargets,0);assert.ok(ultraStructuralErrors(doc).length>0);}});
test("release is explicitly blocked until evidence and renderer are qualified",()=>{const release=JSON.parse(readFileSync("assets/jia/ultra/release-candidate.json"));assert.equal(release.status,"blocked");assert.equal(release.asset,null);assert.equal(release.rendererQualified,false);assert.equal(release.review.rightsConfirmed,true);assert.ok(REVIEW_KEYS.filter(k=>k!=="rightsConfirmed").every(k=>release.review[k]===false));const s=readFileSync("components/jia/JiaAvatarExperience.tsx","utf8");assert.match(s,/if\(platform==="android"\)return/);assert.match(s,/isJoblyAndroidShellAvailable/);assert.match(s,/Conversation et voix disponibles/);});
test("malformed binary rejected",()=>assert.throws(()=>parseGlb(Buffer.from("not a glb"))));

test("actual Ultra release guard rejects incomplete catalogues and unchecked wardrobe assets",async()=>{
 const {appearanceReleaseErrors}=await import("./jia-appearance-release-gate.mjs");
 const c=JSON.parse(readFileSync("assets/jia/ultra/appearance-catalog.json")),r=JSON.parse(readFileSync("assets/jia/ultra/release-candidate.json"));
 const errs=appearanceReleaseErrors(c,m,r,"a".repeat(64),()=>{throw Error("unexpected asset");});
 assert.ok(errs.some(x=>x.startsWith("Reference not fully classified")));assert.ok(errs.includes("No qualified rotating appearance"));assert.ok(errs.includes("Release is not bound to exact appearance catalogue"));
 const identity="b".repeat(64),hash="c".repeat(64),ref={sha:"ref",paths:["ref.jpg"],reviewStatus:"VISUALLY_CLASSIFIED_REFERENCE_ONLY",outfit:"o",hairstyle:"h",accessories:["a"]},look={id:"look",outfit:"o",hairstyle:"h",accessories:["a"],status:"QUALIFIED",identitySha256:identity,assetSha256:hash,rigPassed:true,visualPassed:true,rightsCleared:true,reviewer:"fixture",evidence:"fixture"};
 const fixture={references:[ref],ultraCatalog:{outfits:[{id:"o"}],hairstyles:[{id:"h"}],accessories:[{id:"a"}],approvedCombinations:[look]}},fm={files:[{gitBlobSha1:"ref",path:"ref.jpg"}]},fr={appearanceCatalogSha256:hash,identitySha256:identity};
 assert.deepEqual(appearanceReleaseErrors(fixture,fm,fr,hash,()=>{}),[]);
 assert.ok(appearanceReleaseErrors(fixture,fm,fr,hash,()=>{throw Error("hash mismatch");}).some(x=>x.includes("hash mismatch")));
 assert.ok(appearanceReleaseErrors({...fixture,references:[]},fm,fr,hash,()=>{}).includes("Missing reference classification entries"));
 assert.ok(appearanceReleaseErrors(fixture,fm,{...fr,identitySha256:"d".repeat(64)},hash,()=>{}).includes("No qualified rotating appearance"));
});
