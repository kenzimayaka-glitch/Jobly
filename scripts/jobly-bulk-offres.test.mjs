import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { runInNewContext } from "node:vm";

// Load the production handlers and their shared freshness policy. Only the
// storage, identity, PDF, quota and external transport boundaries are doubles.
function code(path) {
  const source = readFileSync(path,"utf8").replace(/^\s*import [^;]+;/gm,"").replace(/^export /gm,"");
  return stripTypeScriptTypes(source,{mode:"transform"});
}
const shared = ["supabase/functions/_shared/job-freshness.ts","lib/applicationOffer.ts"].map(code).join("\n");
const prepare = code("app/api/applications/route.ts");
const submit = code("app/api/applications/[id]/submit/route.ts");
const day = n => new Date(Date.now()+n*86400000).toISOString();
const recipient = "contact@example.test";
const ctx = {params:Promise.resolve({id:"draft"})};

function fixture(source="discovery") {
  const job = {
    id:"offer",title:"QA",description:"QA",applicationReady:true,createdAt:day(-1),
    applicationProfile:{applicationEmail:recipient},
    ...(source==="discovery" ? {isActive:true,sourcePublishedAt:day(-1),deadline:day(1)} : {status:"published"}),
  };
  const tables = {
    [source==="discovery"?"Job":"RecruiterJob"]:[job],
    JobHarvestCapture:[], Application:[], Profile:[{userId:"me",headline:"QA"}], Experience:[], Skill:[], Education:[],
    CandidateGmailConnection:[{userId:"me",encryptedAccessToken:"fixture",accessTokenExpiresAt:day(1),googleEmail:"me@example.test"}],
  };
  const state = {job,tables,sends:0,preparations:0,renders:0};
  const db = {
    from(table) {
      assert.ok(tables[table],table);
      const filters=[];
      let patch, single=false, limit=Infinity, sort;
      return {
        select(){return this},
        eq(k,v){filters.push(r=>r[k]===v);return this},
        in(k,v){filters.push(r=>v.includes(r[k]));return this},
        update(data){patch=data;return this},
        order(k,{ascending}){assert.equal(ascending,true);sort=k;return this},
        limit(n){limit=n;return this},
        maybeSingle(){single=true;return this},
        then(resolve){
          if(state.readError===table) return resolve({error:{message:"read failed"}});
          let rows=tables[table].filter(r=>filters.every(fn=>fn(r)));
          if(sort) rows.sort((a,b)=>a[sort].localeCompare(b[sort]));
          rows=rows.slice(0,limit);
          if(patch) rows.forEach(r=>Object.assign(r,patch));
          resolve({data:structuredClone(single?rows[0]??null:rows)});
        },
      };
    },
    rpc(name,args){
      assert.equal(name,"create_application_with_quota");
      tables.Application.push(args.p_application);
      return {single:async()=>({data:structuredClone(args.p_application)})};
    },
  };
  const env = {
    NextResponse:Response, adminClient:()=>db, getAuthUser:async()=>({id:"auth"}), ensureUser:async()=>({id:"me"}),
    newId:()=>"draft", getActivePlanCode:async()=>"FREE", isTestUnlimited:()=>false,
    getEntitlements:()=>({applicationsPerWeek:3}), checkWeeklyApplicationQuota:async()=>({allowed:true}),
    resolveApplicationContact:()=>({email:recipient}), decryptToken:()=>"fixture",
    prepareApplication:async()=>{
      state.preparations++;
      return {channel:{channel:"EMAIL"},tailoredCvText:"QA",letter:"Draft"};
    },
    pdf:async()=>{state.renders++;state.onRender?.();return "fake pdf"},
    transport:async()=>{state.sends++;return {messageId:"receipt"}},
  };
  const draft=runInNewContext(shared+"\n"+prepare+"\n;POST", {...env});
  const review=runInNewContext(shared+"\n"+submit+"\n;renderCvPdf=pdf;sendGmail=transport;({GET,POST})",{...env});
  state.prepare=()=>draft({json:async()=>({source,jobId:job.id})});
  state.review=()=>review.GET({},ctx);
  state.submit=()=>review.POST({json:async()=>({expectedRecipient:recipient})},ctx);
  return state;
}

for (const [label,source,mutate,status=410] of [
  ["ancient with future deadline","discovery",s=>s.job.sourcePublishedAt=day(-90)],
  ["first capture older than 30 days","discovery",s=>{
    s.job.sourcePublishedAt=null;
    s.tables.JobHarvestCapture.push({jobId:"offer",discoveredAt:day(-1)},{jobId:"offer",discoveredAt:day(-35)});
  }],
  ["no capture and creation older than 30 days","discovery",s=>{
    s.job.sourcePublishedAt=null;s.job.createdAt=day(-35);
  }],
  ["future publication","discovery",s=>s.job.sourcePublishedAt=day(1)],
  ["expired deadline","discovery",s=>s.job.deadline=day(-1)],
  ["invalid deadline","discovery",s=>s.job.deadline="invalid"],
  ["inactive","discovery",s=>s.job.isActive=false],
  ["closed","recruiter",s=>s.job.status="closed"],
  ["draft","recruiter",s=>s.job.status="draft"],
  ["old recruiter offer","recruiter",s=>s.job.createdAt=day(-90)],
  ["application disabled","recruiter",s=>s.job.applicationReady=false,422],
]) {
  test("R02 refuses at preparation, review and delivery — "+label,async()=>{
    const blocked=fixture(source);
    mutate(blocked);
    assert.equal((await blocked.prepare()).status,status);
    assert.equal(blocked.preparations,0);
    assert.equal(blocked.tables.Application.length,0);
    const f=fixture(source);
    assert.equal((await f.prepare()).status,200);
    mutate(f);
    const review=await (await f.review()).json();
    assert.equal(review.recipient,null);
    assert.ok(review.unavailableReason);
    assert.equal((await f.submit()).status,status);
    assert.equal(f.sends,0);
    assert.equal(f.renders,0);
    assert.equal(f.tables.Application[0].status,"USER_REVIEW");
  });
}

for(const [label,mutate,status] of [
  ["closure",s=>s.job.status="closed",410],
  ["withdrawn offer",s=>s.tables.RecruiterJob.length=0,410],
  ["new destination",s=>s.job.applicationProfile.applicationEmail="other@example.test",409],
  ["read failure",s=>s.readError="RecruiterJob",500],
]){
  test("R02 revalidates after PDF rendering — "+label,async()=>{
    const f=fixture("recruiter");
    assert.equal((await f.prepare()).status,200);
    f.onRender=()=>mutate(f);
    assert.equal((await f.submit()).status,status);
    assert.equal(f.renders,1);
    assert.equal(f.sends,0);
    assert.equal(f.tables.Application[0].status,"USER_REVIEW");
  });
}

for(const source of ["recruiter","discovery"]){
  test("R02 one delivery and a stable receipt after closure — "+source,async()=>{
    const f=fixture(source);
    assert.equal((await f.prepare()).status,200);
    assert.equal((await (await f.review()).json()).recipient,recipient);
    const result=await f.submit();
    assert.equal(result.status,200);
    assert.equal((await result.json()).proof.messageId,"receipt");
    f.job.isActive=false;f.job.status="closed";
    assert.equal((await (await f.submit()).json()).alreadySubmitted,true);
    assert.equal((await (await f.review()).json()).application.status,"SUBMITTED");
    assert.equal(f.sends,1);
  });
}
