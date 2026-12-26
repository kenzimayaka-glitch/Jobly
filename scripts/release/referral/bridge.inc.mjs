// Appended to the R01 adapter. No synthetic responder for a Jobly route.
import {createServer} from "node:http";
let seeding=true, unexpectedWrite=false;
environment.NEXT_PUBLIC_JOBLY_PUBLIC_URL="https://jobly-c0651.vercel.app";
const db=routeModule("@/lib/server-auth").adminClient();
const messages=async()=>(await (await local(mailbox+"/messages")).json()).messages;
const seen=new Set();
async function nextOtp(email){
  const unread=async()=>(await messages()).filter(m=>!seen.has(m.ID));
  await waitFor("one isolated receipt",async()=>(await unread()).length>0,20);
  const fresh=await unread();
  assert.ok(fresh.length===1 && fresh[0].To.length===1 && fresh[0].To[0].Address===email);
  seen.add(fresh[0].ID);
  const mail=await (await local(mailbox+"/message/"+encodeURIComponent(fresh[0].ID))).json();
  const code=[mail.HTML,mail.Text,mail.Subject].map(v=>/Jobly verification\s+([0-9]{6,10})\b/.exec(v||"")?.[1]).find(Boolean);
  assert.ok(Boolean(code));
  return code;
}

async function partner(label){
  const email=label.toLowerCase()+"@example.com";
  const auth=client(environment.NEXT_PUBLIC_SUPABASE_URL,environment.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}).auth;
  const start=await auth.signInWithOtp({email,options:{shouldCreateUser:true}});
  assert.ok(!start.error);
  const verified=await auth.verifyOtp({type:"email",email,token:await nextOtp(email)});
  const {user,session}=verified.data;
  assert.ok(!verified.error && user?.email_confirmed_at && session?.access_token);
  const id=randomUUID();
  const code=label+"_"+randomUUID().slice(0,12);
  assert.ok(!(await db.from("User").insert({id,email,username:"JB-"+label,authUserId:user.id,role:"PARTNER"})).error);
  assert.ok(!(await db.from("Partner").insert({userId:id,referralCode:code,kycStatus:"VERIFIED"})).error);
  return {token:session.access_token,code};
}

let one,two;
try {
  await Promise.all([
    ["GoTrue","http://auth:9999/health"],["Mailpit",mailbox+"/messages"],
    ["template","http://template:8080/email.html"],["PostgREST","http://rest:3000/Partner?select=id&limit=1"]
  ].map(([label,url])=>waitFor(label,async()=>(await local(url)).ok)));
  assert.equal((await messages()).length,0);
  one=await partner("ONE");
  two=await partner("TWO");
  seeding=false;
  assert.ok(one.token!==two.token && one.code!==two.code);
} catch {
  throw Error("ERR_REFERRAL_FIXTURES");
}

