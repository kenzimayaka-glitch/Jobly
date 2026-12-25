// Runs after R01's SDK adapter and the J091 Mailpit bootstrap.
import {isDeepStrictEqual as equal} from "node:util";
let sessionCalls=0,bindings=0,edits=0,stage="BOOT";
const same=(actual,expected)=>assert.ok(equal(actual,expected));
const A="20000000-0000-4000-8000-000000000001";
const B="20000000-0000-4000-8000-000000000002";
const first={id:A,other:B,code:"ONE_CI",kyc:"SUBMITTED",provider:"ORANGE_MONEY",phone:"000000001",
  totals:{paid:33540,payable:66952,pending:33411}};
const second={id:B,other:A,code:"TWO_CI",kyc:"VERIFIED",provider:"MTN_MOMO",phone:"000000002",
  totals:{paid:0,payable:123456,pending:42}};

async function call(actor,path,expected=200,method="GET",body){
  const headers=new Headers({"user-agent":"Jobly partner CI","x-vercel-forwarded-for":"192.0.2.33"});
  if(actor)headers.set("authorization","Bearer "+actor.token);
  if(method==="PUT"){
    headers.set("content-type","application/json");
    headers.set("x-jobly-native-payout","1");
    body=JSON.stringify(body);
  }
  const uri="https://ci.example.invalid/api/partner/"+path;
  const req=new next.NextRequest(uri,{method,headers,body});
  const endpoint=path.split("?")[0];
  const route=routeModule("app/api/partner/"+endpoint+"/route.ts");
  const response=await route[method](req);
  if(response.status!==expected)throw Error("Unexpected status "+response.status+" instead of "+expected);
  if(endpoint==="native-referral"||method==="PUT"){
    assert.match(response.headers.get("cache-control")||"",/private,\s*no-store/i);
  }
  const data=await response.json();
  if(expected>=400){
    same(Object.keys(data),["message"]);
    assert.ok(typeof data.message==="string" && data.message.length>0);
  }
  return data;
}

const view=(actor,route,status=200,extra="")=>
  call(actor,"native-referral?view="+encodeURIComponent(route)+"&partnerId="+actor.other+extra,status);
const payoutDetails=a=>({provider:a.provider,phone:a.phone});
async function profile(a){
  same(await view(a,"/partner/settings"),{route:"/partner/settings",kyc:a.kyc,payout:a.provider});
  same(await view(a,"/partner/profile"),{route:"/partner/profile",kyc:a.kyc,payout:a.provider,
    payoutDetails:payoutDetails(a),code:a.code});
  const p=await call(a,"profile?partnerId="+a.other);
  assert.ok(p.partner.id===a.id && p.partner.payoutPhone===a.phone && p.partner.payoutProvider===a.provider);
  if(a===first)assert.ok(p.institution===null);
  else assert.ok(p.institution?.organizationName==="FIXTURE-B");
}

function verifyRow(actor,row,offset){
  const n=(actor===first?517:2)-offset;
  const number=String(n).padStart(12,"0");
  const one=actor===first;
  const id=(one?"30000000":"40000000")+"-0000-4000-8000-"+number;
  const createdAt=one?Date.UTC(2026,0,1)+1000*Math.floor((n-1)/7):Date.UTC(2026,0,n+1);
  same({...row,createdAt:Date.parse(row.createdAt)},{id,createdAt,currency:"XAF",
    event:one?"FIXTURE_A":"FIXTURE_B",amount:one?n:(n===1?123456:42),
    status:one?["PAID","PAYABLE","PAYMENT_EXECUTED","PENDING"][n%4]:(n===1?"PAYABLE":"PENDING")});
}

async function ledger(a){
  same(await view(a,"/partner"),{route:"/partner",kyc:a.kyc,payout:a.provider,totals:a.totals});
  const count=a===first?517:2;
  const pages=Math.ceil(count/50);
  const ids=new Set();
  for(let page=1;page<=pages;page++){
    const data=await view(a,"/partner/payment",200,page===1?"":"&page="+page);
    const {history,...meta}=data;
    same(meta,{route:"/partner/payment",kyc:a.kyc,payout:a.provider,totals:a.totals,
      payoutDetails:payoutDetails(a),page,hasNext:page<pages,hasPrevious:page>1});
    assert.ok(Array.isArray(history) && history.length===Math.min(50,count-ids.size));
    for(const row of history){
      verifyRow(a,row,ids.size);
      assert.ok(!ids.has(row.id));
      ids.add(row.id);
    }
  }
  assert.equal(ids.size,count);
  await view(a,"/partner/payment",404,"&page="+(pages+1));
  const list=await call(a,"commissions?partnerId="+a.other);
  same(list.totals,a.totals);
  assert.equal(list.commissions.length,count);
  for(const row of list.commissions)assert.ok(row.partnerId===a.id && ids.delete(row.id));
  assert.equal(ids.size,0);
}

