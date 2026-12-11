"use client";
export const PROVIDER_TERMS="JOBLY-MOBILITY-PROVIDER-2026-11-05-v1";
export function parseProviderRegistration(raw:string){
 try{
  if(raw.length>2000)return null;const o=obj(JSON.parse(raw));
  if(Object.keys(o).sort().join(",")!=="acceptTerms,city,contactEmail,contactPhone,countryCode,displayName,legalName,providerType,registrationNumber,termsVersion"||!["FINANCE","HOUSING","TRANSPORT"].includes(String(o.providerType))||o.acceptTerms!==true||o.termsVersion!==PROVIDER_TERMS)return null;
  for(const [k,max] of Object.entries({legalName:180,displayName:180,registrationNumber:100,countryCode:2,city:120,contactEmail:254,contactPhone:30})){const v=o[k];if(typeof v!=="string"||v.length>max||/[\x00-\x1f\x7f-\x9f]/.test(v))return null;}
  if(!(o.legalName as string).trim()||!(o.city as string).trim()||!/^[A-Z]{2}$/.test(o.countryCode as string))return null;
  return o as Record<string,string|boolean>;
 }catch{return null;}
}
const MAX=10*1024*1024,CHUNK=24*1024;
const types=new Set(["image/jpeg","image/png","application/pdf"]);
const obj=(x:unknown):Record<string,unknown>=>x&&typeof x==="object"&&!Array.isArray(x)?x as Record<string,unknown>:{};
type Draft=NonNullable<ReturnType<typeof parseProviderRegistration>>;
type Transfer={id:string;mime:string;draft:Draft;bytes:Uint8Array<ArrayBuffer>;offset:number;index:number};
export function createProviderKycTransfer(){
 let state:Transfer|null=null;
 function clear(){state?.bytes.fill(0);state=null;}
 function receive(action:string,value:string):{draft:Draft;file:File}|null{
  try{
   if(typeof value!=="string"||value.length>33000)throw Error("size");
   const o=obj(JSON.parse(value));if(typeof o.id!=="string"||!/^([a-f0-9-]{36})$/.test(o.id))throw Error("id");
   const keys=Object.keys(o).sort().join(",");
   if(action==="providerKycBegin"){
    if(state||keys!=="draft,id,mime,size"||typeof o.mime!=="string"||!types.has(o.mime)||typeof o.size!=="number"||!Number.isInteger(o.size)||o.size<1||o.size>MAX||typeof o.draft!=="string")throw Error("begin");
    const draft=parseProviderRegistration(o.draft);if(!draft)throw Error("draft");
    state={id:o.id,mime:o.mime,draft,bytes:new Uint8Array(o.size),offset:0,index:0};return null;
   }
   const s=state;if(!s||s.id!==o.id)throw Error("transfer");
   if(action==="providerKycChunk"){
    if(keys!=="data,id,index"||o.index!==s.index||typeof o.data!=="string"||o.data.length>32768||o.data.length%4!==0||!(/^[A-Za-z0-9+/]+={0,2}$/).test(o.data))throw Error("chunk");
    const decoded=atob(o.data),size=Math.min(CHUNK,s.bytes.length-s.offset);
    if(size<=0||decoded.length!==size)throw Error("length");
    for(let i=0;i<size;i++)s.bytes[s.offset+i]=decoded.charCodeAt(i);
    s.offset+=size;s.index++;return null;
   }
   if(action!=="providerKycSubmit"||keys!=="id"||s.offset!==s.bytes.length)throw Error("incomplete");
   const file=new File([s.bytes.buffer],"kyc",{type:s.mime}),draft=s.draft;clear();return {file,draft};
  }catch{clear();throw Error("Invalid or incomplete receipt.");}
 }
 return {receive,clear};
}

export async function registerAndroidProvider(proof:{draft:Draft;file:File},token:string,current:()=>Promise<boolean>,signal:AbortSignal):Promise<"confirmed"|"refused"|"uncertain">{
 const url="/api/mobility/partner/me",headers={Authorization:"Bearer "+token};
 const read=async()=>{const r=await fetch(url,{headers,signal,cache:"no-store",redirect:"error"});return r.ok?obj(await r.json()):null;};
 const eligible=async()=>{const d=await read();return d?.provider===null&&d.termsVersion===PROVIDER_TERMS&&await current();};
 if(!await eligible())return "refused";
 const form=new FormData();form.set("file",proof.file);
 const up=await fetch("/api/mobility/partner/kyc-document",{method:"POST",headers,body:form,signal,cache:"no-store",redirect:"error"});
 if(up.status!==201)return up.status>=500?"uncertain":"refused";
 const path=obj(await up.json()).storagePath;
 if(typeof path!=="string"||path.length>500||path.includes("..")||!await eligible())return "uncertain";
 const response=await fetch(url,{method:"POST",headers:{...headers,"Content-Type":"application/json","x-jobly-native-provider-create":"1"},body:JSON.stringify({...proof.draft,kycEvidenceStoragePath:path}),signal,cache:"no-store",redirect:"error"});
 if(response.status!==201||!await current())return "uncertain";
 const p=obj(obj(await response.json()).provider),after=obj((await read())?.provider);
 if(typeof p.id!=="string"||after.id!==p.id||after.providerType!==proof.draft.providerType||after.kycEvidenceStoragePath!==path||after.status!=="PENDING_REVIEW"||after.kycStatus!=="PENDING"||after.contractVersion!==PROVIDER_TERMS||!await current())return "uncertain";
 return "confirmed";
}
