// R07: load the repository's real handlers; isolate mail, database, account and AI boundaries.
// No runner credentials. The interceptor below has no fallback to an external transport.
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {readFileSync} from "node:fs";
import {compileFunction} from "node:vm";
import {createRequire} from "node:module";
import {dirname, resolve, relative} from "node:path";
import {fileURLToPath} from "node:url";
import ts from "typescript";
import PDFDocument from "pdfkit";
import {extractRecruiterPdfText} from "../lib/recruiter-pdf.ts";

const next = createRequire(import.meta.url)("next/server");
const root = fileURLToPath(new URL("../",import.meta.url));
const cache = new Map();
const base = "https://jobly.example.invalid";
const recruiter = {id:"hiring",email:"hiring@example.invalid",role:"RECRUITER"};
const talent = {id:"candidate",email:"candidate@example.invalid",role:"TALENT",privacyAcceptedAt:"2026-01-01"};
const admin = {id:"director",role:"ADMIN",privacyAcceptedAt:"2026-01-01"};
const success = data=>({data,error:null});

function database(tables) {
  let serial=0;
  return {from(name){
    assert.ok(Object.hasOwn(tables,name), "Unlisted fixture table "+name);
    const rows=tables[name], filters=[], sort=[];
    let max=Infinity, op="select", patch, fields="*", conflict;
    function run(){
      let found=rows.filter(row=>filters.every(match=>match(row)));
      for(const [key,asc] of sort.toReversed()){
        found.sort((a,b)=>String(a[key]).localeCompare(String(b[key]))*(asc?1:-1));
      }
      found=found.slice(0,max);
      if(op==="delete")for(const row of found)rows.splice(rows.indexOf(row),1);
      if(op==="update")for(const row of found)Object.assign(row,patch);
      if(op==="insert" || op==="upsert"){
        const old=op==="upsert" ? rows.find(row=>row[conflict]===patch[conflict]) : null;
        if(old){Object.assign(old,patch);found=[old];}
        else{
          if(patch.id && rows.some(row=>row.id===patch.id))return {data:null,error:{code:"23505",message:"Duplicate"}};
          const record={id:"row-"+(++serial),createdAt:new Date().toISOString(),...patch};
          rows.push(record);
          found=[record];
        }
      }
      return success(found.map(row=>fields==="*"?structuredClone(row):
        Object.fromEntries(fields.split(",").map(k=>[k,row[k]??null]))));
    }
    return {
      select(names="*"){fields=names;return this;},
      eq(key,value){filters.push(row=>row[key]===value);return this;},
      in(key,values){filters.push(row=>values.includes(row[key]));return this;},
      is(key,value){filters.push(row=>(row[key]??null)===value);return this;},
      order(key,opts={}){sort.push([key,opts.ascending!==false]);return this;},
      limit(n){max=n;return this;},
      insert(item){op="insert";patch=item;return this;},
      upsert(item,options){op="upsert";patch=item;conflict=options.onConflict;return this;},
      delete(){op="delete";return this;},
      update(item){op="update";patch=item;return this;},
      maybeSingle(){const r=run();if(r.error)return r;assert.ok(r.data.length<=1);return success(r.data[0]??null);},
      single(){const r=run();if(r.error)return r;assert.equal(r.data.length,1);return success(r.data[0]);},
      then(yes,no){return Promise.resolve().then(run).then(yes,no);}
    };
  }};
}

