// This continuation uses the R05 isolated SDK, the actual POST and both recruiter GETs.
// IDs and documents are synthetic. No Google or production account is involved.
const loadGet=(path,marker,api=adminClient)=>{
 const s=readFileSync(path,"utf8"), offset=s.indexOf(marker);
 assert.ok(offset>0);
 const f={...bindings,adminClient:api,ensureUser:async(_db,auth)=>users.find(u=>u.authUserId===auth.id)};
 return Function(...Object.keys(f),load(path,offset)+"\nreturn GET;")(...Object.values(f));
};
const listFile="app/api/recruiter/jobs/route.ts";
const list=loadGet(listFile,"async function authorizeRecruiterWorkspace");
const inbox=loadGet("app/api/recruiter/applications/route.ts","export async function GET");
async function query(handler,auth=recruit,view=false){
 const result=await handler(new NextRequest("http://127.0.0.1/api/recruiter/"+(handler===inbox?"applications?markViewed="+Number(view):"jobs"),{headers:{
  "x-jobly-android-metrics":"1",authorization:"Bearer "+auth}}));
 assert.equal(result.status,200);
 return result.json();
}
async function views(){return (await query(list)).jobs.find(j=>j.id===offer).views}
async function req(body,expected,auth=token,status=200){
 const r=await run(auth,{...common,...body});const data=await r.json();
 assert.equal(data.state,expected);assert.equal(r.status,status);
 return data;
}
const render={action:"render",rendered:true,revision:prep.revision};
const submit={action:"apply",revision:prep.revision,version:prep.version,consent:true};
const cases=new Set();
const check=(name)=>{assert.ok(!cases.has(name));cases.add(name);console.log("PASS",name)};
const modify=async payload=>read(db.from("RecruiterJob").update(payload).eq("id",offer).select("id").single());
assert.equal(await views(),0);
const noMetrics=loadGet(listFile,"async function authorizeRecruiterWorkspace",()=>({...adminClient(),rpc:async()=>({error:{message:"unavailable"}})}));
assert.equal((await query(noMetrics)).jobs[0].views,null);
check("VUE05 zero versus unavailable");
await req({...render,rendered:false},"STALE",token,409);
await req({action:"prepare"},"READY");
assert.equal(await views(),0);
check("VUE02 impression and preparation");
await req(render,"RECORDED");
assert.equal(await views(),1);
check("VUE01 qualified render");
await Promise.all([req(render,"RECORDED"),req(render,"RECORDED")]);
assert.equal(await views(),1);
check("VUE03 retry and concurrency");
assert.equal((await query(list,stranger)).jobs.length,0);
await req({...render,owner:recruiter.authUserId},"FORBIDDEN",recruit,403);
await req(render,"SESSION",stranger,401);
assert.equal(await views(),1);
check("VUE04 tenant and role separation");
await modify({status:"closed"});
await req(submit,"CLOSED",token,410);
await modify({status:"published"});
await req({...submit,revision:"changed"},"STALE",token,409);
check("APPLY03 closure and stale context");
await req({...submit,owner:third.authUserId},"FORBIDDEN",stranger,403);
await req({...submit,version:"replaced"},"STALE",token,409);
await req(submit,"SESSION",randomUUID(),401);
check("APPLY04 role, CV version and session");
await modify({applicationProfile:{...job.applicationProfile,required:"letter"}});
await req(submit,"CLASSIC",token,422);
await modify({applicationProfile:job.applicationProfile});
const changeCv=async path=>read(db.from("User").update({cvOriginalStoragePath:path}).eq("id",talent.id).select("id").single());
await changeCv(null);
await req(submit,"CV_REQUIRED",token,422);
await changeCv(talent.cvOriginalStoragePath);
check("APPLY05 missing file and additional requirements");
for(const channel of ["GMAIL","EXTERNAL","WHATSAPP"]){
 await modify({applicationProfile:{channel}});
 await req(submit,"CLASSIC",token,422);
}
await modify({applicationProfile:job.applicationProfile});
assert.equal((await query(inbox)).applications.length,0);
assert.equal((await read(db.from("jobly_direct_receipts").select("application"))).length,0);
check("APPLY06 preserve external handoff");
const receipt=await req(submit,"RECEIVED");
const candidate=await req({action:"prepare"},"RECEIVED");
const [first]= (await query(inbox)).applications;
assert.ok(first.directCvAvailable && first.submittedAt && !first.viewedAt);
assert.equal(candidate.reference,receipt.reference);assert.equal(first.id,receipt.reference);
check("APPLY01 one consent, two readbacks");
const more=await Promise.all([req(submit,"RECEIVED"),req(submit,"RECEIVED")]);
assert.ok(more.every(x=>x.reference===receipt.reference));
assert.equal((await query(inbox)).applications.length,1);
check("APPLY02 same receipt on concurrent retries");
await changeCv(null);
const resumed=await req({action:"prepare"},"RECEIVED");
assert.equal(resumed.reference,receipt.reference);
const snap=await run(recruit,{owner:recruiter.authUserId,source:"recruiter",action:"document",reference:receipt.reference});
assert.equal(snap.status,200);assert.ok(pdf.equals(Buffer.from(await snap.arrayBuffer())));
check("APPLY07 reconcile without depending on a changed CV");
assert.equal((await read(db.from("Notification").select("type").single())).type,"NEW_APPLICATION");
assert.equal((await read(db.from("RecruitmentApplicationState").select("currentState").single())).currentState,"SENT");
assert.equal((await query(inbox,stranger)).applications.length,0);
assert.equal((await query(inbox)).applications[0].status,"SUBMITTED");
check("APPLY08 recorded time, ATS and notification row only");
const [opened]=(await query(inbox,recruit,true)).applications;
assert.ok(opened.viewedAt && opened.status==="ACKNOWLEDGED");
assert.equal(await views(),1);
assert.equal((await read(db.from("Notification").select("type").eq("type","APPLICATION_VIEWED"))).length,1);
check("VUE06 opening application does not add offer view");
assert.equal(cases.size,14);console.log("14 API and PostgREST scenarios, isolated identities and storage. No external delivery or AI.");
