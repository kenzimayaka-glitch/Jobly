// The temporary API binds only to loopback. No fixture handler enters the deployed app.
import {createServer as httpsServer} from 'node:https';
import {createHash} from 'node:crypto';
const loadGet=(path,marker,api=adminClient)=>{
 const s=readFileSync(path,"utf8"), offset=s.indexOf(marker);
 assert.ok(offset>0);
 const f={...bindings,adminClient:api,ensureUser:async(_db,auth)=>users.find(u=>u.authUserId===auth.id)};
 return Function(...Object.keys(f),load(path,offset)+"\nreturn GET;")(...Object.values(f));
};
const listFile="app/api/recruiter/jobs/route.ts";
const list=loadGet(listFile,"async function authorizeRecruiterWorkspace");
const inbox=loadGet("app/api/recruiter/applications/route.ts","export async function GET");

const noMetrics=loadGet(listFile,"async function authorizeRecruiterWorkspace",()=>({...adminClient(),rpc:async()=>({error:{message:"unavailable"}})}));
const modify=async payload=>read(db.from("RecruiterJob").update(payload).eq("id",offer).select("id").single());
const changeCv=async path=>read(db.from("User").update({cvOriginalStoragePath:path}).eq("id",talent.id).select("id").single());
let unavailable=false;
const changes={
 close:()=>modify({status:'closed'}),
 open:()=>modify({status:'published',applicationProfile:job.applicationProfile}),
 extra:()=>modify({applicationProfile:{...job.applicationProfile,required:'letter'}}),
 noCv:()=>changeCv(null),restoreCv:()=>changeCv(privatePath),
 noMetrics:async()=>{unavailable=true},metrics:async()=>{unavailable=false},
 ...Object.fromEntries(['GMAIL','EXTERNAL','WHATSAPP'].map(channel=>[channel,()=>modify({applicationProfile:{channel}})]))
};
const folder=process.env.RUNNER_TEMP;
const counts=new Map();
const server=httpsServer({key:readFileSync(folder+'/wire.key'),cert:readFileSync(folder+'/wire.pem')},async(req,res)=>{
 const url=req.url;
 res.setHeader('Cache-Control','no-store');
 const json=(value,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(value))};
 const report=async response=>{
  const bytes=Buffer.from(await response.arrayBuffer());
  counts.set(url,(counts.get(url)||0)+1);
  console.log(req.method,url.startsWith('/api/jobs/')?'offer':url,response.status);
  res.writeHead(response.status,{'Content-Type':response.headers.get('content-type'),'Content-Length':bytes.length});
  res.end(bytes);
 };
 try{
  if(url==='/ready')return json({ok:true});
  if(url==='/api/qa/context'&&req.method==='GET'){
   return json({offer,owner,token,recruit,stranger,recruiter:recruiter.authUserId,other:third.authUserId,sha:createHash('sha256').update(pdf).digest('hex')});
  }
  if(url==='/result'){
   const record=await read(db.from('Application').select('*').single());
   assert.equal(record.userId,talent.id);
   assert.equal(record.recruiterJobId,offer);
   assert.equal(record.status,'ACKNOWLEDGED');
   assert.equal((await read(db.rpc('jobly_view_counts',{owner_id:recruiter.id})))[0].views,1);
   assert.equal((await read(db.from('UserDeviceSession').select('id'))).length,3);
   const notices=await read(db.from('Notification').select('type'));
   for(const kind of ['NEW_APPLICATION','APPLICATION_VIEWED'])assert.equal(notices.filter(n=>n.type===kind).length,1);
   assert.equal((await read(db.from('RecruitmentApplicationState').select('currentState').single())).currentState,'SENT');
   assert.ok(counts.get('/api/jobs/'+offer)>=20&&counts.get('/api/recruiter/jobs')>=4);
   console.log('PASS one view, one receipt, one ATS record, two distinct notifications, three GoTrue device sessions');
   return json({ok:true});
  }
  const auth=req.headers.authorization;
  assert.ok(auth?.startsWith('Bearer '));
  const bearer=auth.slice(7);
  if(req.method==='GET' && ['/api/recruiter/jobs','/api/recruiter/applications?markViewed=0','/api/recruiter/applications?markViewed=1'].includes(url)){
   const jobs=url.endsWith('/jobs');
   if(jobs)assert.equal(req.headers['x-jobly-android-metrics'],'1');
   const handler=jobs?(unavailable?noMetrics:list):inbox;
   return await report(await handler(new NextRequest('https://127.0.0.1:18777'+url,{headers:{authorization:auth,'x-jobly-android-metrics':'1'}})));
  }
  if(req.method!=='POST')return json({},405);
  let raw='';for await(const part of req){raw+=part;assert.ok(raw.length<=8192)}
  const body=JSON.parse(raw);
  if(url==='/api/qa/change' && bearer===token && Object.hasOwn(changes,body.state)){
   await changes[body.state]();return json({ok:true});
  }
  if(url==='/api/jobs/'+offer)return await report(await run(bearer,body));
  json({},404);
 }catch(e){console.error(e.name,e.code||'request failed',e.stack?.split('\n').filter(l=>l.startsWith('    at ')&&l.includes('wire.mjs:')).slice(0,2));json({},500)}
});
server.listen(18777,'127.0.0.1',()=>console.log('Private HTTPS ready'));
