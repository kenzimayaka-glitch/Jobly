// These two opaque swatches have no connection to real identity documents.
import sharp from "sharp";
const bucket="partner-private-documents";
const ba=routeModule("@/app/api/partner/ba-onboarding/route");
const native=routeModule("@/app/api/partner/native-referral/route");
const fresh=()=>client(keys.API_URL,keys.ANON_KEY);
const flags=["locationConsent","consentProgramme","consentPrivacy","consentSecurity","consentAntiFraud"];
const terms="BA-2026.09";
let stage="AUTH";
environment.JOBLY_BA_ADMIN_SIGNER_NAME="CI FIXTURE";
environment.JOBLY_BA_ADMIN_SIGNER_ROLE="SYNTHETIC";
async function partner(label){
  const credentials={email:"fixture-"+randomUUID()+"@example.com",password:randomUUID()+"Ab1!"};
  const {user}=await read(db.auth.admin.createUser({...credentials,email_confirm:true}));
  const userId=randomUUID();
  await read(db.from("User").insert({id:userId,authUserId:user.id,role:"PARTNER",email:credentials.email,
    username:"JB-"+label,displayName:"CI "+label}).select("id").single());
  const {id}=await read(db.from("Partner").insert({userId,referralCode:"CI_"+label,partnerType:"BRAND_AMBASSADOR"}).select("id").single());
  const login=async()=>{
    const sdk=fresh();
    const {session}=await read(sdk.auth.signInWithPassword(credentials));
    assert.ok(session?.access_token && session.user.id===user.id);
    return {sdk,token:session.access_token};
  };
  return {id,userId,login,...await login()};
}
async function request(token,method,status,body,query="",projection=false){
  const headers=new Headers({"user-agent":"Jobly private QA"});
  if(token)headers.set("authorization","Bearer "+token);
  const endpoint=projection?"native-referral":"ba-onboarding";
  const req=new NextRequest("http://127.0.0.1/api/partner/"+endpoint+query,{method,headers,body});
  const reply=await (projection?native:ba)[method](req);
  if(reply.status!==status)throw Error("HTTP "+reply.status+" expected "+status);
  const value=await reply.json();
  if(status>=400)assert.ok(typeof value.message==="string" && Object.keys(value).length===1);
  const raw=JSON.stringify(value);
  for(const marker of ["idFrontPath","idBackPath",bucket,"identity-front-","identity-back-"])
    assert.ok(!raw.includes(marker),"Private document reference exposed");
  return value;
}
async function projection(actor,expected){
  for(const view of ["/partner/kyc","/partner/onboarding"]){
    const data=await request(actor.token,"GET",200,undefined,"?view="+encodeURIComponent(view),true);
    assert.ok(data.route===view && data.termsVersion===terms && data.kyc===expected);
    assert.ok(data.canSubmit===(expected==="PENDING"));
  }
}
async function run(){
  const owner=await partner("ONE"),other=await partner("TWO");
  assert.ok(owner.id!==other.id && owner.token!==other.token);
  await projection(owner,"PENDING");
  const swatch=color=>sharp({create:{width:96,height:64,channels:3,background:color}}).png().toBuffer();
  const front=await swatch("#186DAD"),back=await swatch("#E68013");
  assert.ok(!front.equals(back));
  const form=(omit,reverse=false)=>{
    const f=new FormData();
    for(const flag of flags)if(flag!==omit)f.set(flag,"true");
    f.set("locationText","CI SYNTHETIC LOCATION");f.set("locationLat","0");f.set("locationLng","0");
    f.set("identityFront",new File([reverse?back:front],"blue.png",{type:"image/png"}));
    f.set("identityBack",new File([reverse?front:back],"orange.png",{type:"image/png"}));
    return f;
  };
  stage="CONSENT";
  for(const flag of flags){
    const denied=await request(owner.token,"POST",400,form(flag));
    assert.ok(denied.message.includes("consentements"));
  }
  assert.ok((await read(db.storage.listBuckets())).length===0);
  assert.ok((await read(db.from("PartnerKyc").select("id"))).length===0);
  assert.ok((await read(db.from("PartnerAgreement").select("id"))).length===0);
  console.info("J087: each omitted consent blocked submission before any upload");

  stage="SUBMISSION";
  const receipt=await request(owner.token,"POST",201,form());
  assert.ok(receipt.partner.id===owner.id && receipt.partner.kycStatus==="PENDING");
  assert.ok(receipt.kyc.status==="SUBMITTED" && receipt.kyc.termsVersion===terms);
  assert.ok(receipt.agreement.status==="ACCEPTED" && receipt.agreement.id===receipt.partner.agreementId);
  assert.ok((await read(db.storage.getBucket(bucket))).public===false);
  const row=await read(db.from("PartnerKyc").select("*").eq("partnerId",owner.id).single());
  assert.ok(flags.every(f=>row[f]===true) && row.acceptedAt && row.status==="SUBMITTED");
  console.info("J085: two different abstract PNG files submitted to a private bucket");

  stage="READBACK";
  const again=await owner.login();
  assert.ok(again.token!==owner.token);
  await projection(again,"SUBMITTED");
  const visible=await request(again.token,"GET",200);
  assert.ok(visible.partner.id===owner.id && visible.kyc.id===row.id && visible.kyc.status==="SUBMITTED");
  assert.ok(visible.kyc.termsVersion===terms && flags.every(f=>visible.kyc[f]===true));
  assert.ok(visible.agreement.id===receipt.agreement.id && visible.agreement.status==="ACCEPTED");
  const repeated=await request(again.token,"POST",409,form(undefined,true));
  assert.ok(repeated.message.includes("déjà transmis"));
  const after=await read(db.from("PartnerKyc").select("*").eq("partnerId",owner.id).single());
  assert.ok(row.id===after.id && row.idFrontPath===after.idFrontPath && row.idBackPath===after.idBackPath);
  console.info("J087: fresh owner login, submitted status, duplicate rejected with no replacement");

  stage="ISOLATION";
  await request(null,"GET",401);
  await projection(other,"PENDING");
  const query="?partnerId="+owner.id+"&userId="+owner.userId;
  const outsider=await request(other.token,"GET",200,undefined,query);
  assert.ok(outsider.partner.id===other.id && outsider.kyc===null && outsider.agreement===null);
  assert.ok(!JSON.stringify(outsider).includes(owner.id));
  const anonymous=fresh();
  for(const sdk of [anonymous,other.sdk,again.sdk]){
    for(const table of ["PartnerKyc","PartnerAgreement"]){
      const r=await sdk.from(table).select("id").eq("partnerId",owner.id);
      assert.ok((r.error?.code==="42501" && !r.data) || (!r.error && r.data?.length===0));
    }
  }
  stage="STORAGE";
  for(const [side,path,expected] of [["front",row.idFrontPath,front],["back",row.idBackPath,back]]){
    assert.ok(path.startsWith(owner.userId+"/identity-"+side+"-") && path.endsWith(".png"));
    const bytes=Buffer.from(await (await read(db.storage.from(bucket).download(path))).arrayBuffer());
    assert.ok(bytes.equals(expected));
    for(const sdk of [anonymous,other.sdk,again.sdk]){
      const r=await sdk.storage.from(bucket).download(path);
      assert.ok(r.error && !r.data);
    }
    const publicUrl=db.storage.from(bucket).getPublicUrl(path).data.publicUrl;
    assert.ok(new URL(publicUrl).origin===keys.API_URL);
    const res=await fetch(publicUrl,{redirect:"error",signal:AbortSignal.timeout(8000)});
    assert.ok([400,401,403,404].includes(res.status));
  }
  console.info("J085: server bytes intact, no public download, no raw document paths, third-party and direct SDK access denied");
}
try{await run()}catch(error){
  const safe=/^HTTP \d+ expected \d+$/.test(error.message)?error.message:"";
  const line=/check\.mjs:(\d+):\d+/.exec(error.stack||"")?.[1];
  console.error("KYC check failed",stage,safe,"line",line||"unknown");
  process.exitCode=1;
}
