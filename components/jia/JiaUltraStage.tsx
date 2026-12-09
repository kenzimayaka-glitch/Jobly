"use client";
import {useEffect,useRef,useState} from "react";
import * as THREE from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import type {UltraCandidate} from "@/lib/jia/ultraRuntime";
import {ULTRA_BONES,ULTRA_FACE_MORPHS,rigPose,pointPose,blendRig,gestureRig,type GuideDirection,type RigPose} from "@/lib/jia/ultraRig";
import {ultraTarget} from "@/lib/jia/ultraMotion";
import {visemeAt,type VisemeCue} from "@/lib/jia/ultraVisemes";
import {facePose,applyFacePose} from "@/lib/jia/ultraFacePose";

const REQUIRED=["JIA_FACE_LOCKED","JIA_HAIR","JIA_WARDROBE","JIA_ACCESSORIES","JIA_EYE_LEFT","JIA_EYE_RIGHT","JIA_NECK"];
function disposeScene(root:THREE.Object3D){
 const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
 root.traverse(o=>{if(o instanceof THREE.Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});
 for(const m of materials){for(const value of Object.values(m))if(value instanceof THREE.Texture)textures.add(value);m.dispose();}
 for(const t of textures)t.dispose();for(const g of geometries)g.dispose();
}
async function verifiedBytes(candidate:UltraCandidate,signal:AbortSignal){
 const res=await fetch(candidate.asset,{signal,credentials:"same-origin",redirect:"error"});
 if(!res.ok)throw Error("Ultra asset unavailable");
 const bytes=await res.arrayBuffer();
 const actual=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
 if(actual!==candidate.sha256)throw Error("Ultra asset hash mismatch");
 return bytes;
}
/** A04-P2: dedicated, static, demand-rendered WebGL stage in Android Alpha WebView.
 * Not a native Filament renderer; P3 animation and on-device qualification remain separate.
 */
export default function JiaUltraStage({candidate,compact=false,direction,intent="idle",active=true,speech}:{candidate:UltraCandidate;compact?:boolean;direction?:GuideDirection;intent?:string;active?:boolean;speech?:{cues:readonly VisemeCue[];audioMs:()=>number}}){
 const request=useRef({direction,intent,active,speech});request.current={direction,intent,active,speech};
 const host=useRef<HTMLDivElement>(null);
 const [state,setState]=useState<"loading"|"ready"|"failed">("loading");
 useEffect(()=>{
  const el=host.current;if(!el)return;
  let closed=false,renderer:THREE.WebGLRenderer|undefined,model:THREE.Group|undefined,observer:ResizeObserver|undefined;
  let contextHandler:((event:Event)=>void)|undefined;
  let raf=0;
  const abort=new AbortController();
  const fail=()=>{if(!closed){setState("failed");renderer?.domElement.remove();}};
  setState("loading");
  async function start(){
   const bytes=await verifiedBytes(candidate,abort.signal);if(closed)return;
   const manager=new THREE.LoadingManager();
   // GLB must be self-contained: never follow external references.
   manager.setURLModifier(url=>{if(url.startsWith("blob:")||url.startsWith("data:"))return url;throw Error("External asset forbidden");});
   const gltf=await new GLTFLoader(manager).parseAsync(bytes,"");
   if(closed){disposeScene(gltf.scene);return;}
   model=gltf.scene;
   const names=REQUIRED.map(n=>model!.getObjectByName(n));
   if(names.some(n=>!n))throw Error("Ultra runtime nodes missing");
   const faceMeshes:THREE.SkinnedMesh[]=[];
   for(const part of [names[0]!,names[6]!]){
    const bindings:THREE.SkinnedMesh[]=[];
    part.traverse(o=>{if(o instanceof THREE.SkinnedMesh&&o.morphTargetDictionary&&o.morphTargetInfluences&&ULTRA_FACE_MORPHS.every(n=>n in o.morphTargetDictionary!))bindings.push(o);});
    if(!bindings.length)throw Error("Ultra face/neck rig missing: "+part.name);
    faceMeshes.push(...bindings);
   }
   const bones=new Map(ULTRA_BONES.map(n=>{const o=model!.getObjectByName(n);if(!(o instanceof THREE.Bone))throw Error("Missing authored bone "+n);return [n,o] as const;}));
   const rest=new Map([...bones].map(([n,b])=>[n,b.quaternion.clone()]));
   const neutral=rigPose(ultraTarget("idle"));let prior:RigPose=neutral,from:RigPose=neutral,started=0,lastKey="";
   function apply(p:RigPose){for(const n of ULTRA_BONES){const [x,y,z]=p[n];bones.get(n)!.quaternion.copy(rest.get(n)!).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(THREE.MathUtils.degToRad(x),THREE.MathUtils.degToRad(y),THREE.MathUtils.degToRad(z),"XYZ")));}}
   // Front-only camera: no orbit controls or pointer-driven gaze. Future head animation must honor JIA_ULTRA_POLICY.floatingPresence.maxHeadYawDegrees.
   // The permanent face is never removed, recolored, or reparented by this renderer.
   const bounds=new THREE.Box3().setFromObject(model);
   if(bounds.isEmpty())throw Error("Empty model");
   const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
   const span=Math.max(size.x,size.y,size.z);
   if(!Number.isFinite(span)||span<=0)throw Error("Invalid model bounds");
   const scene=new THREE.Scene();scene.add(model);
   scene.add(new THREE.HemisphereLight(0xffffff,0x4b5168,2.0));
   const key=new THREE.DirectionalLight(0xffffff,2.1);key.position.set(center.x+span,center.y+span,center.z+span*2);scene.add(key);
   const camera=new THREE.PerspectiveCamera(35,1,span/100,span*100);
   renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"});
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
   renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
   renderer.domElement.setAttribute("aria-hidden","true");renderer.domElement.style.display="block";
   el!.appendChild(renderer.domElement);
   contextHandler=(e:Event)=>{e.preventDefault();fail();};
   renderer.domElement.addEventListener("webglcontextlost",contextHandler);
   const draw=()=>{
    if(closed||!renderer||document.hidden)return;
    const w=el!.clientWidth,h=el!.clientHeight;if(!w||!h)return;
    camera.aspect=w/h;const vfov=THREE.MathUtils.degToRad(camera.fov);
    const hfov=2*Math.atan(Math.tan(vfov/2)*camera.aspect);
    const distance=(span/2)/Math.tan(Math.min(vfov,hfov)/2)*1.35;
    camera.position.set(center.x,center.y,center.z+distance);camera.lookAt(center);camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);renderer.render(scene,camera);
   };
   observer=new ResizeObserver(draw);observer.observe(el!);draw();setState("ready");
   const motionPreference=window.matchMedia("(prefers-reduced-motion: reduce)");
   const tick=(now:number)=>{
    if(closed)return;raf=requestAnimationFrame(tick);
    if(document.hidden||!request.current.active)return;
    const {direction,intent}=request.current;const key=direction?"point:"+direction:intent;
    if(key!==lastKey){from=prior;started=now;lastKey=key;}
    const elapsed=now-started;
    const reduced=motionPreference.matches;
    const target=reduced?neutral:direction?pointPose(direction):gestureRig(intent,elapsed,1800);
    const next=blendRig(from,target,elapsed/300);
    let changed=false;
    if(ULTRA_BONES.some(n=>next[n].some((v,i)=>Math.abs(v-prior[n][i])>0.0001))){apply(next);prior=next;changed=true;}
    const speech=request.current.speech;const weights=visemeAt(reduced?[]:speech?.cues??[],reduced?-1:speech?.audioMs()??-1);
    // All facial channels are applied identically to the mandibular seam.
    if(applyFacePose(faceMeshes,facePose(weights,!!speech,intent,elapsed,reduced)))changed=true;
    if(changed)draw();
   };
   raf=requestAnimationFrame(tick);
  }
  start().catch(()=>{if(!closed){disposeScene(model??new THREE.Group());model=undefined;renderer?.dispose();fail();}});
  return ()=>{closed=true;cancelAnimationFrame(raf);abort.abort();observer?.disconnect();if(renderer){if(contextHandler)renderer.domElement.removeEventListener("webglcontextlost",contextHandler);renderer.domElement.remove();renderer.dispose();}if(model)disposeScene(model);};
 },[candidate.asset,candidate.sha256]);
 return <div className={compact?"relative h-full w-full overflow-hidden":"relative h-44 w-full max-w-[220px] rounded-2xl bg-[#0a1931]"} data-jia-ultra-stage={state}>
  <div ref={host} className="absolute inset-0 overflow-hidden rounded-2xl"/>
  {!compact&&state!=="ready"&&<p role="status" className="absolute inset-0 grid place-items-center p-3 text-center text-xs text-white">{state==="failed"?"Avatar indisponible. Conversation et voix disponibles.":"Chargement de J’IA…"}</p>}
 </div>;
}
