import type {VisemeCue,VisemeWeights} from "./ultraVisemes";
export type PhonemeEvent={atMs:number;phoneme:string};
/** Coarse phonetic mapping from actual provider timing, not text guesses.
 * Does not certify voice quality or visual phonetic accuracy. */
export function phonemeTrack(events:readonly PhonemeEvent[],durationMs:number):VisemeCue[]{
 if(!Number.isFinite(durationMs)||durationMs<=0||events.length>9000)return [];
 const byTime=new Map<number,VisemeCue>();let last=-1;
 for(const e of events){
  if(!e||!Number.isFinite(e.atMs)||e.atMs<0||e.atMs<last||e.atMs>durationMs+20||typeof e.phoneme!=="string")return [];
  last=e.atMs;if(e.atMs>=durationMs)continue;
  const p=e.phoneme;let weights:Partial<VisemeWeights>={};
  if(["p","b","m"].includes(p))weights={jawOpen:1,mouthClose:1};
  else if(["u","o","w"].includes(p))weights={jawOpen:.35,mouthPucker:.65,mouthFunnel:.3};
  else if(["a","A","E"].includes(p))weights={jawOpen:.8};
  byTime.set(e.atMs,{atMs:e.atMs,weights});
 }
 if(!byTime.size)return [];
 if(!byTime.has(0))byTime.set(0,{atMs:0,weights:{}});
 return [...byTime.values(),{atMs:durationMs,weights:{}}].sort((a,b)=>a.atMs-b.atMs);
}
