import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { runInNewContext } from "node:vm";

// Load the same handler, key store and SMS code builder used in production.
// All operations are local and a write during replay is a test failure.
const source = ["lib/idempotency.ts", "lib/paymentSms/config.ts", "app/api/subscription/route.ts"]
  .map(file => stripTypeScriptTypes(readFileSync(file, "utf8")
    .replace(/^import [^;]+;/gm, "").replace(/^export /gm, ""), {mode:"transform"}))
  .join("\n");

function replayFixture(provider = "SMS_MTN") {
  const request = {plan:"START",interval:"MONTHLY",productType:"TALENT",provider,phone:"600000001",quotedXaf:1000};
  const key = crypto.randomUUID();
  const config = {provider,merchantAccount:"237600000000",merchantCode:"QA_ONLY",isActive:true};
  const tables = {
    PaymentSmsProviderConfig: config,
    PaymentSmsDevice: {provider,merchantAccount:config.merchantAccount,senderIds:["QA"],status:"ACTIVE",revokedAt:null},
    PaymentSmsOrderConfig: {paymentId:"p",merchantCode:config.merchantCode},
    Subscription: {id:"s",productType:request.productType,userId:"talent",planCode:request.plan,
      billingInterval:request.interval,provider,priceAmount:1000,priceCurrency:"XAF",status:"PENDING"},
    Payment: {id:"p",createdAt:new Date().toISOString(),userId:"talent",subscriptionId:"s",idempotencyKey:key,provider,amount:1000,
      currency:"XAF",status:"PENDING",smsMerchantAccount:config.merchantAccount,payerPhone:"237600000001"},
  };
  let onRead = () => {};
  const db = {from(table) {
    const filters = {};
    return {
      select(){return this},
      eq(k,v){filters[k]=v; return this},
      is(k,v){filters[k]=v; return this},
      maybeSingle(){return this},
      then(resolve) {
        const error=onRead(table);
        if(error){resolve({error});return}
        const row=tables[table];
        const found=row && Object.entries(filters).every(([k,v])=>row[k]===v);
        resolve({data:table==="PaymentSmsDevice" ? (found?[row]:[]) : (found?row:null)});
      },
    };
  }};
  const {POST,payloadHash,buildPaymentSmsUssd}=runInNewContext(
    source+"\n;({POST,payloadHash,buildPaymentSmsUssd})",
    {NextResponse:Response,crypto,adminClient:()=>db,getAuthUser:async()=>({id:"auth"}),
      ensureUser:async()=>({id:"talent"}),resolveBillingProductType:async()=>"TALENT",getPlan:()=>({})});
  const code=buildPaymentSmsUssd(provider,1000,config);
  tables.IdempotencyKey={userId:"talent",endpoint:"/api/subscription",key,payloadHash:payloadHash(request),
    statusCode:201,response:{
      payment:{id:"p",subscriptionId:"s",userId:"talent",status:"PENDING",amount:1000,provider,
        currency:"XAF",payerPhone:tables.Payment.payerPhone},
      subscription:{id:"s",status:"PENDING",requestedPlan:request.plan,productType:request.productType},
      checkout:{provider,merchantAccount:config.merchantAccount,amount:1000,payerPhone:tables.Payment.payerPhone,
        paymentReference:"p",currency:"XAF",paymentCode:code.paymentCode,ussdCode:code.ussdCode},
      instructions:"QA",entitlementGranted:false,
    }};
  return {tables,intercept(fn){onRead=fn},post:()=>POST({
    headers:new Headers({"idempotency-key":key}),json:async()=>request,
  })};
}

async function closed(response,status=409) {
  assert.equal(response.status,status);
  const result=await response.json();
  assert.doesNotMatch(JSON.stringify(result),/paymentCode|ussdCode|checkout|instructions|PENDING|QA_ONLY/);
}

test("R06 MTN and Orange retry pending only, no code after payment or cancellation",async()=>{
  for (const provider of ["SMS_MTN","SMS_ORANGE"]) {
    const {tables,post}=replayFixture(provider);
    const first=await post();
    assert.equal(first.status,201);
    assert.deepEqual(await first.json(),tables.IdempotencyKey.response);
    assert.equal(first.headers.get("cache-control"),"private, no-store");
    tables.Payment.status="SUCCESSFUL";
    tables.Subscription.status="ACTIVE";
    await closed(await post());
    tables.Subscription.status="CANCELED";
    await closed(await post());
  }
});

test("R06 one-sided transitions, ownership mismatch, changed amounts and missing rows fail closed",async()=>{
  for(const [table,key,value] of [
    ["Payment","status","SUCCESSFUL"],["Payment","status","FAILED"],["Payment","userId","other"],
    ["Payment","amount",1100],["Payment","subscriptionId","other"],["Payment","idempotencyKey","other"],
    ["Subscription","status","CANCELED"],["Subscription","status","ACTIVE"],["Subscription","userId","other"],
    ["Subscription","productType","RECRUITER"],["Subscription","priceAmount",1200],
    ["PaymentSmsOrderConfig","merchantCode","ROTATED"],
  ]){
    const {tables,post}=replayFixture();
    tables[table][key]=value;
    await closed(await post());
  }
  for(const table of ["Payment","Subscription","PaymentSmsOrderConfig"]){
    const {tables,post}=replayFixture();
    delete tables[table];
    await closed(await post());
  }
});

test("R06 no instructions after late settlement or a verification read error",async()=>{
  const {tables,intercept,post}=replayFixture();
  intercept(table=>{if(table==="PaymentSmsOrderConfig")tables.Payment.status="SUCCESSFUL"});
  await closed(await post());
  for(const target of ["Payment","Subscription","PaymentSmsOrderConfig"]){
    const fixture=replayFixture();
    fixture.intercept(table=>table===target?{message:"temporary failure"}:null);
    await closed(await fixture.post(),503);
  }
});

test("R06 MTN and Orange never replay an expired, missing, invalid or future payment timestamp",async()=>{
  for(const provider of ["SMS_MTN","SMS_ORANGE"]){
    const {tables,post}=replayFixture(provider);
    for (const timestamp of [null,undefined,"invalid",new Date(Date.now()+3600000).toISOString(),new Date(Date.now()-86400000).toISOString()]){
      tables.Payment.createdAt=timestamp;
      await closed(await post());
      assert.equal(tables.Payment.status,"PENDING");
    }
    tables.Payment.createdAt=new Date(Date.now()-23*3600000).toISOString();
    assert.equal((await post()).status,201);
  }
});
