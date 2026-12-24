// Manual, protected preview only. Uses the exact route modules and ephemeral test identities.
// No exported HTTP endpoint, no delivery, no production or third-party credentials.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const root=process.cwd();
let step="guard";
const check=(condition,label)=>{if(!condition){step=label;throw Error("qa")}};
async function main(){
 const {verifyImmersivePreview,ANDROID_QA_BRANCH}=await import("./jobly-immersive-preview-gate.mjs");
 const result=verifyImmersivePreview(process.env);
 check(result.required&&!result.issues.length&&process.env.VERCEL_GIT_COMMIT_REF===ANDROID_QA_BRANCH&&process.env.VERCEL_ENV==="preview","isolation");
 const ts=require("typescript"),Module=require("node:module"),resolve=Module._resolveFilename;
 Module._resolveFilename=function(id,...args){return resolve.call(this,id.startsWith("@/")?path.join(root,id.slice(2)):id,...args)};
 require.extensions[".ts"]=(mod,file)=>{
    const out=ts.transpileModule(fs.readFileSync(file,"utf8"),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}});
    mod._compile(out.outputText,file);
 };
 const {NextRequest}=require("next/server");
 const db=require("../lib/server-auth.ts").adminClient();
 const paths=["jobs/[id]","recruiter/jobs","recruiter/applications","applications","auth/username/login","talent/cv/original","me"];
 const modules={};
 for(const route of paths){
    step="import-"+route;
    modules[route]=require(path.join(root,"app/api",route,"route.ts"));
 }
 const users=[],job=crypto.randomUUID(),files=[];
 const uuid=()=>crypto.randomUUID();
 const pdf=Buffer.from(fs.readFileSync("supabase/JOBLY-E2E-ANDROID-OFFERS-TEST.sql","utf8").match(/cv_pdf constant text:='([A-Za-z0-9+/=]+)'/)[1],"base64");
 const origin="https://jobly.test";
 async function invoke(name,person,body,query=""){
    const method=body?"POST":"GET";
    const headers={"x-forwarded-for":"192.0.2.28","x-jobly-android-metrics":"1"};
    if(person)headers.authorization="Bearer "+person.token;
    const form=body instanceof FormData;
    if(!form&&body)headers["content-type"]="application/json";
    const request=new NextRequest(origin+"/api/"+name.replace("[id]",job)+query,{headers,method,body:form?body:JSON.stringify(body)});
    const r=await modules[name][method](request,{params:Promise.resolve({id:job})});
    const data=r.headers.get("content-type")?.includes("application/pdf")?Buffer.from(await r.arrayBuffer()):await r.json();
    return {data,status:r.status};
 }
 async function success(name,person,body,query){
    const r=await invoke(name,person,body,query);
    check(r.status===200,step+"-"+name+"-"+r.status);
    return r.data;
 }
 async function person(role){
    const email="jobly-"+uuid()+"@example.com",password=crypto.randomBytes(24).toString("hex")+"Aa!",username="JB-"+uuid().replaceAll("-","").toUpperCase();
    step="auth-"+role;
    const auth=await db.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{qa_fixture:true}});
    check(auth.data?.user?.id,"create-"+role+"-"+(auth.error?.status||"no-id"));
    const u={id:uuid(),owner:auth.data.user.id};
    users.push(u);
    const row=await db.from("User").insert({id:u.id,authUserId:u.owner,role,email,username,firstName:"QA"});
    check(!row.error,"insert-user-"+row.error?.code);
    const access=await success("auth/username/login",null,{username,password});
    u.token=access.access_token;
    check((await success("me",u)).user.id===u.id,"owner");
    return u;
 }
 let inserted=false;
 try{
    const bucket=await db.storage.getBucket("talent-cvs");
    check(bucket.data?.public===false,"bucket");
    const t=await person("TALENT"),r=await person("RECRUITER"),other=await person("RECRUITER");
    step="fixture";
    const profile={channel:"JOBLY",adapterKey:"JOBLY_ATS_CV_ONLY"};
    const write=await db.from("RecruiterJob").insert({id:job,recruiterUserId:r.id,title:"Recette technique Android",description:"Données synthétiques pour contrôle isolé",status:"published",applicationReady:true,applicationProfile:profile});
    check(!write.error,"job-"+write.error?.code);
    inserted=true;
    const action=(action,props={},who=t)=>invoke("jobs/[id]",who,{source:"recruiter",owner:who.owner,action,...props});
    async function count(){
       const rows=(await success("recruiter/jobs",r)).jobs;
       return rows.find(x=>x.id===job)?.views;
    }
    step="views";
    const need=await action("prepare");
    check(need.data.state==="CV_REQUIRED","missing-cv-"+need.status);
    check(await count()===0,"zero");
    check((await action("render",{revision:need.data.revision,rendered:false})).status===409,"not-rendered");
    check(await count()===0,"no-prefetch");
    const signal=()=>action("render",{revision:need.data.revision,rendered:true});
    const views=await Promise.all([signal(),signal()]);
    check(views.every(x=>x.data.state==="RECORDED")&&await count()===1,"concurrent-views");
    check(!(await success("recruiter/jobs",other)).jobs.some(x=>x.id===job),"foreign-view");
    console.log("JOBLY_QA views=zero,no-prefetch,concurrent-dedup,owner");
    step="upload";
    const form=new FormData();
    form.append("file",new File([pdf],"cv.pdf",{type:"application/pdf"}));
    form.append("pages","1");
    const upload=await success("talent/cv/original",t,form);
    check(upload.storagePath?.startsWith(t.owner+"/"),"cv-owner");
    files.push(upload.storagePath);
    const prep=await action("prepare");
    check(prep.data.state==="READY","prepare-"+prep.status);
    const payload={revision:prep.data.revision,version:prep.data.version,consent:true};
    check((await action("apply",{...payload,consent:false})).status===409,"consent");
    check((await action("apply",{...payload,owner:r.owner})).status===401,"changed-session");
    check((await action("apply",{...payload,version:"obsolete"})).status===409,"stale-cv");
    step="concurrent-apply";
    const deliveries=await Promise.all([action("apply",payload),action("apply",payload)]);
    const ref=deliveries[0].data.reference;
    check(ref&&deliveries.every(x=>x.data.state==="RECEIVED"&&x.data.reference===ref&&x.data.submittedAt),"dedup-"+deliveries.map(x=>x.status).join("-"));
    check((await action("prepare")).data.reference===ref,"reconcile");
    step="read-back";
    const talent=await success("applications",t);
    check(talent.applications.filter(a=>a.id===ref).length===1,"talent-read");
    const ats=await success("recruiter/applications",r);
    check(ats.applications.filter(a=>a.id===ref).length===1&&await count()===1,"recruiter-read");
    check((await action("document",{reference:ref},other)).status===403,"foreign-file");
    const doc=await action("document",{reference:ref},r);
    check(Buffer.isBuffer(doc.data)&&doc.data.equals(pdf),"document-integrity");
    console.log("JOBLY_QA apply=private-pdf,consent,changed-session,stale-cv,concurrent-dedup,reconcile,talent,ats,owner,bytes");
 }finally{
    const pending=[];
    async function cleanup(label,task){
       try{const reply=await task();if(reply.error)pending.push(label)}catch{pending.push(label)}
    }
    if(files.length)await cleanup("storage",()=>db.storage.from("talent-cvs").remove(files));
    if(inserted){
       await cleanup("applications",()=>db.from("Application").delete().eq("recruiterJobId",job));
       await cleanup("offer",()=>db.from("RecruiterJob").delete().eq("id",job));
    }
    for(const u of users){
       await cleanup("user",()=>db.from("User").delete().eq("id",u.id).eq("authUserId",u.owner));
       await cleanup("auth",()=>db.auth.admin.deleteUser(u.owner));
    }
    check(!pending.length,"cleanup-"+pending.join("-"));
    console.log("JOBLY_QA cleanup=ok");
 }
 console.log("JOBLY_QA integration=ok");
}
main().catch(err=>{
 const code=String(err?.code||"").replace(/[^A-Z_0-9]/g,"").slice(0,32);
 console.error("JOBLY_QA failed="+step+" "+code);
 process.exitCode=1;
});