function fixture(user=talent){
  const tables=Object.fromEntries(["RecruiterJob","User","Application","CandidateGmailConnection",
    "RecruiterGmailConnection","AdminIdentity","Profile","RecruiterProfile","Partner","PartnerExtended",
    "MobilityServiceProvider","JiaConversation","JiaConversationMessage","jia_action_runs",
    "JiaCEOConversation","JiaCEOMessage","JiaEnterpriseMemory","CEOAuditLog"].map(name=>[name,[]]));
  const db=database(tables);
  const state={user,plan:"PREMIUM",tables,calls:[],trace:[],messages:[],pdf:null};
  const env={JOBLY_PUBLIC_URL:base,GOOGLE_CLIENT_ID:"test-client",GOOGLE_CLIENT_SECRET:"fixture",
    NEXT_PUBLIC_SUPABASE_URL:"https://fixture.invalid",SUPABASE_SERVICE_ROLE_KEY:"jobly-test-only"};
  const last = value=>({data:Buffer.from(value).toString("base64url")});
  async function intercepted(url,init={}){
    const u=new URL(url), path=u.pathname;
    state.calls.push({host:u.host,path,method:init.method??"GET"});
    if(u.host==="oauth2.googleapis.com" && path==="/tokeninfo"){
      assert.equal(init.method,"POST");
      assert.equal(u.search,"");
      assert.equal(init.body,undefined);
      assert.equal(init.cache,"no-store");
      assert.equal(init.redirect,"error");
      assert.ok(new Headers(init.headers).get("authorization")==="Bearer "+(state.refresh?"sim-next":"sim-access"));
      return Response.json({
        aud:env.GOOGLE_CLIENT_ID,email:recruiter.email,email_verified:true,expires_in:3600,
        scope:"openid email profile https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send"
      });
    }
    if(u.host==="oauth2.googleapis.com" && path==="/token"){
      const refresh=init.body.get("grant_type")==="refresh_token";
      if(refresh)assert.equal(init.body.get("refresh_token"),"sim-refresh");
      else assert.equal(init.body.get("redirect_uri"),base+"/api/talent/gmail/callback");
      return Response.json({access_token:refresh?"sim-next":"sim-access",refresh_token:state.omitRefresh?undefined:"sim-refresh",
        expires_in:3600,scope:state.scopes??"openid email https://www.googleapis.com/auth/gmail.send"});
    }
    if(u.host==="openidconnect.googleapis.com"){
      assert.equal(path,"/v1/userinfo");
      assert.equal(new Headers(init.headers).get("authorization"),"Bearer sim-access");
      assert.equal(init.redirect,"error");
      return Response.json(state.identity??{sub:"first",email:talent.email,email_verified:true});
    }
    if(u.host==="fixture.invalid" && path==="/functions/v1/ai-core"){
      assert.equal(JSON.parse(init.body).operation,"CEO_CHAT");
      if(state.aiDown)return Response.json({message:"unavailable"},{status:503});
      return Response.json({output:{reply:"Recommendations for a synthetic team.",sources:[{title:"Fixture"}],suggestedActions:[]}});
    }
    assert.equal(u.host,"gmail.googleapis.com");
    if(path==="/gmail/v1/users/me/messages/send" && init.method==="POST" && state.captureOutbox){
      assert.equal(new Headers(init.headers).get("authorization"),"Bearer sim-next");
      assert.equal(state.outbound,undefined);
      const raw=JSON.parse(init.body).raw;
      state.outbound=Buffer.from(raw,"base64url").toString("utf8");
      return Response.json({id:"message-qa",threadId:"thread-qa"});
    }
    assert.equal(init.method??"GET","GET","Only the local outbox fixture accepts a message");
    assert.equal(new Headers(init.headers).get("authorization"),"Bearer "+(state.refresh?"sim-next":"sim-access"));
    if(path.endsWith("/profile"))return Response.json({message:"Insufficient Gmail scope"},{status:403});
    if(path.endsWith("/messages")){
      assert.equal(u.searchParams.get("q"),"has:attachment filename:pdf newer_than:90d");
      return Response.json({messages:state.messages.map(({id})=>({id}))});
    }
    if(path.endsWith("/attachments/part"))return Response.json(last(state.pdf));
    const m=state.messages.find(({id})=>path.endsWith("/messages/"+id));
    if(m)return Response.json(m);
    throw new Error("Unknown offline fixture request");
  }
  const aliases={
    "lib/server-auth":{getAuthUser:async()=>state.user?{id:"auth-"+state.user.id,email:state.user.email}:null,
      ensureUser:async()=>state.user,adminClient:()=>db,newId:()=>crypto.randomUUID()},
    "lib/entitlements":{getActivePlanCode:async()=>state.plan,checkWeeklyApplicationQuota:async()=>({allowed:true})},
    "lib/recruiter-pdf":{extractRecruiterPdfText},
    "lib/careerJourneyEntitlements":{},
    "lib/jia/serverTimedVoice":{resolveTimedVoiceBinary:()=>null},
    "lib/ceoIntelligence":{buildCEOIntelligence:async()=>({})},
    "lib/adminAnalytics360":{buildAnalytics360:async()=>({summary:[],current:{roleCounts:{}}})},
    "lib/jia/cognitive":{remember:async()=>{},reflect:async()=>{}},
    "lib/jia/runtime":{runUnifiedCognitiveCycle:async()=>({})},
    "lib/jia/eventBus":{publishTraceEvent:async(_,event)=>{state.trace.push(event.type);return {trace:{id:"trace"}};}}
  };
  const loaded=new Map();
  function load(id,dir=root){
    if(id==="next/server")return next;
    if(id==="node:crypto")return crypto;
    if(id==="pdfkit")return PDFDocument;
    const full=id.startsWith("@/")?resolve(root,id.slice(2)):resolve(dir,id);
    const file=relative(root,full);
    if(file!=="supabase/functions/_shared/job-freshness")assert.match(file,/^(?:lib|app\/api)\//);
    if(Object.hasOwn(aliases,file))return aliases[file];
    if(loaded.has(file))return loaded.get(file);
    if(!cache.has(file)){
      const input=readFileSync(full+".ts","utf8");
      const out=ts.transpileModule(input,{fileName:full+".ts",compilerOptions:{
        module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true
      }});
      cache.set(file,compileFunction(out.outputText,["exports","require","process","fetch"],{filename:file+".ts"}));
    }
    const mod={};
    loaded.set(file,mod);
    cache.get(file)(mod,name=>load(name,dirname(full)),{env},intercepted);
    return mod;
  }
  async function call(path,method="GET",body,headers={}){
    const route=load("@/app/api/"+path.split("?")[0]+"/route");
    const request=new next.NextRequest(base+"/api/"+path,{method,
      headers:{"content-type":"application/json",...headers},body:body===undefined?undefined:JSON.stringify(body)});
    return route[method](request);
  }
  const connect=()=>call("recruiter/gmail/connect","POST",
    {email:recruiter.email,accessToken:"sim-access",refreshToken:"sim-refresh"});
  async function submit(id,body){
    const route=load("@/app/api/applications/[id]/submit/route");
    return route.POST(new next.NextRequest(base+"/api/applications/"+id+"/submit",{
      method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)
    }),{params:Promise.resolve({id})});
  }
  return Object.assign(state,{call,connect,submit});
}

