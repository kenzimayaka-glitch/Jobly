import assert from "node:assert/strict";
import crypto from "node:crypto";
import {readFileSync} from "node:fs";
import {stripTypeScriptTypes} from "node:module";
import {test} from "node:test";
import {runInNewContext} from "node:vm";

// Exercise the real memory mapping, gateway and independent ai-core projection.
// Only the database, auth, plan, career data and provider use local fixtures.
const js=source=>stripTypeScriptTypes(source,{mode:"transform"});
const source=path=>readFileSync(path,"utf8");
const load=path=>js(source(path).replace(/^import .*$/gm,"").replace(/^export /gm,""));
const gateway=load("lib/jiaContext.ts")+"\n"+load("lib/aiGateway.ts");
const edge=source("supabase/functions/ai-core/index.ts");
const hashSource=edge.match(/^async function usageHash\([\s\S]*?^}/m)?.[0];
assert.ok(hashSource);
const usageHash=runInNewContext(js(hashSource)+"\n;usageHash",{crypto,TextEncoder});

function fixture(){
  const account={id:"owner",authUserId:"qa",role:"TALENT",privacyAcceptedAt:"2026-12-01T12:00:00Z"};
  const memory={id:"qa-memory",user_id:account.id,memory_type:"target",content:{key:"job",value:"QA"},
    confidence:0.8,last_seen_at:"2026-12-25T23:59:59Z"};
  const tables={User:[account],Profile:[{userId:account.id,headline:"QA"}],Skill:[],Experience:[],
    Education:[],JiaEvent:[],jia_memory_unified:[memory],AiUsage:[],JiaIntelligenceTrace:[],AuditLog:[]};
  const state={now:Date.parse("2026-12-26T23:59:59Z"),keys:[],bodies:[],limit:30};
  const db={
    from(table){
      const rows=tables[table], filters=[];
      assert.ok(rows,table);
      let mutation;
      const query={
        select(){return query},order(){return query},limit(){return query},
        eq(k,v){filters.push(row=>row[k]===v);return query},
        update(values){mutation=values;return query},
        insert(values){rows.push({...values,id:crypto.randomUUID()});return query},
        maybeSingle(){
          const row=rows.find(r=>filters.every(f=>f(r)));
          if(row&&mutation)Object.assign(row,mutation);
          return {data:row?{...row}:null};
        },
        single(){return query.maybeSingle()},
        then(resolve){resolve({data:rows.filter(r=>filters.every(f=>f(r)))})}
      };
      return query;
    },
    async rpc(name,{p_user_id:userId,p_request_hash:requestHash,p_operation:operation,p_cost:cost}){
      assert.equal(name,"reserve_ai_credit");
      assert.equal(userId,account.id);
      assert.equal(cost,1);
      state.keys.push(requestHash);
      let row=tables.AiUsage.find(r=>r.userId===userId&&r.requestHash===requestHash);
      if(!row){
        if(tables.AiUsage.length>=state.limit)return {data:{allowed:false}};
        row={id:crypto.randomUUID(),userId,requestHash,operation,provider:"RESERVED",success:false};
        tables.AiUsage.push(row);
      }
      return {data:{allowed:true,usage_id:row.id,remaining_credits:state.limit-tables.AiUsage.length}};
    },
  };
  const api=runInNewContext(gateway+"\n;({buildJiaContext,runAiGateway})",{
    Date:class extends Date{static now(){return state.now}},
    crypto,AbortSignal,JIA_NAME:"QA",AI_OPERATION_COST:{MATCHING:1},AI_CREDITS_BY_PLAN:{FREE:30},
    process:{env:{NEXT_PUBLIC_SUPABASE_URL:"https://fixture.invalid",NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"fake"}},
    adminClient:()=>db,getAuthUser:async()=>({id:account.authUserId}),ensureUser:async()=>account,
    getActivePlanCode:async()=>"FREE",maybeCreateJiaUpgradeNudge:async()=>null,
    buildCareerBrainContext:async()=>({careerTwin:{gaps:[]}}),
    fetch:async(url,init)=>{
      assert.equal(url,"https://fixture.invalid/functions/v1/ai-core");
      const body=JSON.parse(init.body);
      state.bodies.push(body);
      const row=tables.AiUsage.find(r=>r.id===init.headers["X-Jobly-AI-Usage"]);
      assert.equal(row.requestHash,await usageHash(body));
      return Response.json({ok:true,provider:"SIMULATION",model:"qa",output:{confidence:"MEDIUM"}});
    },
  });
  const run=(jobId="qa")=>api.runAiGateway({headers:new Headers({authorization:"Bearer fixture"})},"MATCHING",{jobId});
  const view=async()=> (await api.buildJiaContext(db,account.id,{operation:"MATCHING"})).context.memory[0];
  return {state,tables,run,view,memory};
}

test("R07 dated memory survives a lost response and midnight without another charge",async()=>{
  const {state,tables,run,memory}=fixture();
  const first=await run();
  assert.equal(first.ok,true);
  assert.equal(first.credits,1);
  state.now+=2000;
  const replay=await run();
  assert.equal(replay.ok,true);
  assert.equal(state.keys.length,2);
  assert.equal(state.keys[0],state.keys[1]);
  assert.equal(tables.AiUsage.length,1);
  assert.equal(tables.AiUsage[0].success,true);
  assert.equal(replay.remaining,first.remaining);
  assert.equal(replay.credits,first.credits); // cost per operation, not the number of reservations
  assert.deepEqual(state.bodies[1].context.memory,state.bodies[0].context.memory);
  assert.equal(state.bodies[1].context.memory[0].confidence,memory.confidence);
  assert.equal(state.bodies[1].context.memory[0].lastObservedAt,memory.last_seen_at);
});

test("R07 new input, profile and observed memory changes retain separate reservations",async()=>{
  const {state,tables,memory,run}=fixture();
  for(const change of [
    ()=>{},()=>{memory.confidence=0.75},()=>{memory.content.value="Engineer"},
    ()=>{memory.last_seen_at="2026-12-26T01:00:00Z"},()=>{tables.Profile[0].headline="New profile"},
  ]){
    change();
    assert.equal((await run()).credits,1);
  }
  assert.equal((await run("different-job")).credits,1);
  assert.equal(new Set(state.keys).size,6);
  assert.equal(tables.AiUsage.length,6);
});

test("R07 quota still blocks new work and consent withdrawal blocks even an existing reservation",async()=>{
  const {state,tables,run}=fixture();
  state.limit=1;
  assert.equal((await run()).remaining,0);
  state.now+=2000;
  assert.equal((await run()).remaining,0);
  assert.equal((await run("different-job")).status,429);
  tables.User[0].privacyAcceptedAt=null;
  assert.equal((await run()).status,403);
  assert.equal(state.bodies.length,2);
  assert.equal(state.keys.length,3);
  assert.equal(tables.AiUsage.length,1);
});

test("R07 non-metered context still decays confidence and empty memory still deduplicates",async()=>{
  const {state,tables,run,view}=fixture();
  const before=await view();
  state.now+=86400000;
  assert.ok((await view()).confidence<before.confidence);
  tables.jia_memory_unified=[];
  assert.equal((await run()).credits,1);
  state.now+=2000;
  assert.equal((await run()).remaining,29);
  assert.equal(tables.AiUsage.length,1);
});
