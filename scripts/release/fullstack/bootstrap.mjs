// GitHub runner only. Three independent GoTrue sessions and actual Storage.
// No host key or account enters this process. Plans and display data use fixtures.
import {parseEnv} from 'node:util';
import {createRequire} from 'node:module';
import {compileFunction} from 'node:vm';
import {dirname,resolve} from 'node:path';
import ts from 'typescript';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {createClient} from '@supabase/supabase-js';
import {NextRequest,NextResponse} from 'next/server.js';
if(process.env.GITHUB_ACTIONS!=='true'||process.env.RUNNER_ENVIRONMENT!=='github-hosted') throw Error('Requires a GitHub runner');

const mode=process.argv[2];
assert.ok(['bucket','cases','android'].includes(mode));
const keys=parseEnv(readFileSync(process.env.RUNNER_TEMP+'/jobly_ci/services.env','utf8'));
assert.equal(keys.API_URL,'http://127.0.0.1:54321');
assert.ok(keys.ANON_KEY && keys.SERVICE_ROLE_KEY && keys.ANON_KEY!==keys.SERVICE_ROLE_KEY);
const client=(url,key,opts={})=>{
 assert.equal(url,keys.API_URL);
 return createClient(url,key,{...opts,auth:{autoRefreshToken:false,persistSession:false},global:{fetch:(input,init)=>{
  const req=new Request(input,init);
  assert.equal(new URL(req.url).origin,keys.API_URL);
  return fetch(req,{redirect:'error',signal:AbortSignal.timeout(8000)});
 }}});
};
const db=client(keys.API_URL,keys.SERVICE_ROLE_KEY);
async function read(q){
 const {data,error}=await q;
 if(error)throw Error('Isolated SDK error '+(error.code||error.statusCode||error.name));
 assert.ok(data);
 return data;
}

const bucket='talent-cvs';
if(mode==='bucket'){
 await read(db.storage.createBucket(bucket,{public:false,allowedMimeTypes:['application/pdf'],fileSizeLimit:3145728}));
 assert.equal((await read(db.storage.getBucket(bucket))).public,false);
 console.log('Private bucket created through Storage API');
 process.exit(0);
}
const root=process.cwd(), modules=new Map(), require=createRequire(import.meta.url),next=require('next/server');
const environment={NODE_ENV:'production',VERCEL_ENV:'preview',NEXT_PUBLIC_SUPABASE_URL:keys.API_URL,
 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:keys.ANON_KEY,SUPABASE_SERVICE_ROLE_KEY:keys.SERVICE_ROLE_KEY,JOBLY_RATE_LIMIT_SECRET:randomUUID()};