function pdf(options={}){
  return new Promise((resolve,reject)=>{
    const doc=new PDFDocument({compress:false,...options}),chunks=[];
    doc.on("data",part=>chunks.push(part));
    doc.on("end",()=>resolve(Buffer.concat(chunks)));
    doc.on("error",reject);
    doc.text("Synthetic CV for software engineer with TypeScript PostgreSQL Kotlin accessibility, design and testing of Android applications.");
    doc.end();
  });
}
function mail(id,body,from=talent.email){
  return {id,threadId:"sample-thread",payload:{headers:[{name:"From",value:"QA <"+from+">"},
    {name:"Subject",value:"Software Engineer"}],parts:[{parts:[{filename:"CV Test.pdf",body}]}]}};
}
const location=response=>new URL(response.headers.get("location"));

test("Talent OAuth uses the configured origin, consent and minimal scope, persists a private connection and supports removal",async()=>{
  const f=fixture();
  const auth=location(await f.call("talent/gmail/connect"));
  assert.equal(auth.origin,"https://accounts.google.com");
  assert.equal(auth.searchParams.get("redirect_uri"),base+"/api/talent/gmail/callback");
  assert.equal(auth.searchParams.get("prompt"),"consent");
  assert.equal(auth.searchParams.get("scope"),"openid email profile https://www.googleapis.com/auth/gmail.send");
  const url=location(await f.call("talent/gmail/callback?code=sample&state="+encodeURIComponent(auth.searchParams.get("state"))));
  assert.equal(url.href,base+"/jobs?gmail=connected");
  const row=f.tables.CandidateGmailConnection[0];
  assert.equal(row.userId,talent.id);
  assert.ok(row.encryptedAccessToken && !JSON.stringify(row).includes("sim-access"));
  const status=await (await f.call("talent/gmail/status")).json();
  assert.equal(status.connected,true);
  assert.equal(status.email,talent.email);
  assert.ok(!JSON.stringify(status).includes("Token"));
  f.user={...talent,id:"another"};
  assert.equal((await (await f.call("talent/gmail/status")).json()).connected,false);
  await f.call("talent/gmail/status","DELETE");
  assert.equal(f.tables.CandidateGmailConnection.length,1);
  f.user=talent;
  await f.call("talent/gmail/status","DELETE");
  assert.equal(f.tables.CandidateGmailConnection.length,0);
  assert.deepEqual(f.calls.map(x=>x.path),["/token","/v1/userinfo"]);
});

