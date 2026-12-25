import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {stripTypeScriptTypes} from "node:module";
import {runInNewContext} from "node:vm";

// Exercise actual route handlers, replacing framework and database bindings only.
function route(path,bindings) {
  const source=readFileSync(path,"utf8").replace(/^import .*$/gm,"").replace(/^export /gm,"");
  const code=stripTypeScriptTypes(source,{mode:"transform"});
  return runInNewContext(code+"\n;({GET,POST})",{NextResponse:Response,...bindings});
}

test("J049 goal updates are scoped to the user, journey and version", async()=>{
  const goal={id:"a",userId:"owner",journeyId:"career",updatedAt:"2026-12-01T00:00:00.000Z"};
  const post=route("app/api/career-journey/route.ts",{
    getOrCreateJourney:async()=>({user:{id:"owner"},journey:{id:"career"},supabase:{
      from(table){
        assert.equal(table,"CareerGoal");
        const where={};
        return {update(patch){this.patch=patch;return this},eq(key,value){where[key]=value;return this},
          select(){return this},async maybeSingle(){
            assert.deepEqual(Object.keys(where).sort(),["id","journeyId","updatedAt","userId"]);
            if(!Object.entries(where).every(([k,v])=>goal[k]===v))return {data:null};
            Object.assign(goal,this.patch);return {data:goal};
          }};
      }}})
  }).POST;
  const edit={action:"EDIT_GOAL",goalId:"a",title:"  Progress  ",description:"",horizonMonths:6,expectedUpdatedAt:goal.updatedAt};
  const call=body=>post({json:async()=>body});
  for(const invalid of [{title:" "},{horizonMonths:0},{horizonMonths:61},{userId:"another"},{expectedUpdatedAt:"invalid"}])
    assert.equal((await call({...edit,...invalid})).status,400);
  assert.equal((await call({...edit,goalId:"other"})).status,409);
  assert.equal((await call(edit)).status,200);
  assert.equal(goal.title,"Progress");
  assert.equal(goal.horizonMonths,6);
  assert.equal((await call(edit)).status,409);
  assert.equal((await call({...edit,horizonMonths:null,expectedUpdatedAt:goal.updatedAt})).status,200);
  assert.equal(goal.horizonMonths,null);
});

test("J061 registration uses the session, rejects forged owners and reports conflicts",async()=>{
  let calls=0;
  const {POST,GET}=route("app/api/events/[id]/registration/route.ts",{
    getAuthUser:async req=>req.auth,ensureUser:async()=>({id:"owner"}),
    adminClient:()=>({async rpc(name,params){
      calls++;assert.equal(name,"jobly_event_booking");assert.equal(params.p_actor,"owner");assert.equal(params.p_event,"event");
      return params.p_action==="REGISTER"?{data:{error:"FULL"}}:{data:{registered:false}};
    }})
  });
  const ctx={params:Promise.resolve({id:"event"})};
  const send=body=>POST({auth:true,json:async()=>body},ctx);
  assert.equal((await GET({},ctx)).status,401);
  assert.equal((await send({action:"REGISTER",userId:"other"})).status,400);
  assert.equal((await send({action:"READ"})).status,400);
  assert.equal(calls,0);
  assert.equal((await GET({auth:true},ctx)).status,200);
  assert.equal((await send({action:"REGISTER"})).status,409);
  assert.equal((await send({action:"CANCEL"})).status,200);
  assert.equal(calls,3);
});
