import {JIA_APPEARANCE_INTERVAL_MS} from "./appearance-rotation.ts";
// A review reference is never a runtime asset. Only separately qualified
// combinations with a matching immutable identity and asset digest are eligible.
export type QualifiedLook = {id:string;outfit:string;hairstyle:string;accessories:readonly string[];status:string;identitySha256:string;assetSha256:string;rigPassed:boolean;visualPassed:boolean;rightsCleared:boolean};
const digest=(s:string)=>/^[a-f0-9]{64}$/.test(s);
const safeId=(s:string)=>/^[a-z0-9][a-z0-9-]{0,79}$/.test(s);
export function eligibleUltraLooks(looks:readonly QualifiedLook[],identitySha256:string):QualifiedLook[]{
  if(!digest(identitySha256))return [];
  const ids=new Set<string>();const result:QualifiedLook[]=[];
  for(const look of looks){
    if(look.status!=="QUALIFIED"||look.identitySha256!==identitySha256||!digest(look.assetSha256)||
       !look.rigPassed||!look.visualPassed||!look.rightsCleared||!safeId(look.id)||!safeId(look.outfit)||
       !safeId(look.hairstyle)||!look.accessories.every(safeId)||ids.has(look.id))continue;
    ids.add(look.id);result.push(look);
  }
  return result.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
}
function hash(value:number):number{
  let x=value>>>0;x=Math.imul(x^(x>>>16),0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return(x^(x>>>16))>>>0;
}
// Permute each N-slot block; constrain its last element not to equal the
// next block's first. This provides all approved combinations and no immediate
// repeats for N>=3. N=2 alternates. No qualified asset -> no avatar substitution.
export function selectUltraLook(looks:readonly QualifiedLook[],identitySha256:string,ms:number):QualifiedLook|null{
  const eligible=eligibleUltraLooks(looks,identitySha256);
  if(!eligible.length||!Number.isFinite(ms))return null;
  if(eligible.length===1)return eligible[0];
  const slot=Math.max(0,Math.floor(ms/JIA_APPEARANCE_INTERVAL_MS)),n=eligible.length;
  if(n===2)return eligible[slot%2];
  const group=Math.floor(slot/n),position=slot%n,first=hash(group+173)%n,next=hash(group+174)%n;
  const rest=Array.from({length:n},(_,i)=>i).filter(i=>i!==first);
  for(let i=rest.length-1;i>0;i--){const j=hash(group+991+i)%(i+1);[rest[i],rest[j]]=[rest[j],rest[i]];}
  if(rest[rest.length-1]===next)[rest[0],rest[rest.length-1]]=[rest[rest.length-1],rest[0]];
  return eligible[[first,...rest][position]];
}

// Release gate: every observed variant must be represented in an eligible look.
// Classification, metadata and synthetic fixtures do not qualify an asset.
export type AppearanceRequirement = {outfits:readonly string[];hairstyles:readonly string[];accessories:readonly string[];pendingReferences:number;observedCombinations:readonly {outfit:string;hairstyle:string;accessories:readonly string[]}[]};
export function ultraCoverage(required:AppearanceRequirement,looks:readonly QualifiedLook[],identitySha256:string){
  const eligible=eligibleUltraLooks(looks,identitySha256);
  const missingOutfits=[...new Set(required.outfits)].filter(id=>!eligible.some(l=>l.outfit===id));
  const missingHairstyles=[...new Set(required.hairstyles)].filter(id=>!eligible.some(l=>l.hairstyle===id));
  const missingAccessories=[...new Set(required.accessories)].filter(id=>!eligible.some(l=>l.accessories.includes(id)));
  const signature=(v:{outfit:string;hairstyle:string;accessories:readonly string[]})=>JSON.stringify([v.outfit,v.hairstyle,[...new Set(v.accessories)].sort()]);
  const signatures=new Set(eligible.map(signature));
  const missingCombinations=[...new Set(required.observedCombinations.map(signature))].filter(s=>!signatures.has(s));
  const ready=required.pendingReferences===0&&eligible.length>0&&required.outfits.length>0&&required.hairstyles.length>0&&required.observedCombinations.length>0&&
    !missingOutfits.length&&!missingHairstyles.length&&!missingAccessories.length&&!missingCombinations.length;
  return {ready,eligibleCount:eligible.length,missingOutfits,missingHairstyles,missingAccessories,missingCombinations,pendingReferences:required.pendingReferences};
}