test("Cancelled or incomplete Gmail consent never exchanges a code",async()=>{
  const f=fixture();
  assert.equal((await f.call("talent/gmail/callback?code=sample")).status,400);
  assert.equal(location(await f.call("talent/gmail/callback?error=access_denied")).searchParams.get("gmail"),"error");
  assert.equal(f.calls.length,0);
  assert.equal(f.tables.CandidateGmailConnection.length,0);
});

test("Anonymous Gmail, J’IA, voice and history requests are refused before any provider contact",async()=>{
  const f=fixture(null);
  for(const path of ["talent/gmail/connect","talent/gmail/status","recruiter/gmail/status","jia/conversations?ecosystem=TALENT"]){
    assert.equal((await f.call(path)).status,401,path);
  }
  for(const path of ["recruiter/gmail/import","jia/action","jia/timed-voice"]){
    assert.equal((await f.call(path,"POST",{})).status,401,path);
  }
  assert.equal(f.calls.length,0);
});

test("Recruiter Gmail enforces role and subscription before connection and import",async()=>{
  const f=fixture();
  assert.equal((await f.connect()).status,403);
  f.user=recruiter;
  f.plan="FREE";
  assert.equal((await f.connect()).status,403);
  assert.equal((await f.call("recruiter/gmail/import","POST")).status,403);
  assert.equal(f.calls.length,0);
  assert.equal(f.tables.RecruiterGmailConnection.length,0);
});

test("Recruiter imports one real synthetic PDF, links own job and ATS score, deduplicates, retrieves privately and disconnects",async()=>{
  const f=fixture(recruiter);
  f.pdf=await pdf();
  f.messages=[mail("one",{attachmentId:"part"}),mail("not-pdf",{data:Buffer.from("No").toString("base64url")}),
    mail("self",{attachmentId:"part"},recruiter.email)];
  f.tables.RecruiterJob.push(...["someone-else",recruiter.id].map(id=>({
    id:"job-"+id,recruiterUserId:id,title:"Software Engineer",description:"TypeScript Kotlin"
  })));
  assert.equal((await f.connect()).status,200);
  assert.equal((await (await f.call("recruiter/gmail/status")).json()).connected,true);
  const result=await (await f.call("recruiter/gmail/import","POST")).json();
  assert.deepEqual([result.scanned,result.imported,result.skipped],[3,1,2]);
  const entry=f.tables.Application[0];
  assert.equal(entry.sourceType,"GMAIL");
  assert.equal(entry.recruiterJobId,"job-hiring");
  assert.equal(entry.sourceRecruiterUserId,"hiring");
  assert.equal(entry.atsScore,100);
  assert.equal((await (await f.call("recruiter/gmail/import","POST")).json()).imported,0);
  assert.equal(f.tables.Application.length,1);
  assert.equal(f.tables.User.length,1);
  const file=await f.call("recruiter/gmail/attachment?applicationId="+entry.id);
  assert.equal(file.status,200);
  assert.match(file.headers.get("cache-control"),/private, no-store/);
  assert.match(file.headers.get("content-disposition"),/CV_Test\.pdf/);
  assert.deepEqual(Buffer.from(await file.arrayBuffer()),f.pdf);
  const count=f.calls.length;
  entry.sourceRecruiterUserId="other";
  assert.equal((await f.call("recruiter/gmail/attachment?applicationId="+entry.id)).status,403);
  assert.equal(f.calls.length,count);
  await f.call("recruiter/gmail/status","DELETE");
  assert.equal(f.tables.RecruiterGmailConnection.length,0);
  assert.deepEqual(f.calls.filter(x=>x.method!=="GET"),[{host:"oauth2.googleapis.com",path:"/tokeninfo",method:"POST"}]);
  assert.ok(f.calls.filter(x=>x.host==="gmail.googleapis.com").every(x=>x.method==="GET"));
});

