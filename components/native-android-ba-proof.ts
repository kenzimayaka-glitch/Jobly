"use client";
const MAX=10*1024*1024,CHUNK=24*1024;
const types=new Set(["image/jpeg","image/png","application/pdf"]);
const obj=(x:unknown):Record<string,unknown>=>x&&typeof x==="object"&&!Array.isArray(x)?x as Record<string,unknown>:{};
const baRoute=(r:string)=>r==="/partner/onboarding"||r==="/partner/kyc";
type Side={mime:string;bytes:Uint8Array<ArrayBuffer>;offset:number;index:number};
type Proof={front:File;back:File;lat:number;lng:number};
export function createBaProofTransfer(){
 let state:{id:string;front:Side;back:Side;lat:number;lng:number}|null=null;
 function clear(){state?.front.bytes.fill(0);state?.back.bytes.fill(0);state=null;}
 function receive(action:string,raw:string):Proof|null{
  try{
   if(typeof raw!=="string"||raw.length>33000)throw Error("size");
   const o=obj(JSON.parse(raw)),keys=Object.keys(o).sort().join(",");
   if(typeof o.id!=="string"||!(/^[a-f0-9-]{36}$/).test(o.id))throw Error("id");
   const side=(mime:unknown,size:unknown):Side=>{if(typeof mime!=="string"||!types.has(mime)||typeof size!=="number"||!Number.isInteger(size)||size<1||size>MAX)throw Error("side");return {mime,bytes:new Uint8Array(size),offset:0,index:0};};
   if(action==="baProofBegin"){
    if(state||keys!=="backMime,backSize,consents,frontMime,frontSize,id,lat,lng"||typeof o.lat!=="number"||!Number.isFinite(o.lat)||Math.abs(o.lat)>90||typeof o.lng!=="number"||!Number.isFinite(o.lng)||Math.abs(o.lng)>180||typeof o.consents!=="string"||o.consents.length>200)throw Error("begin");
    const c=obj(JSON.parse(o.consents));if(Object.keys(c).sort().join(",")!=="antiFraud,privacy,programme,security"||!Object.values(c).every(x=>x===true))throw Error("consent");
    const front=side(o.frontMime,o.frontSize),back=side(o.backMime,o.backSize);
    state={id:o.id,front,back,lat:o.lat,lng:o.lng};return null;
   }
   const s=state;if(!s||s.id!==o.id)throw Error("id");
   if(action==="baProofChunk"){
    if(keys!=="data,id,index,side"||(o.side!=="front"&&o.side!=="back")||typeof o.data!=="string"||o.data.length>32768||o.data.length%4!==0||!(/^[A-Za-z0-9+/]+={0,2}$/).test(o.data))throw Error("chunk");
    const part=s[o.side];if(o.index!==part.index||(o.side==="back"&&s.front.offset!==s.front.bytes.length))throw Error("order");
    const size=Math.min(CHUNK,part.bytes.length-part.offset),decoded=atob(o.data);if(size<=0||decoded.length!==size)throw Error("length");
    for(let i=0;i<size;i++)part.bytes[part.offset+i]=decoded.charCodeAt(i);part.offset+=size;part.index++;return null;
   }
   if(action!=="baProofSubmit"||keys!=="id"||s.front.offset!==s.front.bytes.length||s.back.offset!==s.back.bytes.length)throw Error("incomplete");
   const proof={front:new File([s.front.bytes.buffer],"identity-front",{type:s.front.mime}),back:new File([s.back.bytes.buffer],"identity-back",{type:s.back.mime}),lat:s.lat,lng:s.lng};clear();return proof;
  }catch{clear();throw Error("Invalid or incomplete identity transfer.");}
 }
 return {receive,clear};
}
export async function submitAndroidBaProof(route:string,token:string,proof:Proof,current:()=>Promise<boolean>,signal:AbortSignal):Promise<"confirmed"|"refused"|"uncertain">{
 if(!baRoute(route)||!await current())return "refused";
 const headers={Authorization:"Bearer "+token},url="/api/partner/ba-onboarding";
 const read=async(path:string)=>{const r=await fetch(path,{headers,signal,cache:"no-store",redirect:"error"});return r.ok?obj(await r.json()):null;};
 const initial=await read("/api/partner/native-referral?view="+encodeURIComponent(route));
 if(!initial||initial.route!==route||initial.canSubmit!==true||!await current())return "refused";
 const body=new FormData();body.set("locationText","Position relevée sur Android");body.set("locationLat",String(proof.lat));body.set("locationLng",String(proof.lng));
 for(const key of ["locationConsent","consentProgramme","consentPrivacy","consentSecurity","consentAntiFraud"])body.set(key,"true");
 body.set("identityFront",proof.front);body.set("identityBack",proof.back);
 const response=await fetch(url,{method:"POST",headers,body,signal,cache:"no-store",redirect:"error"});
 if(!await current())return "uncertain";
 if(response.status!==201)return response.status>=500||response.status===409?"uncertain":"refused";
 const result=obj(await response.json()),agreement=obj(result.agreement);
 if(obj(result.kyc).status!=="SUBMITTED"||typeof agreement.id!=="string"||!agreement.id||typeof agreement.documentContent!=="string")return "uncertain";
 const after=await read(url),kyc=obj(after?.kyc),confirmed=obj(after?.agreement);
 if(!after||kyc.status!=="SUBMITTED"||confirmed.id!==agreement.id||confirmed.documentContent!==agreement.documentContent||!await current())return "uncertain";
 return "confirmed";
}
