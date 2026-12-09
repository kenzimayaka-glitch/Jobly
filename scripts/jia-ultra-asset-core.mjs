import {createHash} from "node:crypto";
export const gitBlobSha1=bytes=>createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
export const sha256=bytes=>createHash("sha256").update(bytes).digest("hex");
export function parseGlb(buffer){
 if(buffer.length<20||buffer.toString("ascii",0,4)!=="glTF"||buffer.readUInt32LE(4)!==2||buffer.readUInt32LE(8)!==buffer.length)throw Error("Invalid GLB v2 header");
 const length=buffer.readUInt32LE(12);
 if(buffer.toString("ascii",16,20)!=="JSON"||length%4!==0||20+length>buffer.length)throw Error("Invalid GLB JSON chunk");
 const doc=JSON.parse(buffer.toString("utf8",20,20+length));
 if(doc.asset?.version!=="2.0")throw Error("Invalid glTF asset version");
 return doc;
}
export function glbStructure(doc){
 const meshes=doc.meshes??[],nodes=doc.nodes??[],primitives=meshes.flatMap(m=>m.primitives??[]);
 const namedMorphs=meshes.flatMap(m=>m.extras?.targetNames??[]);
 const nodeNames=nodes.map(n=>n.name??"");
 const skinNodes=nodes.filter(n=>n.skin!==undefined&&n.mesh!==undefined&&doc.skins?.[n.skin]?.joints?.length);
 const skinned=skinNodes.flatMap(n=>meshes[n.mesh]?.primitives??[]).filter(p=>p.attributes?.JOINTS_0!==undefined&&p.attributes?.WEIGHTS_0!==undefined);
 const face=meshes.find(m=>m.name==="JIA_FACE_LOCKED");
 const facePrimitives=face?.primitives??[];
 const faceTargets=face?.extras?.targetNames??[];
 const faceMaterials=facePrimitives.map(p=>doc.materials?.[p.material]).filter(Boolean);
 const faceSkin=skinNodes.some(n=>meshes[n.mesh]===face);
 return {vertices:primitives.reduce((sum,p)=>sum+(doc.accessors?.[p.attributes?.POSITION]?.count??0),0),meshes:meshes.length,skins:doc.skins?.length??0,skinnedPrimitives:skinned.length,animations:doc.animations?.length??0,textures:doc.textures?.length??0,morphTargets:primitives.reduce((sum,p)=>sum+(p.targets?.length??0),0),namedMorphs,nodeNames,face:{exists:!!face,skin:faceSkin,targets:faceTargets,geometry:facePrimitives.length>0&&facePrimitives.every(p=>p.attributes?.POSITION!==undefined&&p.attributes?.NORMAL!==undefined&&p.attributes?.TEXCOORD_0!==undefined&&p.attributes?.JOINTS_0!==undefined&&p.attributes?.WEIGHTS_0!==undefined),materials:faceMaterials.length===facePrimitives.length&&faceMaterials.length>0&&faceMaterials.every(m=>m.pbrMetallicRoughness?.baseColorTexture&&m.normalTexture&&m.pbrMetallicRoughness?.metallicRoughnessTexture),targetCount:Math.min(...facePrimitives.map(p=>p.targets?.length??0),faceTargets.length)}};
}
export const REQUIRED_MORPHS=["eyeBlinkLeft","eyeBlinkRight","jawOpen","mouthSmileLeft","mouthSmileRight","mouthFunnel","mouthPucker","browInnerUp","browDownLeft","browDownRight","eyeWideLeft","eyeWideRight","mouthClose"];
export const REQUIRED_BONES=["JIA_HEAD","JIA_SHOULDER_L","JIA_SHOULDER_R","JIA_ELBOW_L","JIA_ELBOW_R","JIA_INDEX_L","JIA_INDEX_R"];
export const REVIEW_KEYS=["rightsConfirmed","front","left15","right15","visibleContours","neutral","smile","expressionContinuity","wardrobeInvariance","videoMotion","armAndFingerPointing","actualVoiceVisemes","physicalDeviceFluidity"];
export function ultraStructuralErrors(doc){
 const s=glbStructure(doc),errors=[];
 if(!s.face.exists||!s.face.skin||!s.face.geometry)errors.push("Separate skinned JIA_FACE_LOCKED mesh with normals, UV and weights required");
 if(!s.face.materials)errors.push("Face PBR base color, normal, metallic/roughness textures required");
 if(!s.skins||!s.skinnedPrimitives)errors.push("Articulated skin and weights required");
 const joints=new Set((doc.skins??[]).flatMap(skin=>(skin.joints??[]).map(i=>doc.nodes?.[i]?.name)));
 if(!REQUIRED_BONES.every(n=>joints.has(n)))errors.push("Authored upper-body and pointing bones required");
 if(!REQUIRED_MORPHS.every(n=>s.face.targets.includes(n))||s.face.targetCount<REQUIRED_MORPHS.length)errors.push("Named facial morph targets required");
 for(const name of ["JIA_HAIR","JIA_WARDROBE","JIA_ACCESSORIES","JIA_EYE_LEFT","JIA_EYE_RIGHT","JIA_NECK"])if(!s.nodeNames.includes(name))errors.push("Missing independent node "+name);
 const neck=(doc.meshes??[]).find(m=>m.name==="JIA_NECK");
 const neckTargets=neck?.extras?.targetNames??[];
 if(!neck||!REQUIRED_MORPHS.every(n=>neckTargets.includes(n))||!(neck.primitives??[]).length||!neck.primitives.every(p=>p.attributes?.JOINTS_0!==undefined&&p.attributes?.WEIGHTS_0!==undefined&&(p.targets?.length??0)>=REQUIRED_MORPHS.length)||!(doc.nodes??[]).some(n=>n.skin!==undefined&&doc.meshes?.[n.mesh]===neck))errors.push("Skinned neck with all synchronized facial morphs required");
 return errors;
}
export function jpegDimensions(b){
 if(b[0]!==255||b[1]!==216)throw Error("Not JPEG");
 for(let i=2;i+9<b.length;){if(b[i++]!==255)break;while(b[i]===255)i++;const marker=b[i++];if(marker===0xda||marker===0xd9)break;const len=b.readUInt16BE(i);if(len<2||i+len>b.length)break;if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker))return {width:b.readUInt16BE(i+5),height:b.readUInt16BE(i+3)};i+=len;}throw Error("JPEG dimensions unavailable");
}
