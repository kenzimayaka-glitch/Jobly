import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { stripTypeScriptTypes } from "node:module";

// Exercise the actual GET and the same configuration validator used by POST.
// Only the infrastructure, catalog prices, and authenticated user are fixtures.
const config = readFileSync("lib/paymentSms/config.ts","utf8");
const route = readFileSync("app/api/subscription/route.ts","utf8");
function inline(ts) {
  return stripTypeScriptTypes(ts.replace(/^import [^;]+;/gm,"").replace(/^export /gm,""),{mode:"transform"});
}
const code = inline(config) + "\n" + inline(route.slice(0,route.indexOf("export async function POST"))) + "\nGET";
async function query(rows, subscription=null, authenticated=true, devices=null) {
  const visited=[];
  const db={from(table){
    const where={};
    return {
      select(){return this}, order(){return this}, limit(){return this},
      eq(key,value){where[key]=value;return this},
      is(key,value) {
        where[key]=value;
        assert.equal(table,"PaymentSmsDevice");
        assert.deepEqual(where,{provider:where.provider,status:"ACTIVE",revokedAt:null});
        const receivers=devices??[{provider:where.provider,merchantAccount:"237600000000",senderIds:["QA"],status:"ACTIVE",revokedAt:null}];
        return {data:receivers.filter(row=>Object.keys(where).every(k=>where[k]===row[k]))};
      },
      async maybeSingle(){
        if(table==="Subscription")return {data:subscription};
        assert.equal(table,"PaymentSmsProviderConfig");
        visited.push(where.provider);
        assert.equal(where.isActive,true);
        const data=rows[where.provider];
        if(data==="unavailable")throw Error("provider database temporarily down");
        if(data==="error")return {data:null,error:{message:"config failure"}};
        return {data:data?.isActive===true?data:null};
      }
    };
  }};
  const get=runInNewContext(code,{
    NextResponse:{json:(body,init)=>({body,...init})},getAuthUser:async()=>authenticated?{id:"qa"}:null,
    adminClient:()=>db,ensureUser:async()=>({id:"actor"}),resolveBillingProductType:async()=>"TALENT",
    resolveActiveEntitlements:async()=>({planCode:"FREE"}),getPlan:()=>({}),getPrice:()=>1000,getEntitlements:()=>({})
  });
  const result=await get({nextUrl:new URL("https://jobly.test/api/subscription?productType=TALENT")});
  return {visited,result:JSON.parse(JSON.stringify(result))};
}
const good={merchantCode:"QA_CODE_PRIVATE",merchantAccount:"600000000",isActive:true};
test("one healthy operator remains usable and the GET hides merchant credentials",async()=>{
  const {result,visited}=await query({SMS_ORANGE:good,SMS_MTN:"error"});
  assert.deepEqual(visited.sort(),["SMS_MTN","SMS_ORANGE"]);
  assert.deepEqual(result.body.paymentProviders,["SMS_ORANGE"]);
  assert.equal(result.headers["Cache-Control"],"private, no-store");
  assert.doesNotMatch(JSON.stringify(result),/QA_CODE_PRIVATE|600000000|config failure/);
});
test("disabled, missing or malformed merchants do not invite a payment",async()=>{
  for(const merchant of [null,{...good,isActive:false},{...good,merchantCode:"invalid#code"},{...good,merchantAccount:"000"}]){
    const {result}=await query({SMS_MTN:merchant,SMS_ORANGE:"unavailable"});
    assert.deepEqual(result.body.paymentProviders,[]);
    assert.equal(result.body.subscription.plan,"FREE");
    assert.equal(result.body.options.length,3);
  }
});
test("both providers accepted when complete, no lookup for anonymous requests",async()=>{
  const rows={SMS_ORANGE:good,SMS_MTN:good};
  assert.deepEqual((await query(rows)).result.body.paymentProviders,["SMS_MTN","SMS_ORANGE"]);
  const {result,visited}=await query(rows,null,false);
  assert.equal(result.status,401);
  assert.deepEqual(visited,[]);
});

test("R06 inactive or unrelated receivers cannot reconcile a merchant payment", async()=>{
  const receiver={provider:"SMS_MTN",merchantAccount:"237600000000",senderIds:["QA"],status:"ACTIVE",revokedAt:null};
  for(const devices of [[],[{...receiver,provider:"SMS_ORANGE"}],[{...receiver,merchantAccount:"237600000001"}],
    [{...receiver,status:"REVOKED"}],[{...receiver,revokedAt:"2026-01-01"}],[{...receiver,senderIds:[" "]}]]){
    assert.deepEqual((await query({SMS_MTN:good},null,true,devices)).result.body.paymentProviders,[]);
  }
  assert.deepEqual((await query({SMS_MTN:good},null,true,[receiver])).result.body.paymentProviders,["SMS_MTN"]);
});
