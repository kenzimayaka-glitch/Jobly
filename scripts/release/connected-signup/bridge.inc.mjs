// Loaded after the isolated provider adapters and TypeScript loader of the R01 test.
import {createServer} from 'node:http';
const events=[];
const allowed=['POST /auth/android-signup','GET /otp','POST /auth/android-signup',
 'GET /auth/username/check?username=JB-CI','POST /auth/complete-signup',
 'GET /auth/identity-status','GET /auth/identity-status','POST /auth/username/login','GET /auth/identity-status'];
let initial,second,profileId;
await Promise.all([
 ["GoTrue","http://auth:9999/health"],["Mailpit",mailbox+"/messages"],
 ["template","http://template:8080/email.html"],["PostgREST","http://rest:3000/User?select=id&limit=1"]
].map(([label,url])=>waitFor(label,async ()=>(await local(url)).ok)));
const messages=async ()=>(await (await local(mailbox+"/messages")).json()).messages;
assert.equal((await messages()).length,0);
createServer(async (req,res)=>{
 res.setHeader("Cache-Control","no-store");
 res.setHeader("Content-Type","application/json");
 try{
  if(req.method==='GET'&&req.url==='/health')return res.end('{}');
  if(req.method==='GET'&&req.url==='/result'){
    assert.deepEqual(events,allowed);
    assert.ok(profileId&&second&&initial&&second!==initial&&exposureChecks===1);
    assert.equal((await messages()).length,1);
    return res.end('{"ok":true}');
  }
  const key=req.method+' '+req.url;
  assert.equal(key,allowed[events.length]);
  events.push(key);
  if(req.url==='/otp'){
   await waitFor('mail receipt',async()=>(await messages()).length===1,20);
   const [m]=await messages();
   assert.ok(m.To.some(t=>t.Address==='jobly-ci@example.com'));
   const mail=await (await local(mailbox+'/message/'+encodeURIComponent(m.ID))).json();
   const code=[mail.HTML,mail.Text,mail.Subject].map(v=>/Jobly verification\s+([0-9]{6,10})\b/.exec(v||'')?.[1]).find(Boolean);
   assert.ok(code);return res.end(JSON.stringify({code}));
  }
  let raw='';
  for await(const chunk of req){raw+=chunk;assert.ok(raw.length<4096)}
  const headers=new Headers({'x-vercel-forwarded-for':'192.0.2.12','user-agent':'Android Jobly QA'});
  if(raw)headers.set('content-type','application/json');
  if(req.headers.authorization)headers.set('authorization',req.headers.authorization);
  const request=new next.NextRequest('https://ci.example.invalid/api'+req.url,{method:req.method,headers,body:raw||undefined});
  const module=routeModule('app/api'+req.url.split('?')[0]+'/route.ts');
  const result=await module[req.method](request);
  if(result.status!==200){res.writeHead(result.status);return res.end('{}')}
  const payload=await result.json();
  if(req.url==='/auth/android-signup'&&events.length===3)initial=payload.access_token;
  if(req.url==='/auth/complete-signup')profileId=payload.userId;
  if(req.url==='/auth/username/login')second=payload.access_token;
  if(req.url==='/auth/identity-status')assert.ok(profileId&&payload.userId===profileId);
  res.end(JSON.stringify(payload));
 }catch{
  res.writeHead(500);res.end('{}');
 }
}).listen('/bridge/identity.sock');
