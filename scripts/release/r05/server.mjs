// Only PostgREST, PostgreSQL and the Jobly route are under test here.
// The Android fixture uses disposable identities, a synthetic Storage PDF and a 1/week quota.
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {createClient} from '@supabase/supabase-js';
import {NextRequest,NextResponse} from 'next/server.js';
if(process.env.GITHUB_ACTIONS!=='true'||process.env.RUNNER_ENVIRONMENT!=='github-hosted') throw Error('Requires a GitHub runner');
const db=createClient('http://127.0.0.1:18778','isolated',{auth:{persistSession:false,autoRefreshToken:false},
 global:{fetch:async (url,init)=>{
    const r=new Request(url,init),u=new URL(r.url);
    assert.equal(u.origin,'http://127.0.0.1:18778');
    assert.ok(u.pathname.startsWith('/rest/v1/'));
    const h=new Headers(r.headers);
    h.delete('authorization'); h.delete('apikey');
    const resp=await fetch(u.origin+u.pathname.slice(8)+u.search,{method:r.method,headers:h,body:r.body?await r.arrayBuffer():undefined,redirect:'error'});
    if(!resp.ok && resp.status!==406)console.info('PostgREST',resp.status, (await resp.clone().json().catch(()=>({}))).code);
    return resp;
 }}});
async function read(q){
 const {data,error}=await q;
 if(error)throw Error('PostgREST '+error.code+' '+error.message);
 assert.ok(data);
 return data;
}
const job=await read(db.from('RecruiterJob').select('*').single());
const users=await read(db.from('User').select('*'));
const talent=users.find(u=>u.role==='TALENT'), recruiter=users.find(u=>u.id===job.recruiterUserId);
const third=users.find(u=>u.role==='RECRUITER' && u!==recruiter);
const offer=job.id, owner=talent.authUserId, token=randomUUID(), recruit=randomUUID(), stranger=randomUUID();
const identities=new Map([[token,owner],[recruit,recruiter.authUserId],[stranger,third.authUserId]]);
const pdf=Buffer.from(readFileSync('supabase/JOBLY-E2E-ANDROID-OFFERS-TEST.sql','utf8').match(/cv_pdf constant text:='([^']+)'/)[1],'base64');
assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
const adminClient=()=>({
 from:db.from.bind(db),rpc:db.rpc.bind(db),
 storage:{getBucket:async name=>{assert.equal(name,'talent-cvs');return {data:{public:false}};},
  from:name=>({download:async path=>{
   assert.equal(name,'talent-cvs');assert.equal(path,talent.cvOriginalStoragePath);
   return {data:new Blob([pdf],{type:'application/pdf'})};
  }})}
});
const load=(path,start=0)=>stripTypeScriptTypes(readFileSync(path,'utf8').slice(start)).replaceAll(/\bexport /g,'');
const route='app/api/jobs/[id]/route.ts';
const start=readFileSync(route,'utf8').indexOf('export async function POST');
assert.ok(start>0);
const bindings={NextResponse,adminClient,newId:randomUUID,process:{env:{
 JOBLY_ANDROID_OFFER_QA:'enabled',NEXT_PUBLIC_SUPABASE_URL:'https://ofqqrryamslxoqkklraw.supabase.co',VERCEL_ENV:'preview'}},
 enforceApiRateLimit:async()=>null,isTestUnlimited:()=>false,getActivePlanCode:async()=>'TEST',
 getEntitlements:()=>({applicationsPerWeek:1}),
 getAuthUser:async r=>{const id=identities.get(r.headers.get('authorization')?.slice(7));return id?{id}:null}
};
const post=Function(...Object.keys(bindings),load('supabase/functions/_shared/job-freshness.ts')+'\n'+load(route,start)+'\nreturn POST;')(...Object.values(bindings));
async function run(bearer,body){
 return post(new NextRequest('http://127.0.0.1/api/jobs/'+offer,{method:'POST',headers:{
 'content-type':'application/json',authorization:'Bearer '+bearer},body:JSON.stringify(body)}),{params:Promise.resolve({id:offer})});
}
const common={source:'recruiter',owner};
assert.equal((await run(stranger,{...common,action:'prepare'})).status,401);
const prep=await (await run(token,{...common,action:'prepare'})).json();
assert.equal(prep.state,'READY');
assert.equal((await run(token,{...common,action:'apply',revision:prep.revision,version:prep.version,consent:false})).status,409);
assert.equal((await read(db.from('jobly_detail_views').select('*'))).length,0);
assert.equal((await read(db.from('Application').select('*'))).length,0);
console.log('No application without consent, no view on prepare, cross-account request refused');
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
 }catch(e){console.error(e.name,e.message.slice(0,200));res.writeHead(500);res.end('{}')}
});
server.listen(18777,'127.0.0.1',()=>console.log('Jobly local bridge ready'));
