// Operator-only: use the official Storage API from a trusted machine.
import {createClient} from "@supabase/supabase-js";
const ref="mpoyaegtwtmhookdzqdy";
const url="https://"+ref+".supabase.co";
const key=process.env.JOBLY_STORAGE_PROD_SECRET;
const apply=process.argv.includes("--apply");
if(process.env.JOBLY_PROD_REF!==ref||!key)throw Error("Explicit JOBLY-PROD reference and local server credential required.");
if(key.startsWith("eyJ")){
 const p=JSON.parse(Buffer.from(key.split(".")[1],"base64url"));
 if(p.ref!==ref||p.role!=="service_role")throw Error("Wrong project or credential role.");
}else if(!key.startsWith("sb_secret_"))throw Error("Server credential required.");
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const plan=[
 ["jobly-events",10485760,["image/jpeg","image/png","image/webp","image/gif","application/pdf","video/mp4"]],
 ["mobility-documents",10485760,["application/pdf","image/jpeg","image/png","image/webp"]],
 ["recruitment-listings",52428800,["application/pdf","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","text/html","image/jpeg"]],
 ["talent-cvs",3145728,["application/pdf"]]
];
const same=(a,b)=>JSON.stringify([...(a??[])].sort())===JSON.stringify([...b].sort());
const desired=(b,limit,mimes)=>b.public===false&&Number(b.file_size_limit)===limit&&same(b.allowed_mime_types,mimes);
const known=(b,id,limit,mimes)=>desired(b,limit,mimes)||(b.public===false&&(id==="jobly-events"?(Number(b.file_size_limit)===10485760&&same(b.allowed_mime_types,["image/*","video/*","application/pdf"])):b.file_size_limit===null&&b.allowed_mime_types===null));
async function inspect(id,limit,mimes){
 const q=await db.storage.getBucket(id);
 if(q.error||!q.data||!known(q.data,id,limit,mimes))throw Error("Unexpected bucket configuration: "+id);
 const queue=[""],seen=new Set();let count=0;
 while(queue.length){
  const prefix=queue.shift();
  if(seen.has(prefix))throw Error("Repeated listing path: "+id);
  seen.add(prefix);
  for(let offset=0;;offset+=100){
   const r=await db.storage.from(id).list(prefix,{limit:100,offset,sortBy:{column:"name",order:"asc"}});
   if(r.error||!r.data)throw Error("Cannot list bucket: "+id);
   for(const item of r.data){
    if(item.id===null){queue.push(prefix?prefix+"/"+item.name:item.name);continue;}
    const bytes=Number(item.metadata?.size);
    if(item.metadata?.size==null||!Number.isFinite(bytes)||bytes<0||bytes>limit||!mimes.includes(item.metadata?.mimetype))throw Error("Existing object incompatible: "+id);
    count++;
   }
   if(r.data.length<100)break;
  }
 }
 return {id,objects:count,aligned:desired(q.data,limit,mimes)};
}
const before=[];
for(const [id,limit,mimes] of plan)before.push(await inspect(id,limit,mimes));
console.log(JSON.stringify({mode:apply?"apply":"dry-run",before}));
if(apply){
 for(const [id,limit,mimes] of plan){
  const state=await inspect(id,limit,mimes);
  if(!state.aligned){
   const r=await db.storage.updateBucket(id,{public:false,fileSizeLimit:limit,allowedMimeTypes:mimes});
   if(r.error)throw Error("Bucket update failed: "+id);
  }
  if(!(await inspect(id,limit,mimes)).aligned)throw Error("Bucket verification failed: "+id);
 }
 console.log("JOBLY_STORAGE_CONFIG_RECONCILIATION_OK");
}
// No object deletion, copying, public access change or legacy photo migration.