const signup="POST /auth/android-signup";
const otp="GET /otp";
const link="GET /partner/native-referral";
const ledger="GET /partner/commissions";
const payment="GET /partner/native-referral?view=/partner/payment&page=1";
const identity="GET /auth/identity-status";
const login="POST /auth/username/login";
const submit="POST /auth/complete-signup";
const register=name=>[signup,otp,signup,"GET /auth/username/check?username=JB-"+name,submit,identity];
const expected=[
  "GET /fixture",link,link,
  ...register("LINK"),...register("CODE"),
  signup,otp,signup, // fresh verification for a completed identity, different valid code
  signup,otp,signup, // unknown partner
  login,"GET /me",identity,link,login,"GET /me",identity,link,
  payment,ledger,payment,ledger
];
const attempts=[
  ["link@example.com",one.code,200],["code@example.com",two.code,200],
  ["link@example.com",two.code,409],["unknown@example.com","NO_SUCH_CODE",422]
];
let index=0,attempt=0,received=false,links=0,ledgers=0,logins=0,failed=false;
const firstTokens=new Set(),profiles=new Map();
createServer(async(req,res)=>{
  res.setHeader("Cache-Control","no-store");
  res.setHeader("Content-Type","application/json");
  const send=(data,status=200)=>{res.writeHead(status);res.end(JSON.stringify(data))};
  try {
    const key=req.method+" "+req.url;
    if(key==="GET /health")return send({});
    if(key==="GET /result"){
      assert.ok(!failed && !unexpectedWrite && index===expected.length && attempt===4);
      assert.ok(links===4 && ledgers===2 && logins===2 && firstTokens.size===2 && profiles.size===2);
      assert.ok(exposureChecks===2 && seen.size===6 && (await messages()).length===6);
      return send({ok:true});
    }
    assert.ok(!failed && key===expected[index++]);
    if(key==="GET /fixture")return send({one:one.token,two:two.token});
    if(key===otp){
      assert.ok(!received);
      const code=await nextOtp(attempts[attempt][0]);
      received=true;
      return send({code});
    }
    let raw="";
    for await(const chunk of req){raw+=chunk;assert.ok(raw.length<4096)}
    const body=raw?JSON.parse(raw):{};
    const headers=new Headers({"x-vercel-forwarded-for":"192.0.2.12","user-agent":"Android Jobly QA"});
    if(raw)headers.set("content-type","application/json");
    const bearer=req.headers.authorization;
    if(bearer)headers.set("authorization",bearer);
    const request=new next.NextRequest(environment.NEXT_PUBLIC_JOBLY_PUBLIC_URL+"/api"+req.url,
        {method:req.method,headers,body:raw||undefined});
    const module=routeModule("app/api"+req.url.split("?")[0]+"/route.ts");
    let status=200;
    if(key===signup){
      const [email,code,result]=attempts[attempt];
      assert.ok(body.email===email && !bearer);
      if(received){
        assert.ok(body.action==="confirm" && body.referral===code && body.privacyAccepted===true);
        status=result;attempt++;received=false;
      }else assert.ok(body.action==="start" && !body.referral);
    }
    if(key===link && links>=2)status=403;
    const reply=await module[req.method](request);
    assert.ok(reply.status===status);
    const payload=await reply.json();
    if(key===link){
      if(links<2){
        const partner=links?two:one;
        assert.ok(bearer==="Bearer "+partner.token && payload.code===partner.code);
        assert.ok(payload.link===environment.NEXT_PUBLIC_JOBLY_PUBLIC_URL+"/join?ref="+partner.code);
        assert.match(reply.headers.get("cache-control")||"",/no-store/);
      }else assert.ok(!payload.code && !payload.link);
      links++;
    }
    if(key===payment){
      assert.ok(bearer==="Bearer "+(ledgers?two:one).token);
      assert.match(reply.headers.get("cache-control")||"",/no-store/);
      assert.deepEqual(payload,{route:"/partner/payment",kyc:"VERIFIED",payout:null,
        totals:{payable:0,paid:0,pending:0},payoutDetails:{provider:null,phone:null},
        history:[],page:1,hasPrevious:false,hasNext:false});
    }
    if(key===ledger){
      assert.ok(bearer==="Bearer "+(ledgers?two:one).token);
      assert.deepEqual(payload,{commissions:[],totals:{payable:0,paid:0,pending:0}});
      ledgers++;
    }
    if(key===signup && body.action==="confirm"){
      if(status!==200)assert.ok(!payload.access_token);
      else {
        assert.ok(payload.access_token);
        firstTokens.add(payload.access_token);
      }
    }
    if(key===submit){
      assert.ok(payload.userId && payload.ok && payload.username===body.username);
      profiles.set(body.username,payload.userId);
    }
    if(key===login){
      assert.ok(payload.access_token && payload.refresh_token && !firstTokens.has(payload.access_token));
      assert.ok(body.username===(logins?"JB-CODE":"JB-LINK"));
      logins++;
    }
    if(key===identity){
      const name=(logins?logins:profiles.size)===1?"JB-LINK":"JB-CODE";
      assert.ok(payload.userId===profiles.get(name) && payload.hasUsername && !payload.needsSetup);
    }
    send(payload,status);
  }catch{
    failed=true;
    send({},500);
  }
}).listen("/bridge/identity.sock");
