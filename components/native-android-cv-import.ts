"use client";
const MAX=3*1024*1024,CHUNK=24*1024;
const obj=(x:unknown):Record<string,unknown>=>x&&typeof x==="object"&&!Array.isArray(x)?x as Record<string,unknown>:{};
export function createCvImportTransfer(){
 let state:{id:string;bytes:Uint8Array<ArrayBuffer>;offset:number;index:number}|null=null;
 function clear(){state?.bytes.fill(0);state=null;}
 function receive(action:string,raw:string):File|null{
  try{
   if(raw.length>33000)throw Error("size");const o=obj(JSON.parse(raw)),keys=Object.keys(o).sort().join(",");
   if(typeof o.id!=="string"||!/^[a-f0-9-]{36}$/.test(o.id))throw Error("id");
   if(action==="cvImportBegin"){
    if(state||keys!=="id,mime,size"||o.mime!=="application/pdf"||typeof o.size!=="number"||!Number.isInteger(o.size)||o.size<1||o.size>MAX)throw Error("begin");
    state={id:o.id,bytes:new Uint8Array(o.size),offset:0,index:0};return null;
   }
   const s=state;if(!s||s.id!==o.id)throw Error("transfer");
   if(action==="cvImportChunk"){
    if(keys!=="data,id,index"||o.index!==s.index||typeof o.data!=="string"||o.data.length>32768||o.data.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(o.data))throw Error("chunk");
    const size=Math.min(CHUNK,s.bytes.length-s.offset),decoded=atob(o.data);if(size<=0||decoded.length!==size)throw Error("length");
    for(let i=0;i<size;i++)s.bytes[s.offset+i]=decoded.charCodeAt(i);s.offset+=size;s.index++;return null;
   }
   if(action!=="cvImportSubmit"||keys!=="id"||s.offset!==s.bytes.length||s.bytes.length<5||String.fromCharCode(...s.bytes.subarray(0,5))!=="%PDF-")throw Error("incomplete");
   const file=new File([s.bytes.buffer],"CV.pdf",{type:"application/pdf"});clear();return file;
  }catch{clear();throw Error("Invalid PDF transfer");}
 }
 return {receive,clear};
}
