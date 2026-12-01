import { createClient } from "npm:@supabase/supabase-js@2";
import { ingestHarvestItems } from "../supabase/functions/job-harvest-ingest/harvest-core.ts";
import { runHarvestProcessorBatch } from "../supabase/functions/job-harvest-process/harvest-core.ts";
const ref="ofqqrryamslxoqkklraw",url="https://"+ref+".supabase.co", key=Deno.env.get("SUPABASE_SECRET_KEY")||"";
if(Deno.env.get("E2E_PROJECT_REF")!==ref||Deno.env.get("NEXT_PUBLIC_SUPABASE_URL")!==url||!key.startsWith("sb_secret_"))throw Error("E2E_GUARD");
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const run=crypto.randomUUID(),sourceKey="jobly_e2e_bulk_"+run.replaceAll("-",""),checks:Record<string,unknown>[]=[];let cleanup=false,cleanupAllowed=false;
function assert(v:unknown,code:string): asserts v {if(!v)throw Error(code);}
async function probe(id:string,fn:()=>Promise<void>){try{await fn();checks.push({id,status:"PASS"});}catch(e){checks.push({id,status:"FAIL",reason:e instanceof Error?e.message.slice(0,200):"error"});}}
const day=86400000,now=new Date(),iso=(d:number)=>new Date(now.getTime()+d*day).toISOString();
function item(name:string,overrides:Record<string,unknown>={}){return {sourceKey,url:"https://jobs.e2e.invalid/"+run+"/"+name,title:"Analyste technique "+run.slice(0,8)+" "+name,description:"Nous recherchons un analyste technique pour analyser les données, assurer la qualité et documenter les processus dans une équipe pluridisciplinaire.",countryCode:"SN",location:"Dakar, Sénégal",opportunityType:"emploi",sourceType:"national",sourceCaptureMode:"http",published:iso(-1),deadline:iso(7),...overrides};}
// PostgREST infers GenericStringError for a dynamic projection. Validate the
// actual JSON at this boundary; never assert an unverified response type.
type Table = "Job" | "JobHarvestCapture" | "JobOfferPipeline";
function object(value:unknown,code:string):Record<string,unknown>{
  assert(value!==null && typeof value==="object" && !Array.isArray(value),code);
  return value as Record<string,unknown>;
}
function requiredText(value:unknown,code:string):string{
  assert(typeof value==="string" && value.length>0,code);return value;
}
function nullableText(value:unknown,code:string):string|null{
  if(value===null)return null;return requiredText(value,code);
}
function bool(value:unknown,code:string):boolean{
  assert(typeof value==="boolean",code);return value;
}
function idRow(value:unknown){const r=object(value,"ID_ROW");return {id:requiredText(r.id,"ROW_ID")};}
function ownedRow(value:unknown){const r=object(value,"OWNED_ROW");return {sourceUrl:requiredText(r.sourceUrl,"ROW_SOURCE_URL")};}
function pipelineIdRow(value:unknown){const r=object(value,"PIPELINE_ID_ROW");return {jobId:requiredText(r.jobId,"PIPELINE_JOB_ID")};}
function jobRow(value:unknown){
  const r=object(value,"JOB_ROW"), n=object(r.normalizedContent,"NORMALIZED_CONTENT");
  return {id:requiredText(r.id,"JOB_ID"),sourceUrl:requiredText(r.sourceUrl,"JOB_SOURCE_URL"),
    countryCode:requiredText(r.countryCode,"JOB_COUNTRY"),sourcePublishedAt:nullableText(r.sourcePublishedAt,"JOB_SOURCE_DATE"),
    applicationReady:bool(r.applicationReady,"JOB_APPLICATION_READY"),
    normalizedContent:{sourcePublishedAt:nullableText(n.sourcePublishedAt,"NORMALIZED_SOURCE_DATE"),publicationDateEstimated:bool(n.publicationDateEstimated,"NORMALIZED_ESTIMATED")}};
}
function pipelineRow(value:unknown){
  const r=object(value,"PIPELINE_ROW"), f=object(r.confidence,"PIPELINE_CONFIDENCE");
  return {jobId:requiredText(r.jobId,"PIPELINE_JOB_ID"),status:requiredText(r.status,"PIPELINE_STATUS"),confidence:{publicationDateVerified:bool(f.publicationDateVerified,"PIPELINE_SOURCE_DATE_VERIFIED")}};
}
async function read<T>(table:Table,columns:string,decode:(value:unknown)=>T):Promise<T[]>{
  const r=await db.from(table).select(columns).eq("sourceKey",sourceKey);
  if(r.error)throw Error("READ_"+table);
  assert(Array.isArray(r.data),"READ_SHAPE_"+table);
  return r.data.map(value=>decode(value));
}
try{
 const gate=await db.auth.admin.listUsers({page:1,perPage:1});assert(!gate.error,"E2E_KEY");assert((await read("JobHarvestCapture","id",idRow)).length===0&&(await read("Job","id",idRow)).length===0&&(await read("JobOfferPipeline","jobId",pipelineIdRow)).length===0,"COLLISION");cleanupAllowed=true;
 const items=[item("real",{applicationEmail:"synthetic@example.invalid"}),item("estimated",{published:null,publicationDateEstimated:true,discoveredAt:iso(-2)}),item("stale",{published:iso(-100)}),item("expired",{deadline:iso(-1)}),item("future",{published:iso(1)})];
 await probe("ingest-positive-negative",async()=>{const res=await ingestHarvestItems(db,items),b=await res.json();assert(res.status===200&&b.insertedOrRefreshed===2&&b.expired===2&&b.skipped===1,"INGEST_COUNTS");});
 await probe("ingest-replay-dedupe",async()=>{const res=await ingestHarvestItems(db,items.slice(0,2));assert(res.status===200,"REPLAY_HTTP");assert((await read("JobHarvestCapture","id",idRow)).length===2,"CAPTURE_DUPLICATE");});
 await probe("processor-scoped",async()=>{const r=await runHarvestProcessorBatch(db,{sourceKeys:[sourceKey],limit:40}),b=await r.json();assert(r.status===200&&b.selected===2&&b.processed===2&&b.failed===0&&b.persistenceErrors===0,"PROCESSOR_COUNTS:"+JSON.stringify({selected:b.selected,processed:b.processed,failed:b.failed,quarantined:b.quarantined,persistenceErrors:b.persistenceErrors}));});
 await probe("canonical-date-and-source-only",async()=>{const rows=await read("Job","id,sourceUrl,countryCode,sourcePublishedAt,applicationReady,normalizedContent",jobRow);assert(rows.length===2,"JOB_COUNT");const actual=rows.find(j=>j.sourceUrl.endsWith("/real")),estimated=rows.find(j=>j.sourceUrl.endsWith("/estimated"));assert(actual&&estimated,"JOB_IDENTITIES");assert(actual.countryCode==="SN"&&estimated.countryCode==="SN","COUNTRY");assert(actual.sourcePublishedAt&&actual.normalizedContent.publicationDateEstimated===false,"ACTUAL_DATE");assert(estimated.sourcePublishedAt===null&&estimated.normalizedContent.sourcePublishedAt===null&&estimated.normalizedContent.publicationDateEstimated===true,"ESTIMATED_DATE_MUST_NOT_BECOME_SOURCE");assert(estimated.applicationReady===false,"SOURCE_ONLY_NOT_DIRECT");const p=await read("JobOfferPipeline","jobId,status,confidence",pipelineRow);assert(p.length===2&&p.every(r=>r.status==="READY"),"PIPELINE_READY");assert(p.find(r=>r.jobId===estimated.id)?.confidence?.publicationDateVerified===false,"ESTIMATE_CONFIDENCE");});
 await probe("processor-no-replay",async()=>{const r=await runHarvestProcessorBatch(db,{sourceKeys:[sourceKey],limit:40}),b=await r.json();assert(r.status===200&&b.selected===0,"PROCESSED_REPLAY");});
 await probe("reingest-preserves-job-identities",async()=>{const before=await read("Job","id",idRow);await ingestHarvestItems(db,items.slice(0,2));const r=await runHarvestProcessorBatch(db,{sourceKeys:[sourceKey],limit:40}),b=await r.json();assert(r.status===200&&b.processed===2,"REPROCESS");const after=await read("Job","id",idRow);assert(before.length===2&&after.length===2&&before.every(x=>after.some(y=>y.id===x.id)),"JOB_DUPLICATE");});
}catch(e){checks.push({id:"execution",status:"FAIL",reason:e instanceof Error?e.message.slice(0,200):"error"});}
finally{
 try{if(cleanupAllowed&&sourceKey==="jobly_e2e_bulk_"+run.replaceAll("-","")){
  const tables:Table[]=["JobOfferPipeline","JobHarvestCapture","Job"];
  for(const table of tables){const rows=await read(table,"sourceUrl",ownedRow);assert(rows.every(j=>j.sourceUrl.startsWith("https://jobs.e2e.invalid/"+run+"/")),"CLEANUP_OWNERSHIP_"+table);}
  for(const table of tables){const r=await db.from(table).delete().eq("sourceKey",sourceKey);assert(!r.error,"CLEANUP_"+table);}cleanup=(await read("Job","id",idRow)).length===0&&(await read("JobHarvestCapture","id",idRow)).length===0&&(await read("JobOfferPipeline","jobId",pipelineIdRow)).length===0;}}catch{cleanup=false;}
}
checks.push({id:"cleanup",status:cleanup?"PASS":"FAIL"});const report={environment:"JOBLY-E2E",commit:Deno.env.get("GITHUB_SHA"),checks,cleanupVerified:cleanup};await Deno.mkdir("artifacts/e2e",{recursive:true});await Deno.writeTextFile("artifacts/e2e/b1-harvest-residual.json",JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(checks.some(x=>x.status!=="PASS"))Deno.exit(1);
