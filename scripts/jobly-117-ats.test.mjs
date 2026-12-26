import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { runInNewContext } from "node:vm";

const initial = "2026-01-01T10:02:03.456789+00:00";
const ctx = { params: Promise.resolve({ id:"candidate" }) };
function store() {
  const row = { id:"candidate", status:"SUBMITTED", recruiterJobId:"job", userId:"talent",
    updatedAt:initial, viewedAt:null, statusSource:"CANDIDATE" };
  const state = { row, writes:0, beforeWrite:null };
  const tables = { Application:[row], RecruiterJob:[{id:"job", title:"QA", recruiterUserId:"owner"}],
    User:[{id:"talent", displayName:"Test"}] };
  const db = { from(table) {
    let payload, one=false;
    const predicates = [];
    return {
      select(){return this;}, update(p){payload = p;return this;}, order(){return this;},
      eq(k,v){predicates.push(r=>k==="recruiterJob.recruiterUserId"?
        tables.RecruiterJob.some(j=>j.id===r.recruiterJobId&&j.recruiterUserId===v):r[k]===v);return this;},
      is(k,v){return this.eq(k,v);}, in(k,choices){predicates.push(r=>choices.includes(r[k]));return this;},
      maybeSingle(){one=true;return this;},
      then(resolve,reject){
        try {
          if(payload && state.beforeWrite){const fn=state.beforeWrite;state.beforeWrite=null;fn(row);}
          const rows = tables[table].filter(r=>predicates.every(check=>check(r)));
          if(payload) for(const r of rows){Object.assign(r,payload);state.writes++;}
          const result = rows.map(r=>({...r}));
          resolve({data:one?result[0]??null:result,error:null});
        } catch(e){reject(e);}
      }
    };
  }};
  function route(file,method){
    const source=readFileSync("app/api/recruiter/applications/"+file,"utf8")
      .replace(/^import .*$/gm,"").replace(/^export /gm,"");
    return runInNewContext(stripTypeScriptTypes(source,{mode:"transform"})+"\n;"+method,{
      NextResponse:Response, URL, process:{env:{}}, adminClient:()=>db,
      getAuthUser:async req=>req.auth,ensureUser:async (_,auth)=>auth
    });
  }
  const read=route("route.ts","GET"),change=route("[id]/route.ts","PATCH");
  const owner={id:"owner",role:"RECRUITER"};
  state.get=(passive=false,auth=owner)=>read({url:"https://jobly.test/api/recruiter/applications"+(passive?"?markViewed=0":""),auth});
  state.patch=(body,auth=owner)=>change({json:async()=>body,auth},ctx);
  return state;
}

test("J097 a concurrent decision wins over a stale PATCH and leaves no second write",async()=>{
  const s=store();
  const responses=await Promise.all([s.patch({status:"INTERVIEW"}),s.patch({status:"REJECTED"})]);
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);
  assert.equal(s.writes,1);
  assert.equal((await responses.find(r=>r.status===409).json()).code,"APPLICATION_CHANGED");
  assert.equal(s.row.statusSource,"RECRUITER");
});
test("J097 stale ATS version, job reassignment and invalid decisions cannot overwrite a result",async()=>{
  const s=store();
  assert.equal((await s.patch({status:"OFFER",expectedUpdatedAt:"old"})).status,409);
  assert.equal((await s.patch({status:"UNKNOWN"})).status,400);
  assert.equal((await s.patch({interviewAt:"invalid"})).status,400);
  s.beforeWrite=row=>{row.recruiterJobId="other";};
  assert.equal((await s.patch({status:"OFFER",expectedUpdatedAt:initial})).status,409);
  assert.equal(s.writes,0);
});
test("J097 exact timestamp from the list allows one update and rejected replay",async()=>{
  const s=store();
  const app=(await (await s.get()).json()).applications[0];
  assert.equal(app.status,"ACKNOWLEDGED");
  assert.equal(app.updatedAt,s.row.updatedAt);
  assert.notEqual(app.updatedAt,initial);
  const b={status:"INTERVIEW",expectedUpdatedAt:app.updatedAt};
  assert.equal((await s.patch(b)).status,200);
  assert.equal((await s.patch(b)).status,409);
  assert.equal(s.writes,2);
});
test("J098 a concurrent job offer is not reset to acknowledged by reading the list",async()=>{
  const s=store();
  s.beforeWrite=row=>{row.status="OFFER";row.statusSource="RECRUITER";};
  const body=await (await s.get()).json();
  assert.equal(body.applications[0].status,"OFFER");
  assert.equal(s.writes,0);
});
test("J098 remove reassigned files from the list and never mark a passive read",async()=>{
  const s=store();
  assert.equal((await (await s.get(true)).json()).applications[0].status,"SUBMITTED");
  s.beforeWrite=row=>{row.recruiterJobId="other";};
  assert.deepEqual((await (await s.get()).json()).applications,[]);
  assert.equal(s.writes,0);
});
test("J097 J098 unauthenticated or unrelated recruiter never obtains the file",async()=>{
  const s=store(), other={id:"other",role:"RECRUITER"};
  assert.equal((await s.patch({status:"OFFER"},null)).status,401);
  assert.equal((await s.patch({status:"OFFER"},other)).status,404);
  assert.deepEqual((await (await s.get(false,other)).json()).applications,[]);
  assert.equal(s.writes,0);
});

function recruiterPage(reply, mailFails=false) {
  const code=readFileSync("app/recruiter/candidatures/page.tsx","utf8").split("  async function decide(")[1].split("\n  }\n")[0];
  const events=[], messages=[];
  const app={id:"c1",candidateEmail:"person@example.invalid",updatedAt:initial,status:"SUBMITTED"};
  const decide=runInNewContext(stripTypeScriptTypes("async function decide("+code+"\n  }",{mode:"transform"})+"\n;decide",{
    gmail:{connected:true,email:"qa@example.invalid"},token:"original",busy:null,
    setBusy(){},setToast:t=>messages.push(t),load:async()=>events.push("reload"),
    setApplications:fn=>{const row=fn([app])[0];events.push("local:"+row.status);},
    getEmailTemplate:()=>({subject:"demo",bodyWithPub:"demo"}),
    fetch:async (url,init)=>{
      assert.equal(JSON.parse(init.body).expectedUpdatedAt,initial);
      events.push("patch");return reply;
    },
    sendEmailFromRecruiter:async message=>{
      assert.equal(message.expectedToken,"original");events.push("send");
      if(mailFails)throw Error("No acknowledgement");
    }
  });
  return {decide:()=>decide(app,"accept"),events,messages};
}

test("J098 no recruiter email when a competing decision won or receipt belongs to another application",async()=>{
  for(const reply of [Response.json({message:"conflict"},{status:409}), Response.json({application:{id:"other"}})]){
    const page=recruiterPage(reply);await page.decide();
    assert.deepEqual(page.events,["patch","reload"]);
  }
});
test("J098 acknowledge the saved decision before attempting mail once, distinguish uncertain delivery",async()=>{
  for(const fails of [false,true]){
    const page=recruiterPage(Response.json({application:{id:"c1",status:"INTERVIEW",statusSource:"RECRUITER",updatedAt:"new"}}),fails);
    await page.decide();
    assert.deepEqual(page.events,["patch","local:INTERVIEW","send"]);
    assert.match(page.messages[0],fails?/non confirmé/:/e-mail envoyé/);
  }
});
