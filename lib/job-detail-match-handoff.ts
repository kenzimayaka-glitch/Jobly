/** Short-lived, owner-bound presentation handoff from the authenticated catalogue.
 * Not an authorization decision or a second matching engine. No persistence or candidate values. */
export type DetailCriterion={id:string;label:string;score:number|null;weight:number;required:boolean;status:"MATCH"|"PARTIAL"|"MISMATCH"|"UNKNOWN";expectedValue?:string|null};
export type DetailMatch={score:number|null;confidence:number|null;criteria:DetailCriterion[];expiresAt:number};
type Row={id:string;source:string;matchPercent?:number;matchConfidence?:number;matchBreakdown?:unknown};
let current:{owner:string;expires:number;rows:Map<string,DetailMatch>}|null=null;
export const detailPercent=(v:unknown):number|null=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=100?v:null;
const bounded=(v:unknown,max:number)=>typeof v==="string"?v.slice(0,max):"";
export function publishDetailMatches(owner:string,rows:Row[]){
 if(!owner)return;
 const values=new Map<string,DetailMatch>();const expiresAt=Date.now()+120_000;
 for(const row of rows.slice(0,400)){
   if(!/^[A-Za-z0-9_-]{1,160}$/.test(row.id)||!["discovery","recruiter"].includes(row.source))continue;
   const criteria:DetailCriterion[]=Array.isArray(row.matchBreakdown)?row.matchBreakdown.slice(0,40).flatMap((v:unknown)=>{
     if(!v||typeof v!=="object")return [];
     const item=v as Record<string,unknown>;const id=bounded(item.id,100),label=bounded(item.label,180);
     const status=item.status;
     if(!id||!label||(status!=="MATCH"&&status!=="PARTIAL"&&status!=="MISMATCH"&&status!=="UNKNOWN"))return [];
     return [{id,label,status,score:detailPercent(item.score),weight:typeof item.weight==="number"&&Number.isFinite(item.weight)?item.weight:0,required:item.required===true,expectedValue:bounded(item.expectedValue,300)||null}];
   }):[];
   const confidence=detailPercent(row.matchConfidence);
   values.set(row.source+":"+row.id,{score:criteria.some(x=>x.score!==null)?detailPercent(row.matchPercent):null,confidence,criteria,expiresAt});
 }
 current={owner,expires:expiresAt,rows:values};
}
export function readDetailMatch(owner:string,id:string,source:string):DetailMatch|null{
 if(!current||current.expires<=Date.now()){current=null;return null;}
 return current.owner===owner?current.rows.get(source+":"+id)??null:null;
}
export function clearDetailMatches(){current=null;}