const offlineRange=()=>{throw Error('No external traffic allowed')};
function routeModule(name, parent=root) {
  if (name === "@supabase/supabase-js") return {createClient:client};
  if (name === "next/server") return next;
  if (["node:net","node:crypto"].includes(name)) return require(name);
  const path = resolve(name.startsWith("@/") ? root : parent, name.replace(/^@\//,"").replace(/\.ts$/,"")+".ts");
  assert.ok(path.startsWith(root+"/lib/") || path.startsWith(root+"/app/api/auth/"));
  if (modules.has(path)) return modules.get(path);
  const output = ts.transpileModule(readFileSync(path,"utf8"),{fileName:path,compilerOptions:{
    module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true
  }});
  const exported = {};
  modules.set(path,exported);
  compileFunction(output.outputText,["exports","require","process","fetch"],{filename:path})(
    exported, id=>routeModule(id,dirname(path)), {env:environment}, offlineRange);
  return exported;
}


const {getAuthUser}=routeModule('@/lib/server-auth');
const {enforceApiRateLimit}=routeModule('@/lib/server-security');
const pdf=Buffer.from(readFileSync('supabase/JOBLY-E2E-ANDROID-OFFERS-TEST.sql','utf8').match(/cv_pdf constant text:='([^']+)'/)[1],'base64');
assert.equal(pdf.subarray(0,5).toString(),'%PDF-');

async function account(role) {
 const email='qa-'+randomUUID()+'@example.com',password=randomUUID()+'Aa1!';
 const {user}=await read(db.auth.admin.createUser({email,password,email_confirm:true}));
 const sdk=client(keys.API_URL,keys.ANON_KEY);
 const {session}=await read(sdk.auth.signInWithPassword({email,password}));
 assert.ok(session?.access_token && session.user.id===user.id);
 const profile={id:randomUUID(),authUserId:user.id,role,email};
 if(role==='TALENT'){
  profile.cvOriginalStoragePath=user.id+'/'+randomUUID()+'.pdf';
  profile.cvOriginalUploadedAt=new Date().toISOString();
  profile.cvOriginalFileName='CV-QA.pdf';
  await read(db.storage.from(bucket).upload(profile.cvOriginalStoragePath,pdf,{contentType:'application/pdf'}));
 }
 const row=await read(db.from('User').insert(profile).select().single());
 return [row,session.access_token,sdk];
}
const [talent,token,talentSdk]=await account('TALENT');
const [recruiter,recruit,recruiterSdk]=await account('RECRUITER');
const [third,stranger,thirdSdk]=await account('RECRUITER');
const users=[talent,recruiter,third];
assert.equal(new Set(users.map(u=>u.authUserId)).size,3);
const privatePath=talent.cvOriginalStoragePath;
for(const sdk of [client(keys.API_URL,keys.ANON_KEY),recruiterSdk,thirdSdk]){
 const {data,error}=await sdk.storage.from(bucket).download(privatePath);
 assert.ok(error&&!data);
 const direct=await sdk.from('User').select('id');
 assert.ok(direct.error||direct.data.length===0);
}
assert.ok(pdf.equals(Buffer.from(await (await read(db.storage.from(bucket).download(privatePath))).arrayBuffer())));
console.log('Three independent GoTrue logins. Anonymous and both recruiters denied direct CV and table access.');
const job=await read(db.from('RecruiterJob').insert({recruiterUserId:recruiter.id,title:'Analyste QA',description:'Contrat mobile de test',
 status:'published',applicationProfile:{channel:'JOBLY',adapterKey:'JOBLY_ATS_CV_ONLY'}}).select().single());
const offer=job.id,owner=talent.authUserId;
const adminClient=()=>({from:db.from.bind(db),rpc:db.rpc.bind(db),storage:db.storage});
const load=(path,start=0)=>stripTypeScriptTypes(readFileSync(path,'utf8').slice(start)).replaceAll(/\bexport /g,'');
const route='app/api/jobs/[id]/route.ts';
const start=readFileSync(route,'utf8').indexOf('export async function POST');
assert.ok(start>0);
const bindings={NextResponse,adminClient,newId:randomUUID,process:{env:{
 JOBLY_ANDROID_OFFER_QA:'enabled',NEXT_PUBLIC_SUPABASE_URL:'https://ofqqrryamslxoqkklraw.supabase.co',VERCEL_ENV:'preview'}},

 enforceApiRateLimit,isTestUnlimited:()=>false,getActivePlanCode:async()=>'TEST',
 getEntitlements:()=>({applicationsPerWeek:1}),getAuthUser
};
const post=Function(...Object.keys(bindings),load('supabase/functions/_shared/job-freshness.ts')+'\n'+load(route,start)+'\nreturn POST;')(...Object.values(bindings));
async function run(bearer,body){
 return post(new NextRequest('http://127.0.0.1/api/jobs/'+offer,{method:'POST',headers:{
 'x-vercel-forwarded-for':'192.0.2.55','content-type':'application/json',authorization:'Bearer '+bearer},body:JSON.stringify(body)}),{params:Promise.resolve({id:offer})});
}
const common={source:'recruiter',owner};
assert.equal((await run(stranger,{...common,action:'prepare'})).status,401);
const prep=await (await run(token,{...common,action:'prepare'})).json();
assert.equal(prep.state,'READY');
assert.equal((await run(token,{...common,action:'apply',revision:prep.revision,version:prep.version,consent:false})).status,409);
assert.equal((await read(db.from('jobly_detail_views').select('*'))).length,0);
assert.equal((await read(db.from('Application').select('*'))).length,0);
console.log('No application without consent, no view on prepare, cross-account request refused');

if(mode==='cases'){
 const cases=readFileSync('scripts/release/scenarios/cases.inc.mjs','utf8');
 const ctx={...bindings,bindings,assert,readFileSync,load,users,db,read,offer,job,token,recruit,stranger,talent,third,recruiter,NextRequest,prep,run,common,pdf,randomUUID,Buffer};
 const scenario=compileFunction('return (async()=>{'+cases+'\n})();',Object.keys(ctx),{filename:'cases.inc.mjs'});
 await scenario(...Object.values(ctx));
 assert.equal((await read(db.from('UserDeviceSession').select('id'))).length,3);
 assert.ok((await read(db.from('JoblyRateLimitBucket').select('requestCount'))).some(x=>x.requestCount>10));
 await read(db.storage.from(bucket).remove([privatePath]));
 const obj=await db.storage.from(bucket).download(privatePath);
 assert.ok(obj.error && !obj.data);
 const receipt=await read(db.from('Application').select('id').single());
 const proof={action:'document',source:'recruiter',reference:receipt.id};
 assert.equal((await run(stranger,{...proof,owner:third.authUserId})).status,403);
 const doc=await run(recruit,{...proof,owner:recruiter.authUserId});
 assert.equal(doc.status,200);assert.ok(pdf.equals(Buffer.from(await doc.arrayBuffer())));
 console.log('Verified 14 scenarios with GoTrue, device sessions, SQL rate limits and private Storage. Exact PDF after removal of source restricted to owning recruiter.');
 process.exit(0);
}
const actions=[];
let reference;
async function finish(){
 const application=await read(db.from('Application').select('*').single());
 assert.equal(application.id,reference);
 assert.equal(application.recruiterJobId,offer);
 assert.equal(application.userId,talent.id);
 assert.equal(application.status,'SUBMITTED');
 assert.equal((await read(db.from('Notification').select('*').single())).userId,recruiter.id);
 const counts=await read(db.rpc('jobly_view_counts',{owner_id:recruiter.id}));
 assert.equal(counts.length,1);assert.equal(counts[0].views,1);
 assert.equal((await read(db.rpc('jobly_view_counts',{owner_id:third.id}))).length,0);
 const doc={source:'recruiter',reference,action:'document'};
 assert.equal((await run(stranger,{...doc,owner:third.authUserId})).status,403);
 const received=await run(recruit,{...doc,owner:recruiter.authUserId});
 assert.equal(received.status,200);assert.equal(received.headers.get('content-type'),'application/pdf');
 assert.ok(pdf.equals(Buffer.from(await received.arrayBuffer())));
 assert.deepEqual(actions,['prepare','render','apply','prepare','render']);
 console.log('Verified one qualified view, one application, same receipt on reopen, one notification and byte-identical PDF for owning recruiter only');
}
const server=createServer(async(req,res)=>{
 try{
  res.setHeader('Content-Type','application/json');
  if(req.method==='GET'&&req.url==='/session')return res.end(JSON.stringify({offer,owner,token}));
  if(req.method==='GET'&&req.url==='/result'){await finish();return res.end('{"ok":true}')}
  if(req.method!=='POST'||req.url!=='/jobs/'+offer||req.headers.authorization!=='Bearer '+token){res.writeHead(403);return res.end('{}')}
  let input='';for await(const chunk of req){input+=chunk;assert.ok(input.length<10000)}
  const body=JSON.parse(input);
  const r=await run(token,body), answer=await r.json();
  console.log('Android',body.action,r.status,answer.state);
  actions.push(body.action);
  if(body.action==='apply')reference=answer.reference;
  if(body.action==='prepare'&&reference){assert.equal(answer.reference,reference);assert.equal(answer.state,'RECEIVED')}
  res.writeHead(r.status);res.end(JSON.stringify(answer));
 }catch(e){console.error(e.name,e.code||"request failed");res.writeHead(500);res.end('{}')}
});
server.listen(18777,'127.0.0.1',()=>console.log('Jobly local bridge ready'));