test("Expired recruiter authorization refreshes once before reading an empty fixture mailbox",async()=>{
  const f=fixture(recruiter);
  await f.connect();
  f.tables.RecruiterGmailConnection[0].accessTokenExpiresAt="2001-01-01T00:00:00Z";
  f.refresh=true;
  for(let i=0;i<2;i++){
    const result=await (await f.call("recruiter/gmail/import","POST")).json();
    assert.equal(result.scanned,0);
  }
  assert.equal(f.calls.filter(x=>x.path==="/token").length,1);
  assert.equal(f.calls.filter(x=>x.path==="/tokeninfo").length,2);
  assert.equal(f.tables.Application.length,0);
});

test("No email transport for incomplete requests, invalid recipients or absent authorization",async()=>{
  const f=fixture(null);
  for(const [to,status] of [["",400],["missing-host",400],["recipient@example.invalid",401]]){
    const response=await f.call("recruiter/gmail/send","POST",{to,subject:"QA",body:"Unsent"});
    assert.equal(response.status,status);
  }
  assert.equal(f.calls.length,0);
});

test("J’IA requires consent before preparing an application and records only the internal result",async()=>{
  const f=fixture();
  const request={type:"PREPARE_APPLICATION",message:"Préparer ma candidature"};
  const preview=await (await f.call("jia/action","POST",request)).json();
  assert.equal(preview.requiresConfirmation,true);
  assert.equal(f.tables.jia_action_runs.length,0);
  const result=await (await f.call("jia/action","POST",{...request,confirmed:true})).json();
  const row=f.tables.jia_action_runs[0];
  assert.equal(result.status,"VERIFIED");
  assert.equal(result.traceId,row.id);
  assert.equal(row.user_id,talent.id);
  assert.equal(row.outcome.externalSideEffect,false);
  assert.equal(row.outcome.isOutcome,false);
  assert.equal(f.tables.Application.length,0);
  assert.equal(f.calls.length,0);
});

test("J’IA rejects unsupported actions and financial instructions in both languages",async()=>{
  const f=fixture();
  for(const message of ["Faire un virement","Transfer money"]){
    assert.equal((await f.call("jia/action","POST",{type:"SEARCH_JOBS",message,confirmed:true})).status,403);
  }
  assert.equal((await f.call("jia/action","POST",{type:"UNLISTED",confirmed:true})).status,400);
  assert.equal(f.tables.jia_action_runs.length,0);
  assert.equal(f.calls.length,0);
});

