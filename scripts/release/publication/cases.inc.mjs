const adminClient=()=>({from:db.from.bind(db),rpc:db.rpc.bind(db),storage:db.storage});
const load=(path,start=0)=>stripTypeScriptTypes(readFileSync(path,'utf8').slice(start)).replaceAll(/\bexport /g,'');
const route='app/api/jobs/[id]/route.ts';
const start=readFileSync(route,'utf8').indexOf('export async function POST');
assert.ok(start>0);
let offer;
const bindings={NextResponse,adminClient,newId:randomUUID,process:{env:{
 JOBLY_ANDROID_OFFER_QA:'enabled',NEXT_PUBLIC_SUPABASE_URL:'https://ofqqrryamslxoqkklraw.supabase.co',VERCEL_ENV:'preview'}},

 enforceApiRateLimit,...routeModule("@/lib/entitlements"),...routeModule("@/lib/billingCatalog"),getAuthUser
};
const post=Function(...Object.keys(bindings),load('supabase/functions/_shared/job-freshness.ts')+'\n'+load(route,start)+'\nreturn POST;')(...Object.values(bindings));
async function run(bearer,body){
 return post(new NextRequest('http://127.0.0.1/api/jobs/'+offer,{method:'POST',headers:{
 'x-vercel-forwarded-for':'192.0.2.55','content-type':'application/json',authorization:'Bearer '+bearer},body:JSON.stringify(body)}),{params:Promise.resolve({id:offer})});
}
const owner=talent.authUserId;
const f={...bindings,...routeModule('@/lib/server-auth'),...routeModule('@/lib/recruiterMarket')};
function handlers(path,marker,names){
 const offset=readFileSync(path,'utf8').indexOf(marker);
 assert.ok(offset>0);
 return Function(...Object.keys(f),load(path,offset)+'\nreturn {'+names+'};')(...Object.values(f));
}
const collection=handlers('app/api/recruiter/jobs/route.ts','async function authorizeRecruiterWorkspace','POST,GET');
const single=handlers('app/api/recruiter/jobs/[id]/route.ts','async function loadOwnedJob','PATCH,GET,DELETE');
async function send(route,method,auth,status,body){
 const r=await route[method](new NextRequest('https://jobly.test/api/recruiter/jobs'+(route===single?'/'+offer:''),{
  method,headers:{'content-type':'application/json','x-jobly-android-metrics':'1',authorization:'Bearer '+auth},
  body:body===undefined?undefined:JSON.stringify(body)
 }),{params:Promise.resolve({id:offer})});
 assert.equal(r.status,status,method+' HTTP '+r.status+' expected '+status);
 return r.json();
}
const draft={title:'Mission en recette',description:'Données fictives',companyName:'Atelier QA',
 location:'Douala',countryCode:'cm',joblyCvOnly:true,status:'draft'};
const me=async()=> (await send(single,'GET',recruit,200)).job;
const edit=async (payload,status=200)=>send(single,'PATCH',recruit,status,payload);
async function candidate(body,state,status=200){
 const r=await run(token,{source:'recruiter',owner,...body});
 assert.equal(r.status,status);
 const data=await r.json();
 assert.equal(data.state,state);
 return data;
}
const views=async()=> (await send(collection,'GET',recruit,200)).jobs.find(x=>x.id===offer).views;
assert.equal(await f.getActivePlanCode(db,recruiter.id,'RECRUITER'),'FREE');
assert.equal(await f.getActivePlanCode(db,talent.id,'TALENT'),'FREE');
await send(collection,'POST',token,403,draft);
await send(collection,'POST',recruit,400,{...draft,channel:'EXTERNAL'});
await send(collection,'POST',recruit,403,{...draft,status:'published',countryCode:''});
const saved=await send(collection,'POST',recruit,201,draft);
offer=saved.job.id;
const first=await me();
assert.equal(first.status,'draft');
assert.equal(first.countryCode,'CM');
assert.deepEqual(first.applicationProfile,{channel:'JOBLY',adapterKey:'JOBLY_ATS_CV_ONLY'});
await candidate({action:'prepare'},'CLOSED',410);
console.log('PASS recruiter-only direct draft, incompatible channels and missing market refused, draft hidden from applicants');
await send(single,'GET',stranger,404);
await send(single,'PATCH',stranger,404,{status:'published'});
await send(single,'DELETE',stranger,404);
await edit({status:'published',distributionScope:'AFRICA'},403);
await edit({status:'published',distributionScope:'COUNTRIES',targetCountryCodes:['CM','GA']},403);
assert.equal((await me()).status,'draft');
assert.equal((await send(collection,'GET',stranger,200)).jobs.length,0);
console.log('PASS other recruiter cannot read, publish or delete draft, FREE cannot distribute across countries');
await edit({status:'published',title:'Mission locale'});
assert.equal((await me()).title,'Mission locale');
const old=await candidate({action:'prepare'},'READY');
assert.equal(await views(),0);
await edit({description:'Conditions révisées'});
await candidate({action:'apply',revision:old.revision,version:old.version,consent:true},'STALE',409);
assert.equal((await read(db.from('Application').select('id'))).length,0);
console.log('PASS published Jobly offer can be prepared, stale consent rejected after edit');
const current=await candidate({action:'prepare'},'READY');
await candidate({action:'render',revision:current.revision,rendered:true},'RECORDED');
assert.equal(await views(),1);
await edit({status:'closed'});
assert.equal((await me()).status,'closed');
await candidate({action:'apply',revision:current.revision,version:current.version,consent:true},'CLOSED',410);
assert.equal((await read(db.from('Application').select('id'))).length,0);
console.log('PASS one qualified view, closed offer blocks a previously prepared application');
await edit({status:'published'});
const fresh=await candidate({action:'prepare'},'READY');
const receipt=await candidate({action:'apply',revision:fresh.revision,version:fresh.version,consent:true},'RECEIVED');
await edit({status:'closed'});
assert.equal((await candidate({action:'prepare'},'RECEIVED')).reference,receipt.reference);
assert.equal((await read(db.from('Application').select('id').single())).id,receipt.reference);
assert.equal(await views(),1);
console.log('PASS reopening, application with actual FREE entitlement, one receipt retained after closing');
