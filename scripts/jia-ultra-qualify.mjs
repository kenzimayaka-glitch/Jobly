import {readFileSync,readdirSync,existsSync,realpathSync} from "node:fs";
import {resolve,relative,sep} from "node:path";
import {appearanceReleaseErrors} from "./jia-appearance-release-gate.mjs";
import {gitBlobSha1,sha256,parseGlb,glbStructure,ultraStructuralErrors,jpegDimensions,REVIEW_KEYS} from "./jia-ultra-asset-core.mjs";
const root=process.cwd(),manifestPath="assets/jia/ultra/reference-manifest.json",manifestBytes=readFileSync(manifestPath),manifest=JSON.parse(manifestBytes),release=JSON.parse(readFileSync("assets/jia/ultra/release-candidate.json"));
const errors=[],seen=new Set(),photos=[],videos=[];
for(const f of manifest.files){
 if(!/^assets\/jia\/reference-photos\/[\w.-]+\.(jpg|mp4)$/i.test(f.path)||seen.has(f.path)){errors.push("Invalid or duplicate manifest path");continue;}
 seen.add(f.path);
 try{const bytes=readFileSync(f.path);if(bytes.length!==f.bytes||gitBlobSha1(bytes)!==f.gitBlobSha1)throw Error("Reference bytes differ");
 if(f.kind==="photo"){const dims=jpegDimensions(bytes);photos.push({...dims,sha:f.gitBlobSha1});}
 else{if(bytes.length<12||bytes.toString("ascii",4,8)!=="ftyp")throw Error("MP4 signature invalid");videos.push(f.gitBlobSha1);}
 }catch(e){errors.push(f.path+": "+e.message);}
}
const dir=manifest.sourceRoot;const actual=readdirSync(dir).filter(n=>/\.(jpg|mp4)$/i.test(n)).map(n=>dir+"/"+n);
for(const p of actual)if(!seen.has(p))errors.push("Unreviewed source: "+p);
const models=manifest.legacyModels.map(m=>{try{const b=readFileSync(m.path);if(gitBlobSha1(b)!==m.gitBlobSha1)throw Error("Legacy asset changed");const d=parseGlb(b),s=glbStructure(d);return {path:m.path,vertices:s.vertices,skins:s.skins,morphTargets:s.morphTargets,textures:s.textures,structuralErrors:ultraStructuralErrors(d)};}catch(e){errors.push(m.path+": "+e.message);return {path:m.path,error:e.message};}});
const counts={photo:photos.length,uniquePhoto:new Set(photos.map(p=>p.sha)).size,video:videos.length,uniqueVideo:new Set(videos).size};
for(const k of Object.keys(counts))if(counts[k]!==manifest.counts[k])errors.push("Count mismatch: "+k);
const releaseErrors=[];
if(release.schema!==2||release.reviewScope!=="FRONTAL_UPPER_BODY_YAW_MAX_15_DEGREES")releaseErrors.push("Missing explicit frontal review scope");
if(release.status!=="approved")releaseErrors.push("Human review not approved");
if(release.rendererQualified!==true)releaseErrors.push("Ultra renderer not qualified");
if(release.referenceManifestSha256!==sha256(manifestBytes))releaseErrors.push("Approval not bound to exact reference manifest");
if(!REVIEW_KEYS.every(k=>release.review?.[k]===true)||!release.review?.reviewer||!release.review?.evidence)releaseErrors.push("Incomplete documented human visual and rights review");
if(typeof release.asset!=="string"||!/^public\/jia\/ultra\/[\w.-]+\.glb$/.test(release.asset))releaseErrors.push("No dedicated Ultra GLB");
else{try{const p=realpathSync(release.asset);if(!p.startsWith(resolve(root,"public/jia/ultra")+sep))throw Error("Asset outside Ultra directory");const b=readFileSync(p);if(sha256(b)!==release.assetSha256)throw Error("Asset hash mismatch");releaseErrors.push(...ultraStructuralErrors(parseGlb(b)));}catch(e){releaseErrors.push(e.message);}}
// No private original or unqualified wardrobe can satisfy the real release command.
try {
 const catalogueBytes=readFileSync("assets/jia/ultra/appearance-catalog.json");
 releaseErrors.push(...appearanceReleaseErrors(JSON.parse(catalogueBytes),manifest,release,sha256(catalogueBytes),look=>{
  if(typeof look.asset!=="string"||!/^public\/jia\/ultra\/[\w.-]+\.glb$/.test(look.asset))throw Error("Invalid dedicated GLB path");
  const p=realpathSync(look.asset);
  if(!p.startsWith(resolve(root,"public/jia/ultra")+sep))throw Error("Asset outside Ultra directory");
  const bytes=readFileSync(p);
  if(sha256(bytes)!==look.assetSha256)throw Error("Asset hash mismatch");
  const structural=ultraStructuralErrors(parseGlb(bytes));
  if(structural.length)throw Error(structural.join("; "));
 }));
}catch(e){releaseErrors.push("Appearance catalogue invalid: "+e.message);}
console.log(JSON.stringify({counts,photoDimensions:[...new Set(photos.map(p=>p.width+"x"+p.height))],models,inventoryErrors:errors,releaseReady:errors.length===0&&releaseErrors.length===0,releaseErrors},null,2));
if(errors.length||(process.argv.includes("--release")&&releaseErrors.length))process.exitCode=1;
