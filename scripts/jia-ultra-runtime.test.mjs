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

test("floating presence stays manually draggable above navigation, with no orbit and limited future yaw",()=>{
 const s=readFileSync("components/JiaPresence.tsx","utf8"),p=readFileSync("lib/jia/ultraPolicy.ts","utf8"),stage=readFileSync("components/jia/JiaUltraStage.tsx","utf8");
 assert.match(s,/fixed right-2/);assert.match(s,/dragListener=\{false\}/);assert.match(s,/dragMomentum=\{false\}/);assert.match(s,/dragElastic=\{0\}/);assert.match(s,/touch-none cursor-grab/);assert.match(s,/e.isPrimary && e.button === 0/);assert.match(s,/safe-area-inset-bottom, 0px\) \+ 88px/);
 assert.match(p,/maxHeadYawDegrees:15/);assert.match(p,/allowOrbit:false/);assert.match(p,/followPointerGaze:false/);assert.doesNotMatch(stage,/OrbitControls/);
});

import {ultraTarget,ultraGestureAt,interpolateUltraPose,constrainUltraPose,ULTRA_MOTION_LIMITS} from "../lib/jia/ultraMotion.ts";
test("all allowed upper body gestures remain front-facing and return to neutral",()=>{
 const idle=ultraTarget("idle");for(const intent of ["greet","listen","speak","explain","confirm","think","farewell"]){
 assert.deepEqual(ultraGestureAt(intent,0,1800),idle);assert.deepEqual(ultraGestureAt(intent,1800,1800),idle);
 for(let t=0;t<=1800;t+=16){const p=ultraGestureAt(intent,t,1800);assert.ok(Math.abs(p.yaw)<=15&&Math.abs(p.pitch)<=8&&Math.abs(p.roll)<=6);assert.ok(p.leftArm<=35&&p.rightArm<=35&&p.leftElbow<=75&&p.rightElbow<=75);}
 }assert.equal(ULTRA_MOTION_LIMITS.rootYaw,0);assert.equal(ULTRA_MOTION_LIMITS.rootTravel,0);
});
test("unsupported body motion and reduced motion are neutral",()=>{
 for(const x of ["walk","jump","turn","look_around","__proto__"])assert.deepEqual(ultraTarget(x),ultraTarget("idle"));
 assert.deepEqual(ultraGestureAt("greet",900,1800,true),ultraTarget("idle"));
});
test("smooth interpolation and invalid inputs stay bounded",()=>{
 const a=ultraTarget("idle"),b=ultraTarget("greet");assert.deepEqual(interpolateUltraPose(a,b,0),a);assert.deepEqual(interpolateUltraPose(a,b,1),b);
 assert.ok(interpolateUltraPose(a,b,.01).rightArm<.01);assert.ok(interpolateUltraPose(a,b,.99).rightArm>b.rightArm-.01);
 assert.equal(constrainUltraPose({...a,yaw:180,pitch:Infinity}).yaw,15);assert.equal(constrainUltraPose({...a,yaw:180,pitch:Infinity}).pitch,0);
});
import {guideSelector,guidePlacement,autonomyGuide} from "../lib/jia/guidePlacement.ts";
test("guidance only resolves registered semantic controls on exact route",()=>{assert.equal(guideSelector("jobs-match","/jobs"),'[data-jia-guide="jobs-match"]');for(const x of ["#submit","__proto__","jobs-match,button","jobs-pay"])assert.equal(guideSelector(x,"/jobs"),null);assert.equal(guideSelector("jobs-match","/abonnement"),null);assert.equal(autonomyGuide("jobs_idle_match","/jobs"),"jobs-match");assert.equal(autonomyGuide("external_signal","/jobs"),null);});
test("guidance positions beside a control, never overlapping it or navigation",()=>{const v={left:8,top:8,width:344,height:500},r={left:150,top:210,width:80,height:44};const p=guidePlacement(r,v);assert.ok(p);assert.ok(p.left+96<=r.left||p.left>=r.left+r.width||p.top+96<=r.top||p.top>=r.top+r.height);assert.ok(p.left>=8&&p.top>=8&&p.left+96<=352&&p.top+96<=508);assert.equal(guidePlacement({...r,top:520},v),null);assert.equal(guidePlacement({left:8,top:8,width:344,height:500},v),null);});
test("guide UI is passive and attached to existing local autonomy",()=>{const s=readFileSync("components/JiaPresence.tsx","utf8"),h=readFileSync("components/jia/useJiaGuide.ts","utf8");assert.match(s,/autonomyGuide\(decision.id,pathname\)/);assert.match(s,/pointer-events-none fixed inset-0/);assert.match(h,/elementFromPoint/);assert.match(h,/prefers-reduced-motion/);assert.doesNotMatch(h,/\.click\(|\.scrollIntoView\(|\.focus\(/);});

test("guide registry extends to read-only navigation across talent, recruiter and partner",()=>{const expected={"applications-progress":"/candidatures","applications-email":"/candidatures","career-profile":"/career-os","career-gps":"/career-os","career-gap":"/career-os","recruiter-new-job":"/recruiter/jobs","recruiter-listings":"/recruiter/jobs","partner-copy-referral":"/partner/referral"};for(const [id,path] of Object.entries(expected)){assert.equal(guideSelector(id,path),'[data-jia-guide="'+id+'"]');assert.equal(guideSelector(id,"/partner/payment"),null);}assert.equal(autonomyGuide("application_followup","/candidatures"),"applications-progress");assert.equal(autonomyGuide("career_next_step","/career-os"),"career-gps");assert.equal(autonomyGuide("profile_gap","/career-os"),"career-profile");});
test("guidance revalidates target after fade and serializes transitions",()=>{const h=readFileSync("components/jia/useJiaGuide.ts","utf8"),s=readFileSync("components/JiaPresence.tsx","utf8");assert.match(h,/phaseRef.current=next;setPhase/);assert.match(h,/token!==epoch.current/);assert.match(h,/const fresh=resolveGuide/);assert.match(s,/duration:guideReduced\?0:0.18/);assert.doesNotMatch(h,/\.click\(|\.scrollIntoView\(|\.focus\(/);});

test("Ultra floating renderer is gated and rig is limited to authored upper-body joints",()=>{const s=readFileSync("components/jia/JiaFloatingUltra.tsx","utf8"),p=readFileSync("components/JiaPresence.tsx","utf8"),stage=readFileSync("components/jia/JiaUltraStage.tsx","utf8"),core=readFileSync("scripts/jia-ultra-asset-core.mjs","utf8");assert.match(s,/!android\|\|!candidate\|\|!active/);assert.match(p,/direction=\{guide.placement.direction\}/);assert.match(stage,/o instanceof THREE.Bone/);assert.match(stage,/ULTRA_FACE_MORPHS.every/);assert.match(stage,/cancelAnimationFrame/);assert.match(core,/Authored upper-body and pointing bones required/);});

import {visemeAt,neutralViseme} from "../lib/jia/ultraVisemes.ts";
test("visemes are driven only by a valid audio clock and timed cue track",()=>{const cues=[{atMs:0,weights:{}},{atMs:100,weights:{jawOpen:1,mouthPucker:.5}},{atMs:200,weights:{}}];assert.equal(visemeAt(cues,50).jawOpen,.5);assert.equal(visemeAt(cues,150).mouthPucker,.25);assert.deepEqual(visemeAt(cues,200),neutralViseme());assert.deepEqual(visemeAt([],50),neutralViseme());assert.deepEqual(visemeAt([...cues].reverse(),50),neutralViseme());});

test("mouth closure corrective cannot exceed jaw opening and stays neutral without audio",()=>{const cues=[{atMs:0,weights:{}},{atMs:100,weights:{jawOpen:.2,mouthClose:1}},{atMs:200,weights:{}}];assert.equal(visemeAt(cues,100).mouthClose,.2);assert.equal(visemeAt(cues,50).mouthClose,.1);assert.equal(visemeAt([{atMs:0,weights:{mouthClose:1}},{atMs:100,weights:{}}],0).mouthClose,0);});


test("malformed or non-neutral-ending audio tracks fail closed",()=>{assert.deepEqual(visemeAt([{atMs:0,weights:{}},{atMs:100,weights:{jawOpen:1}}],50),neutralViseme());assert.deepEqual(visemeAt([{atMs:0,weights:null},{atMs:100,weights:{}}],50),neutralViseme());assert.deepEqual(visemeAt([null,{atMs:100,weights:{}}],50),neutralViseme());});

test("both approved Ultra mounts forward timed speech only while speaking",()=>{const f=readFileSync("components/jia/JiaFloatingUltra.tsx","utf8"),a=readFileSync("components/jia/JiaAvatarExperience.tsx","utf8");assert.ok(f.includes("speech={speaking&&active?speech:undefined}"));assert.ok(a.includes("speech={speaking?speech:undefined}"));});

import {facePose,applyFacePose,FACE_CHANNELS} from "../lib/jia/ultraFacePose.ts";
test("jaw/neck bindings receive identical visemes and return to neutral",()=>{
 const binding=()=>({morphTargetDictionary:Object.fromEntries(FACE_CHANNELS.map((k,i)=>[k,i])),morphTargetInfluences:FACE_CHANNELS.map(()=>0)});
 const face=binding(),neck=binding(),p=facePose({jawOpen:.7,mouthClose:.9,mouthFunnel:.1,mouthPucker:.2},true,"speak",600,false);
 assert.equal(p.mouthClose,.7);assert.ok(applyFacePose([face,neck],p));assert.deepEqual(face.morphTargetInfluences,neck.morphTargetInfluences);
 assert.equal(applyFacePose([face,neck],p),false);assert.ok(applyFacePose([face,neck],facePose(neutralViseme(),false,"idle",0,false)));assert.ok(face.morphTargetInfluences.every(x=>x===0));
 assert.throws(()=>applyFacePose([{}],p));assert.ok(Object.values(facePose(neutralViseme(),false,"greet",900,true)).every(x=>x===0));
});
test("runtime requires the synchronized neck and uses the same pose for face and neck",()=>{const s=readFileSync("components/jia/JiaUltraStage.tsx","utf8"),core=readFileSync("scripts/jia-ultra-asset-core.mjs","utf8");assert.match(s,/names\[0\]!\,names\[6\]!/);assert.match(s,/applyFacePose\(faceMeshes,facePose/);assert.match(core,/Skinned neck with all synchronized facial morphs required/);});