test("J’IA conversation create, replay, history and isolation exercise actual owner filters",async()=>{
  const f=fixture();
  const api="jia/conversations";
  assert.equal((await f.call(api,"POST",{action:"create",ecosystem:"ADMIN"})).status,403);
  const start=await f.call(api,"POST",{action:"create",ecosystem:"TALENT"});
  assert.equal(start.status,201);
  const conversationId=(await start.json()).conversation.id;
  const body={action:"append",conversationId,message:{role:"user",id:"question-1",text:"Préparer un entretien"}};
  for(let i=0;i<2;i++)assert.equal((await f.call(api,"POST",body)).status,200);
  assert.equal(f.tables.JiaConversationMessage.length,1);
  const path=api+"?ecosystem=TALENT&conversationId="+conversationId;
  const answer=await (await f.call(path)).json();
  assert.equal(answer.messages.length,1);
  assert.equal(answer.conversation.title,body.message.text);
  f.user={...talent,id:"other"};
  assert.equal((await f.call(api,"POST",body)).status,404);
  assert.equal((await (await f.call(path)).json()).conversation,null);
  f.user={...talent,privacyAcceptedAt:null};
  assert.equal((await f.call(path)).status,403);
});

test("Admin J’IA requires active authority, persists two turns in one conversation and keeps an audit trail",async()=>{
  const f=fixture(admin);
  const api="admin/jia/chat",question={message:"Indicateurs de la semaine"};
  assert.equal((await f.call(api,"POST",question)).status,403);
  f.tables.AdminIdentity.push({id:"grant",authUserId:"auth-director",ownerUserId:"director",active:true});
  const first=await f.call(api,"POST",question);
  assert.equal(first.status,200);
  const {conversationId,message}=await first.json();
  assert.equal(message.role,"assistant");
  assert.equal(message.metadata.traceId,"trace");
  const reply=await f.call(api,"POST",{message:"Et les alertes ?",conversationId});
  assert.equal(reply.status,200);
  const history=await (await f.call(api+"?conversationId="+conversationId)).json();
  assert.equal(history.messages.length,4);
  assert.equal(f.tables.JiaCEOConversation.length,1);
  assert.equal(f.tables.CEOAuditLog.length,2);
  assert.equal(f.trace.filter(x=>x==="JIA_CEO_CHAT").length,2);
  assert.ok(f.calls.every(x=>x.host==="fixture.invalid"));
  f.tables.AdminIdentity[0].active=false;
  assert.equal((await f.call(api+"?conversationId="+conversationId)).status,403);
});

test("Admin J’IA does not create a successful answer or approval when the provider is offline",async()=>{
  const f=fixture(admin);
  f.tables.AdminIdentity.push({id:"grant",authUserId:"auth-director",ownerUserId:"director",active:true});
  f.aiDown=true;
  assert.equal((await f.call("admin/jia/chat","POST",{message:"Rapport"})).status,500);
  assert.equal(f.tables.JiaCEOMessage.filter(m=>m.role==="assistant").length,0);
  assert.equal(f.tables.CEOAuditLog.length,0);
});

test("Timed voice checks origin, body limits, language and missing engine without audio generation",async()=>{
  const f=fixture();
  const speak=(input,headers)=>f.call("jia/timed-voice","POST",input,headers);
  const body={lang:"fr",text:"Entretien"};
  assert.equal((await speak(body,{origin:"https://other.invalid"})).status,403);
  assert.equal((await speak(body,{"content-type":"text/plain"})).status,415);
  assert.equal((await speak({...body,lang:"invalid"})).status,400);
  assert.equal((await speak({...body,text:"A".repeat(2049)})).status,400);
  assert.equal((await speak({...body,text:"A".repeat(9000)})).status,413);
  const result=await speak(body);
  assert.equal(result.status,503);
  assert.match(result.headers.get("cache-control"),/no-store/);
  assert.equal(f.calls.length,0);
});

test("Nested inline Gmail PDF remains accessible only to its importing recruiter",async()=>{
  const f=fixture(recruiter);
  f.pdf=await pdf();
  f.messages=[mail("inline",{data:f.pdf.toString("base64url")})];
  assert.equal((await f.connect()).status,200);
  const imported=await (await f.call("recruiter/gmail/import","POST")).json();
  assert.equal(imported.imported,1);
  const row=f.tables.Application[0];
  assert.equal(row.sourceAttachmentId,null);
  const path="recruiter/gmail/attachment?applicationId="+row.id;
  const file=await f.call(path);
  assert.equal(file.status,200);
  assert.equal(file.headers.get("x-content-type-options"),"nosniff");
  assert.deepEqual(Buffer.from(await file.arrayBuffer()),f.pdf);
  f.messages[0].payload.parts[0].parts[0].filename="Another.pdf";
  assert.equal((await f.call(path)).status,404);
  row.sourceRecruiterUserId="not-me";
  const count=f.calls.length;
  assert.equal((await f.call(path)).status,403);
  assert.equal(f.calls.length,count);
});

