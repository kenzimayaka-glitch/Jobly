"use client";
import {parsePaymentDraft,paymentRoute} from "./native-b6-residual";
const MAX=10*1024*1024,CHUNK=24*1024;
const types=new Set(["image/jpeg","image/png","image/webp","image/gif","application/pdf"]);
const obj=(x:unknown):Record<string,unknown>=>x&&typeof x==="object"&&!Array.isArray(x)?x as Record<string,unknown>:{};
type Draft=NonNullable<ReturnType<typeof parsePaymentDraft>>;
type Transfer={id:string;mime:string;draft:Draft;bytes:Uint8Array<ArrayBuffer>;offset:number;index:number};
export function createPaymentProofTransfer(){
 let state:Transfer|null=null;
 function clear(){state?.bytes.fill(0);state=null;}
 function receive(action:string,value:string):{draft:Draft;file:File}|null{
  try{
   if(typeof value!=="string"||value.length>33000)throw Error("size");
   const o=obj(JSON.parse(value));if(typeof o.id!=="string"||!/^([a-f0-9-]{36})$/.test(o.id))throw Error("id");
   const keys=Object.keys(o).sort().join(",");
   if(action==="paymentProofBegin"){
    if(state||keys!=="draft,id,mime,size"||typeof o.mime!=="string"||!types.has(o.mime)||typeof o.size!=="number"||!Number.isInteger(o.size)||o.size<1||o.size>MAX||typeof o.draft!=="string")throw Error("begin");
    const draft=parsePaymentDraft(o.draft);if(!draft)throw Error("draft");
    state={id:o.id,mime:o.mime,draft,bytes:new Uint8Array(o.size),offset:0,index:0};return null;
   }
   const s=state;if(!s||s.id!==o.id)throw Error("transfer");
   if(action==="paymentProofChunk"){
    if(keys!=="data,id,index"||o.index!==s.index||typeof o.data!=="string"||o.data.length>32768||o.data.length%4!==0||!(/^[A-Za-z0-9+/]+={0,2}$/).test(o.data))throw Error("chunk");
    const decoded=atob(o.data),size=Math.min(CHUNK,s.bytes.length-s.offset);
    if(size<=0||decoded.length!==size)throw Error("length");
    for(let i=0;i<size;i++)s.bytes[s.offset+i]=decoded.charCodeAt(i);
    s.offset+=size;s.index++;return null;
   }
   if(action!=="paymentProofSubmit"||keys!=="id"||s.offset!==s.bytes.length)throw Error("incomplete");
   const file=new File([s.bytes.buffer],"receipt",{type:s.mime}),draft=s.draft;clear();return {file,draft};
  }catch{clear();throw Error("Invalid or incomplete receipt.");}
 }
 return {receive,clear};
}
export async function submitAndroidPaymentProof(route:string,token:string,proof:{draft:Draft;file:File},isCurrent:()=>Promise<boolean>,signal:AbortSignal):Promise<"confirmed"|"refused"|"uncertain">{
 if(!paymentRoute(route)||!await isCurrent())return "refused";
 const id=route.split("/").pop()!,url="/api/events/payments/"+id+"/manual",headers={Authorization:"Bearer "+token};
 const read=async()=>{const r=await fetch(url,{headers,signal,cache:"no-store",redirect:"error"});return r.ok?obj(await r.json()):null;};
 const initial=await read();if(!initial||obj(initial.payment).id!==id||obj(initial.payment).status!=="PENDING"||initial.canSubmit!==true||!await isCurrent())return "refused";
 const form=new FormData();form.append("file",proof.file);
 const upload=await fetch("/api/events/payments/proof",{method:"POST",headers,body:form,signal,cache:"no-store",redirect:"error"});
 if(!upload.ok)return upload.status>=500?"uncertain":"refused";
 const path=obj(await upload.json()).proofPath;
 if(typeof path!=="string"||path.length>500||path.includes("..")||!await isCurrent())return "uncertain";
 const body={paymentMethod:proof.draft.method,transactionReference:proof.draft.reference,proofPath:path,notes:proof.draft.notes};
 const response=await fetch(url,{method:"POST",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify(body),signal,cache:"no-store",redirect:"error"});
 if(!await isCurrent())return "uncertain";
 if(response.status!==201&&response.status!==409)return response.status>=500?"uncertain":"refused";
 const after=await read(),submission=obj(after?.submission);
 if(!after||obj(after.payment).id!==id||submission.proofPath!==path||submission.transactionReference!==body.transactionReference||submission.paymentMethod!==body.paymentMethod||!["SUBMITTED","APPROVED"].includes(String(submission.status))||!await isCurrent())return "uncertain";
 return "confirmed";
}