// Synthetic placeholders are used exclusively to reach denial paths. No storage transport exists.
function form(consent){
  const body=new FormData();
  for(const k of ["identityFront","identityBack"])body.set(k,new File(["fixture"],"dummy.pdf",{type:"application/pdf"}));
  for(const k of ["locationConsent","consentProgramme","consentPrivacy","consentSecurity"])body.set(k,"true");
  body.set("consentAntiFraud",String(consent));
  body.set("locationText","FIXTURE");body.set("locationLat","0");body.set("locationLng","0");
  return body;
}

async function run(){
  await Promise.all([
    ["GoTrue","http://auth:9999/health"],["Mailpit",mailbox+"/messages"],
    ["template","http://template:8080/email.html"],["PostgREST","http://rest:3000/Partner?select=id&limit=1"]
  ].map(([label,url])=>waitFor(label,async()=>(await local(url)).ok)));
  first.token=await partner("ONE");
  second.token=await partner("TWO");
  seeding=false;
  assert.ok(first.token!==second.token && seen.size===2 && bindings===2);
  console.info("Verified two distinct GoTrue sessions via isolated Mailpit");

  stage="AUTHORIZATION";
  await call(null,"native-referral?view=/partner/payment",401);
  await view(first,"/partner/unavailable",400);
  for(const actor of [first,second])await profile(actor);
  console.info("J090 J092 verified owner-scoped profiles and minimal settings projections");

  stage="KYC";
  for(const route of ["/partner/kyc","/partner/onboarding"]){
    same(await view(first,route),{route,kyc:"SUBMITTED",termsVersion:"BA-2026.09",canSubmit:false});
    await view(second,route,403);
  }
  const details=await call(first,"ba-onboarding?partnerId="+B);
  assert.ok(details.partner.id===A && details.kyc?.status==="SUBMITTED" && details.agreement===null);
  assert.ok(details.kyc.locationText==="FIXTURE-A" && !("idFrontPath" in details.kyc) && !("idBackPath" in details.kyc));
  const bad=await call(first,"ba-onboarding",400,"POST",form(false));
  assert.ok(bad.message.includes("consentements"));
  await call(first,"ba-onboarding",409,"POST",form(true));
  const denied=await call(second,"ba-onboarding",400,"POST",form(true));
  assert.ok(denied.message.includes("Brand Ambassadors"));
  console.info("J085 J087 verified submitted KYC readback, no private paths, consent, role and duplicate refusals");

  stage="CONTACT";
  const update={payoutProvider:"MTN_MOMO",payoutPhone:"000 000-009"};
  for(const invalid of [{...update,partnerId:B},{...update,kycStatus:"VERIFIED"},
      {...update,payoutProvider:"OTHER"},{...update,payoutPhone:"00000X009"}]){
    await call(first,"profile",422,"PUT",invalid);
  }
  assert.equal(edits,0);
  await profile(first);
  same(await call(first,"profile?partnerId="+B,200,"PUT",update),{ok:true,payoutProvider:"MTN_MOMO"});
  first.provider="MTN_MOMO";first.phone="000000009";
  await profile(first);await profile(second);
  assert.equal(edits,1);
  console.info("J090 J092 verified a single normalized contact update and unchanged second partner");

  stage="LEDGER";
  for(const n of ["0","01","401","1.5"])await view(first,"/partner/payment",400,"&page="+n);
  await ledger(first);await ledger(second);
  assert.ok(!unexpectedWrite && sessionCalls>0 && edits===1 && exposureChecks===0);
  console.info("J088 J089 verified 517 + 2 isolated ledger rows, 11 + 1 pages, exact XAF totals and page limits");
}

try{await run()}catch(error){
  const status=/^Unexpected status \d+ instead of \d+$/.test(error.message)?error.message:"";
  const line=/partner\.mjs:(\d+):\d+/.exec(error.stack||"")?.[1];
  console.error("Partner CI failed at",stage,status,"line",line||"unknown");
  process.exitCode=1;
}
