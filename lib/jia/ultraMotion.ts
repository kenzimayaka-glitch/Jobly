/** Upper-body animation contract for the future qualified Ultra rig.
 * Pure functions; no legacy avatar, no pointer tracking and no autonomous travel.
 * Angles in degrees, times in milliseconds. This module is not a renderer.
 */
export const ULTRA_MOTION_LIMITS={yaw:15,pitch:8,roll:6,rootYaw:0,rootTravel:0} as const;
export type UltraPose={yaw:number;pitch:number;roll:number;leftArm:number;rightArm:number;leftElbow:number;rightElbow:number};
export type UltraIntent="idle"|"greet"|"listen"|"speak"|"explain"|"confirm"|"think"|"farewell";
const neutral:UltraPose={yaw:0,pitch:0,roll:0,leftArm:0,rightArm:0,leftElbow:0,rightElbow:0};
const targets:Record<UltraIntent,UltraPose>={
 idle:neutral,greet:{...neutral,yaw:4,roll:2,rightArm:24,rightElbow:55},
 listen:{...neutral,pitch:3,roll:3},speak:{...neutral,yaw:2,leftArm:8,rightArm:12,leftElbow:15,rightElbow:20},
 explain:{...neutral,yaw:5,leftArm:18,rightArm:20,leftElbow:28,rightElbow:32},
 confirm:{...neutral,pitch:6},think:{...neutral,yaw:-7,pitch:2,roll:3},
 farewell:{...neutral,yaw:-4,rightArm:20,rightElbow:45},
};
function bound(n:number,lo:number,hi:number){return Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):0;}
export function constrainUltraPose(p:UltraPose):UltraPose{
 return {yaw:bound(p.yaw,-15,15),pitch:bound(p.pitch,-8,8),roll:bound(p.roll,-6,6),
 leftArm:bound(p.leftArm,0,35),rightArm:bound(p.rightArm,0,35),leftElbow:bound(p.leftElbow,0,75),rightElbow:bound(p.rightElbow,0,75)};
}
export function ultraTarget(intent:unknown):UltraPose{
 return constrainUltraPose(typeof intent==="string"&&Object.prototype.hasOwnProperty.call(targets,intent)?targets[intent as UltraIntent]:neutral);
}
/** Quintic easing with zero velocity and acceleration at endpoints. */
export function interpolateUltraPose(from:UltraPose,to:UltraPose,progress:number):UltraPose{
 const a=constrainUltraPose(from),b=constrainUltraPose(to),t=bound(progress,0,1),s=t*t*t*(t*(6*t-15)+10);
 return constrainUltraPose({yaw:a.yaw+(b.yaw-a.yaw)*s,pitch:a.pitch+(b.pitch-a.pitch)*s,roll:a.roll+(b.roll-a.roll)*s,
 leftArm:a.leftArm+(b.leftArm-a.leftArm)*s,rightArm:a.rightArm+(b.rightArm-a.rightArm)*s,
 leftElbow:a.leftElbow+(b.leftElbow-a.leftElbow)*s,rightElbow:a.rightElbow+(b.rightElbow-a.rightElbow)*s});
}
export function ultraGestureAt(intent:unknown,elapsedMs:number,durationMs:number,reducedMotion=false):UltraPose{
 if(reducedMotion||!Number.isFinite(elapsedMs)||!Number.isFinite(durationMs)||durationMs<600||elapsedMs<=0||elapsedMs>=durationMs)return {...neutral};
 const edge=Math.min(450,durationMs/2);
 const phase=Math.min(1,elapsedMs/edge,(durationMs-elapsedMs)/edge);
 return interpolateUltraPose(neutral,ultraTarget(intent),phase);
}
