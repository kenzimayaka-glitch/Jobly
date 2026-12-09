/** Strict authored rig convention: local +Y up, frontal +Z; bone rotations
 * relative to bind orientation. Actual directional pointing must be visually
 * calibrated against the approved model before release. No root motion.
 */
import {ultraGestureAt,ultraTarget,type UltraPose} from "./ultraMotion";
export const ULTRA_BONES=["JIA_HEAD","JIA_SHOULDER_L","JIA_SHOULDER_R","JIA_ELBOW_L","JIA_ELBOW_R","JIA_INDEX_L","JIA_INDEX_R"] as const;
export type UltraBone=typeof ULTRA_BONES[number];
export type GuideDirection="left"|"right"|"up"|"down";
export type Rotation=readonly [number,number,number];
export type RigPose=Record<UltraBone,Rotation>;
export const ULTRA_FACE_MORPHS=["eyeBlinkLeft","eyeBlinkRight","jawOpen","mouthSmileLeft","mouthSmileRight","mouthFunnel","mouthPucker","browInnerUp","browDownLeft","browDownRight","eyeWideLeft","eyeWideRight","mouthClose"] as const;
export function rigPose(p:UltraPose):RigPose{
 return {JIA_HEAD:[p.pitch,p.yaw,p.roll],JIA_SHOULDER_L:[-p.leftArm,0,-p.leftArm],JIA_SHOULDER_R:[-p.rightArm,0,p.rightArm],JIA_ELBOW_L:[-p.leftElbow,0,0],JIA_ELBOW_R:[-p.rightElbow,0,0],JIA_INDEX_L:[0,0,0],JIA_INDEX_R:[0,0,0]};
}
export function pointPose(direction:GuideDirection):RigPose{
 const p=rigPose(ultraTarget("idle"));
 if(direction==="left"){p.JIA_HEAD=[0,-8,0];p.JIA_SHOULDER_R=[-15,0,65];p.JIA_ELBOW_R=[-20,0,0];p.JIA_INDEX_R=[0,0,0];}
 else if(direction==="right"){p.JIA_HEAD=[0,8,0];p.JIA_SHOULDER_L=[-15,0,-65];p.JIA_ELBOW_L=[-20,0,0];p.JIA_INDEX_L=[0,0,0];}
 else if(direction==="up"){p.JIA_HEAD=[-5,0,0];p.JIA_SHOULDER_R=[-75,0,20];p.JIA_ELBOW_R=[-35,0,0];}
 else if(direction==="down"){p.JIA_HEAD=[5,0,0];p.JIA_SHOULDER_R=[-10,0,25];p.JIA_ELBOW_R=[-12,0,0];}
 return p;
}
export function blendRig(a:RigPose,b:RigPose,t:number):RigPose{
 const x=Number.isFinite(t)?Math.min(1,Math.max(0,t)):0,s=x*x*x*(x*(6*x-15)+10);
 return Object.fromEntries(ULTRA_BONES.map(n=>[n,a[n].map((v,i)=>v+(b[n][i]-v)*s)])) as unknown as RigPose;
}
export function gestureRig(intent:unknown,elapsed:number,duration:number):RigPose{return rigPose(ultraGestureAt(intent,elapsed,duration));}