test("A non-PDF Gmail part is never returned under the PDF media type",async()=>{
  const f=fixture(recruiter);
  await f.connect();
  f.tables.Application.push({id:"demo",sourceType:"GMAIL",sourceRecruiterUserId:"hiring",sourceMessageId:"x",sourceAttachmentId:"part"});
  f.pdf=Buffer.from("Unexpected content");
  assert.equal((await f.call("recruiter/gmail/attachment?applicationId=demo")).status,415);
});

async function grant(f){
  const auth=location(await f.call("talent/gmail/connect"));
  const result=await f.call("talent/gmail/callback?code=fixture&state="+encodeURIComponent(auth.searchParams.get("state")));
  assert.match(result.headers.get("cache-control"),/no-store/);
  assert.equal(result.headers.get("referrer-policy"),"no-referrer");
  assert.equal(location(result).origin,base);
  return location(result).searchParams;
}

test("Declining gmail.send leaves the private mailbox link unchanged",async()=>{
  const f=fixture();
  f.scopes="openid email profile";
  assert.equal((await grant(f)).get("reason"),"send_permission_required");
  assert.deepEqual(f.calls.map(x=>x.path),["/token"]);
  assert.equal(f.tables.CandidateGmailConnection.length,0);
});

test("Google responses with an unverified or incomplete identity do not connect Gmail",async()=>{
  for(const identity of [{sub:"a",email:talent.email,email_verified:false},{email:talent.email,email_verified:true},
    {sub:"a",email:"",email_verified:true}]){
    const f=fixture();
    f.identity=identity;
    assert.equal((await grant(f)).get("gmail"),"error");
    assert.equal(f.tables.CandidateGmailConnection.length,0);
  }
});

test("Google reauthorization without refresh preserves only the same account's grant",async()=>{
  const f=fixture();
  assert.equal((await grant(f)).get("gmail"),"connected");
  const original=f.tables.CandidateGmailConnection[0].encryptedRefreshToken;
  assert.ok(original);
  f.omitRefresh=true;
  assert.equal((await grant(f)).get("gmail"),"connected");
  assert.equal(f.tables.CandidateGmailConnection[0].encryptedRefreshToken,original);
  f.identity={sub:"second",email:"other@example.invalid",email_verified:true};
  assert.equal((await grant(f)).get("gmail"),"connected");
  assert.equal(f.tables.CandidateGmailConnection.length,1);
  assert.equal(f.tables.CandidateGmailConnection[0].encryptedRefreshToken,null);
});

test("One damaged, protected or oversized PDF does not prevent the next CV from being imported",async()=>{
  const f=fixture(recruiter);
  assert.equal((await f.connect()).status,200);
  const data=bytes=>bytes.toString("base64url");
  f.messages=[
    mail("damaged",{data:data(Buffer.from("%PDF-1.4\ninvalid\n%%EOF"))}),
    mail("protected",{data:data(await pdf({userPassword:"test-only"}))}),
    mail("oversized",{attachmentId:"skip",size:12*1024*1024+1}),
    mail("valid",{data:data(await pdf())})
  ];
  const response=await f.call("recruiter/gmail/import","POST");
  assert.equal(response.status,200);
  const result=await response.json();
  assert.deepEqual([result.scanned,result.skipped,result.imported],[4,3,1]);
  assert.deepEqual(f.tables.Application.map(x=>x.sourceMessageId),["valid"]);
  assert.equal(f.calls.some(x=>x.path.endsWith("/attachments/skip")),false);
});

