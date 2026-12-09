/** Timed viseme input for an actual speech engine. No estimated phonemes from text.
 * Times are in milliseconds on the audio clock supplied by the speech provider.
 */
export const VISEME_KEYS=["jawOpen","mouthFunnel","mouthPucker","mouthClose"] as const;
export type VisemeKey=typeof VISEME_KEYS[number];
export type VisemeWeights=Record<VisemeKey,number>;
export type VisemeCue={atMs:number;weights:Partial<VisemeWeights>};
export const neutralViseme=():VisemeWeights=>({jawOpen:0,mouthFunnel:0,mouthPucker:0,mouthClose:0});
function bounded(value:unknown){return typeof value==="number"&&Number.isFinite(value)?Math.max(0,Math.min(1,value)):0;}
export function visemeAt(cues:readonly VisemeCue[],audioMs:number):VisemeWeights{
 if(!Number.isFinite(audioMs)||audioMs<0||!cues.length||cues.length>10000)return neutralViseme();
 let prev:VisemeCue|undefined,next:VisemeCue|undefined,last=-1;
 for(const c of cues){if(!c||!c.weights||typeof c.weights!=="object"||!Number.isFinite(c.atMs)||c.atMs<0||c.atMs<=last)return neutralViseme();last=c.atMs;if(c.atMs<=audioMs)prev=c;else if(!next)next=c;}
 if(!prev||!next)return neutralViseme();
 // A track must explicitly return to neutral at its final cue; reject malformed
 // tracks rather than letting the renderer animate unbounded or stale speech.
 const final=cues[cues.length-1];if(VISEME_KEYS.some(k=>bounded(final.weights[k])!==0))return neutralViseme();
 const t=Math.max(0,Math.min(1,(audioMs-prev.atMs)/(next.atMs-prev.atMs)));
 const weights=Object.fromEntries(VISEME_KEYS.map(k=>[k,bounded(prev!.weights[k])*(1-t)+bounded(next!.weights[k])*t])) as VisemeWeights;
 // mouthClose is a corrective for the open-jaw shape, never an independent full deformation.
 weights.mouthClose=Math.min(weights.mouthClose,weights.jawOpen);
 return weights;
}
