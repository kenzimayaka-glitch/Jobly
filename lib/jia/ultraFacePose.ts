import type {VisemeWeights} from "./ultraVisemes";
export const FACE_CHANNELS=["eyeBlinkLeft","eyeBlinkRight","jawOpen","mouthSmileLeft","mouthSmileRight","mouthFunnel","mouthPucker","browInnerUp","browDownLeft","browDownRight","eyeWideLeft","eyeWideRight","mouthClose"] as const;
type Channel=typeof FACE_CHANNELS[number];
export type FacePose=Record<Channel,number>;
export type MorphBinding={morphTargetDictionary?:Record<string,number>;morphTargetInfluences?:number[]};
const bounded=(x:unknown)=>typeof x==="number"&&Number.isFinite(x)?Math.min(1,Math.max(0,x)):0;
export function facePose(visemes:VisemeWeights,speaking:boolean,intent:string,elapsedMs:number,reduced:boolean):FacePose{
 const result=Object.fromEntries(FACE_CHANNELS.map(k=>[k,0])) as FacePose;
 if(reduced)return result;
 if(speaking){for(const k of ["jawOpen","mouthFunnel","mouthPucker","mouthClose"] as const)result[k]=bounded(visemes[k]);result.mouthClose=Math.min(result.mouthClose,result.jawOpen);return result;}
 // Use a single qualified expression channel at a time, without mixing
 // independent shapes outside the speech geometry domain.
 if(!Number.isFinite(elapsedMs)||elapsedMs<0||elapsedMs>=1800)return result;
 const phase=Math.min(1,elapsedMs/450,(1800-elapsedMs)/450);
 const ease=phase*phase*(3-2*phase);
 if(intent==="greet"||intent==="confirm"||intent==="farewell")result.mouthSmileLeft=.55*ease;
 else if(intent==="think")result.browInnerUp=.35*ease;
 return result;
}
export function applyFacePose(meshes:readonly MorphBinding[],pose:FacePose){
 let changed=false;
 for(const mesh of meshes){
  const dict=mesh.morphTargetDictionary,values=mesh.morphTargetInfluences;
  if(!dict||!values||!FACE_CHANNELS.every(k=>Number.isInteger(dict[k])&&dict[k]>=0&&dict[k]<values.length))throw Error("Incomplete face or neck morph binding");
  for(const k of FACE_CHANNELS){const i=dict[k];if(Math.abs(values[i]-pose[k])>0.0001){values[i]=pose[k];changed=true;}}
 }
 return changed;
}
