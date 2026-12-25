// The publication fixture supplies the real collection/single routes, GoTrue and Storage.
import {createServer as httpsServer} from 'node:https';
await read(db.from('User').update({country:'cm'}).eq('id',recruiter.id).select('id').single());
await read(db.from('RecruiterProfile').insert({id:randomUUID(),userId:recruiter.id,companyName:'Atelier QA'}).select('id').single());
assert.equal(await f.getActivePlanCode(db,recruiter.id,'RECRUITER'),'FREE');
assert.equal((await read(db.from('RecruiterJob').select('id'))).length,0);
const inbox=handlers('app/api/recruiter/applications/route.ts','export async function GET','GET');
const tls=process.env.RUNNER_TEMP;
const ticket=randomUUID();
let used=false;
const mutations=[], foreign=[], visitorActions=[];
let reads=0,lists=0,passive=0;
const server=httpsServer({key:readFileSync(tls+'/wire.key'),cert:readFileSync(tls+'/wire.pem')},async(req,res)=>{
 const url=req.url, method=req.method;
 res.setHeader('Cache-Control','no-store');
 const json=(value,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(value))};
 try{
  if(url==='/ready')return json({ok:true});
  if(url==='/api/qa/context' && method==='GET' && !used)return json({ticket,token,owner,stranger});
  if(url==='/result'){
   const row=await read(db.from('RecruiterJob').select('*').single());
   assert.equal(row.id,offer);
   assert.equal(row.recruiterUserId,recruiter.id);
   assert.equal(row.title,'Mission design QA');
   assert.equal(row.description,'Maquette de recette');
   assert.equal(row.countryCode,'CM');
   assert.equal(row.companyName,'Atelier QA');
   assert.equal(row.status,'closed');
   assert.equal(row.distributionScope,'LOCAL');
   assert.deepEqual(row.applicationProfile,{channel:'JOBLY',adapterKey:'JOBLY_ATS_CV_ONLY'});
   assert.equal(row.applicationReady,true);
   assert.deepEqual(mutations,['draft','edit','published','closed','published','closed']);
   assert.deepEqual(foreign,['GET','PATCH']);
   assert.deepEqual(visitorActions,['prepare','render','prepare']);
   assert.ok(reads>=8 && lists>=8 && passive>=7);
   assert.equal((await read(db.from('Application').select('id'))).length,0);
   assert.equal((await read(db.from('UserDeviceSession').select('id'))).length,3);
   const counts=await read(db.rpc('jobly_view_counts',{owner_id:recruiter.id}));
   assert.equal(counts.length,1);
   assert.equal(counts[0].offer_id,offer);
   assert.equal(counts[0].views,1);
   console.log('PASS J101 draft, J100 edit, cancellation, publication, closing and reopening, J102 one view retained across reloads');
   return json({ok:true,mutations,foreign,reads,lists,passive,views:1,applications:0,status:row.status});
  }
  let raw='';for await(const part of req){raw+=part;assert.ok(raw.length<8192)}
  const body=raw?JSON.parse(raw):undefined;
  // Exchange a random one-use ticket for the existing disposable GoTrue session.
  // The real username authentication endpoint is intentionally outside this test.
  if(url==='/api/auth/username/login' && method==='POST'){
   assert.ok(!used && body.username==='fixture' && body.password===ticket);
   used=true;return json({access_token:recruit});
  }
  const auth=req.headers.authorization;
  assert.ok(auth?.startsWith('Bearer '));
  const bearer=auth.slice(7);
  const headers={authorization:auth,'content-type':'application/json'};
  if(url==='/api/recruiter/jobs'){
   assert.equal(req.headers['x-jobly-android-metrics'],'1');
   headers['x-jobly-android-metrics']='1';
  }
  const request=new NextRequest('https://127.0.0.1:18777'+url,{method,headers,body:raw||undefined});
  if(url==='/api/me' && method==='GET'){
   const found=await getAuthUser(request);
   assert.ok(found?.id===recruiter.authUserId && bearer===recruit);
   return json({user:{authUserId:found.id,role:recruiter.role}});
  }
  let response, label;
  if(url==='/api/recruiter/jobs' && ['POST','GET'].includes(method)){
   assert.ok(bearer===recruit);
   label='collection';
   if(method==='POST'){
    assert.ok(!offer && body.status==='draft' && body.joblyCvOnly===true);
    assert.ok(!Object.hasOwn(body,'countryCode') && !Object.hasOwn(body,'companyName'));
   }
   response=await collection[method](request);
   if(method==='POST' && response.status===201){
    offer=(await response.clone().json()).job.id;
    mutations.push('draft');
   }else if(method==='GET' && response.status===200)lists++;
  }else if(offer && url==='/api/recruiter/jobs/'+offer && ['GET','PATCH'].includes(method)){
   assert.ok(bearer===recruit||bearer===stranger);
   label='owned detail';
   response=await single[method](request,{params:Promise.resolve({id:offer})});
   if(bearer===stranger){assert.equal(response.status,404);foreign.push(method)}
   else if(response.status===200){
    if(method==='GET')reads++;
    else{
     assert.ok(!Object.hasOwn(body,'joblyCvOnly'));
     mutations.push(body.status??'edit');
    }
   }
  }else if(url==='/api/recruiter/applications?markViewed=0' && method==='GET'){
   label='passive inbox';response=await inbox.GET(request);
   if(response.status===200)passive++;
  }else if(offer && url==='/api/jobs/'+offer && method==='POST'){
   assert.ok(bearer===token && ['prepare','render'].includes(body.action));
   visitorActions.push(body.action);
   label='one qualified view';
   response=await run(bearer,body);
  }else return json({},404);
  const bytes=Buffer.from(await response.arrayBuffer());
  console.log(method,label,response.status);
  res.writeHead(response.status,{'Content-Type':'application/json','Content-Length':bytes.length});
  res.end(bytes);
 }catch(e){
  console.error('PublicationError',e.code||e.name,e.stack?.split('\n').filter(l=>l.startsWith('    at ')&&l.includes('wire.mjs:')).slice(0,2));
  json({},500);
 }
});
server.listen(18777,'127.0.0.1',()=>console.log('Private HTTPS publication ready'));