test("Authenticated web consent provides a non-cacheable link while Android keeps its redirect",async()=>{
  const f=fixture();
  const path="talent/gmail/connect";
  const response=await f.call(path,"POST");
  assert.equal(response.status,200);
  assert.match(response.headers.get("cache-control"),/no-store/);
  assert.equal(response.headers.get("location"),null);
  const payload=await response.json();
  assert.deepEqual(Object.keys(payload),["url"]);
  const web=new URL(payload.url),android=location(await f.call(path));
  assert.equal(web.origin+web.pathname,"https://accounts.google.com/o/oauth2/v2/auth");
  assert.ok(web.searchParams.get("state"));
  web.searchParams.delete("state");
  android.searchParams.delete("state");
  assert.equal(web.href,android.href);
  f.user=null;
  assert.equal((await f.call(path,"POST")).status,401);
  assert.equal(f.calls.length,0);
});

test("Consent, renewal, PDF construction, receipt and unchanged recruiter attachment across the isolated mail handoff",async()=>{
  const f=fixture();
  assert.equal((await grant(f)).get("gmail"),"connected");
  f.tables.CandidateGmailConnection[0].accessTokenExpiresAt="2001-01-01T00:00:00Z";
  f.captureOutbox=true;
  const job={id:"r07",status:"published",createdAt:new Date().toISOString(),applicationReady:true,recruiterUserId:recruiter.id,title:"Software Engineer",description:"Kotlin TypeScript",
    applicationProfile:{applicationEmail:recruiter.email}};
  f.tables.RecruiterJob.push(job);
  f.tables.Application.push({id:"draft",userId:talent.id,status:"USER_REVIEW",sourceType:"EMAIL",recruiterJobId:job.id,
    tailoredCvText:"Synthetic CV for Software Engineer, Kotlin TypeScript client and PostgreSQL server, product design, accessibility and software quality."});
  const changed=await f.submit("draft",{expectedRecipient:"old@example.invalid"});
  assert.equal(changed.ok,false);
  assert.equal(f.outbound,undefined);
  assert.equal(f.tables.Application[0].status,"USER_REVIEW");
  const receipt=await f.submit("draft",{expectedRecipient:recruiter.email,letterText:"Synthetic cover letter"});
  assert.equal(receipt.status,200);
  const data=await receipt.json();
  assert.equal(data.proof.messageId,"message-qa");
  assert.equal(data.proof.to,recruiter.email);
  assert.equal(data.proof.from,talent.email);
  assert.equal(data.application.status,"SUBMITTED");
  assert.equal((await (await f.submit("draft",{expectedRecipient:recruiter.email})).json()).alreadySubmitted,true);
  assert.equal(f.calls.filter(x=>x.path.endsWith("/messages/send")).length,1);
  assert.equal(f.calls.filter(x=>x.path==="/token").length,2);
  assert.ok(f.outbound.includes("To: "+recruiter.email+"\r\n"));
  assert.ok(f.outbound.includes("Bcc: "+talent.email+"\r\n"));
  assert.ok(f.outbound.includes("Synthetic cover letter"));
  const encoded=/Content-Transfer-Encoding: base64\r\n\r\n([A-Za-z0-9+/=\r\n]+)\r\n--/.exec(f.outbound)?.[1];
  assert.ok(encoded);
  const sentPdf=Buffer.from(encoded,"base64");
  assert.match(await extractRecruiterPdfText(sentPdf),/Software Engineer/);
  const recipient=fixture(recruiter);
  assert.equal((await recipient.connect()).status,200);
  recipient.tables.RecruiterJob.push(job);
  recipient.pdf=sentPdf;
  recipient.messages=[mail("message-qa",{attachmentId:"part"})];
  const result=await (await recipient.call("recruiter/gmail/import","POST")).json();
  assert.equal(result.imported,1);
  const row=recipient.tables.Application[0];
  assert.equal(row.recruiterJobId,job.id);
  assert.equal(row.sourceEmail,talent.email);
  const file=await recipient.call("recruiter/gmail/attachment?applicationId="+row.id);
  assert.equal(file.status,200);
  assert.deepEqual(Buffer.from(await file.arrayBuffer()),sentPdf);
});
