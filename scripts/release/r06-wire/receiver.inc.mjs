// Authentication is synthetic. Real ADMIN routes, pairing, payments and audit on an isolated database.
import {createServer} from 'node:https';
const actor={id:'admin_'+randomUUID(),role:"ADMIN"};
const auth={id:randomUUID()};
const sessions=new Set();
const serverAuth=adapters.get(resolve('lib/server-auth.ts'));
const ensure=serverAuth.ensureUser;
serverAuth.ensureUser=async(client,identity)=>identity===auth?actor:ensure(client,identity);
users.set(auth.id,auth);
await query(db.from('User').insert(actor));
await query(db.from('AdminIdentity').insert({ownerUserId:actor.id,authUserId:auth.id,active:true}));
for(const table of ['PaymentSmsProviderConfig','PaymentSmsDevice','CEOAuditLog']){
 assert.equal((await query(db.from(table).select('*').limit(1))).length,0);
}

async function readBody(req){
 let raw='';for await(const chunk of req){raw+=chunk;assert.ok(raw.length<8192)}
 return JSON.parse(raw);
}
let loads=0, shown=false;
async function management(req,reply) {
 const url=new URL(req.url,'https://ci.invalid');
 if(req.method==='POST'&&url.pathname==='/api/auth/username/login'){
  const login=await readBody(req);
  assert.ok(login.username==='fixture'&&login.password==='local');
  const session=randomUUID();
  sessions.add('Bearer '+session);
  return reply({access_token:session});
 }
 if(!sessions.has(req.headers.authorization))return reply({},401);
 if(req.method==='GET'&&url.pathname==='/api/me')return reply({user:{role:actor.role,authUserId:auth.id}});
 const match=url.pathname.match(/^\/api\/payments\/sms\/devices\/([0-9a-f-]{36})$/);
 const adminRoute=match?'devices/[id]':url.pathname==='/api/payments/sms/devices'?'devices':
   url.pathname==='/api/payments/sms/config'?'config':null;
 if(!adminRoute||!(match?req.method==='DELETE':['GET','POST'].includes(req.method)))return reply({},404);
 const handler=moduleFor('app/api/payments/sms/'+adminRoute+'/route.ts')[req.method];
 const input=new next.NextRequest(url.toString(),{
  method:req.method,headers:{'content-type':'application/json','x-ci-identity':auth.id},
  ...(req.method==='POST'?{body:JSON.stringify(await readBody(req))}:{})
 });
 const output=await handler(input,{params:Promise.resolve({id:match?.[1]})});
 const data=await output.json();
 if(!output.ok)throw new Error('ADMIN route failed');
 if(req.method==='GET'){
  assert.ok(!JSON.stringify(data).includes('tokenHash')&&!JSON.stringify(data).includes('deviceToken'));
  if(adminRoute==='config'){
   loads++;
   assert.ok(!data.configs.some(row=>Object.hasOwn(row,'merchantCode')));
  }else if(data.devices?.length===2)shown=true;
 }
 if(req.method==='POST'&&adminRoute==='devices'){
  assert.equal(output.status,201);
  assert.ok(typeof data.deviceToken==='string'&&data.deviceToken.length===43);
  const d=data.device;
  assert.ok(!devices.has(d.provider)&&d.senderIds.length===1&&d.status==='ACTIVE');
  devices.set(d.provider,{id:d.id,sender:d.senderIds[0]});
 }
 return reply(data,output.status);
}

const orders=[];
let refunded=false;
async function prepareCheckouts(){
 assert.equal(orders.length,0);
 assert.equal(devices.size,2);
 assert.ok(shown&&loads>=2);
 const configs=await query(db.from('PaymentSmsProviderConfig').select('provider,merchantAccount,isActive,updatedByUserId'));
 assert.equal(configs.length,2);
 assert.ok(configs.every(row=>row.isActive&&row.merchantAccount===(row.provider==='SMS_MTN'?merchant:'237000000003')&&row.updatedByUserId===actor.id));
 console.log('PASS empty database to two active SMS configurations and Android registrations');
for (const [provider,role,reference] of [['SMS_MTN','TALENT','98111111131'],['SMS_ORANGE','RECRUITER','MP260101.0003.TEST3']]) {
 const device=devices.get(provider);
 const user={id:randomUUID(),role};
 users.set(user.id,user);
 await query(db.from("User").insert(user));
 const checkout={user,body:{plan:"PREMIUM",interval:"MONTHLY",provider,productType:role,phone:payer},
  headers:{"idempotency-key":randomUUID()},status:201};
 const order=await call('subscription',checkout);
 assert.equal(order.payment.status,'PENDING');
 assert.equal(order.entitlementGranted,false);
 assert.equal((await call('subscription',{user})).entitlements.plan,'FREE');
 const {id,amount}=order.payment;
 orders.push({device,user,id,reference,provider,message:merchantMessage(provider,amount,reference,false),tries:0,matched:false});
}
}
async function completed(){
 assert.ok(refunded && !failed && sessions.size===2);
 const records=await query(db.from('PaymentSmsDevice').select('id,provider,status,revokedAt,createdByUserId'));
 assert.equal(records.length,2);
 assert.ok(records.every(d=>d.status==='REVOKED' && d.revokedAt && d.createdByUserId===actor.id && devices.get(d.provider)?.id===d.id));
 const audit=await query(db.from('CEOAuditLog').select('adminUserId,action,endpoint'));
 assert.ok(audit.every(row=>row.adminUserId===actor.id));
 assert.equal(audit.length,6);
 for(const action of ['PAYMENT_SMS_PROVIDER_CONFIG_UPDATED','PAYMENT_SMS_DEVICE_PROVISIONED','PAYMENT_SMS_DEVICE_REVOKED']){
  assert.equal(audit.filter(row=>row.action===action).length,2);
 }
 console.log('PASS six ADMIN audit records, two independent revocations, no active device');
 return {ok:true};
}
const tmp=process.env.RUNNER_TEMP;
let failed=false;
createServer({key:readFileSync(tmp+'/wire.key'),cert:readFileSync(tmp+'/wire.pem')},async(req,res)=>{
 const reply=(data,code=200)=>{res.writeHead(code,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(data))};
 try{
  if(req.url==='/ready')return reply({ok:true});
  if(req.url==='/inbound'){await prepareCheckouts();return reply(orders.map(o=>[o.device.sender,o.message]));}
  if(req.url==='/complete')return reply(await completed());
  if(req.url.startsWith('/api/')&&req.url!=='/api/payments/sms/ingest')return await management(req,reply);
  if(req.url==='/progress')return reply({failed,tries:orders.map(o=>o.tries),matches:orders.map(o=>o.matched)});
  if(req.url==='/result'){
   assert.ok(!failed && orders.every(o=>o.matched));
   assert.deepEqual(orders.map(o=>o.tries),[2,1]);
   assert.equal(reviews,2);
   for(const {user,id,reference,provider,message} of orders){
    const receipt=await query(db.from("PaymentSmsReceipt").select("*").eq("matchedPaymentId",id).single());
    assert.equal(receipt.processingStatus,'MATCHED');
    assert.equal(receipt.transactionId,reference);
    assert.equal(receipt.provider,provider);
    assert.ok(!JSON.stringify(receipt).includes(message));
    assert.equal((await call('subscription',{user})).entitlements.plan,'PREMIUM');
    const proof=await call("payments/[id]/verify",{user,id,body:{}});
    assert.equal(proof.payment.status,'SUCCESSFUL');
    assert.equal(proof.idempotent,true);
    const history=await call('payments',{user});
    assert.ok(history.total===1 && history.payments[0].id===id && history.payments[0].paidAt);
    console.log('PASS '+provider+' receipt, unique history, matching order and entitlement');
   }
   assert.equal((await query(db.from('PaymentSmsReceipt').select('id'))).length,2);
   for(const {user,id} of orders){
    assert.equal((await query(db.rpc('jobly_record_refund',{p_payment_id:id}))).idempotent,false);
    assert.equal((await call('subscription',{user})).entitlements.plan,'FREE');
   }
   refunded=true;
   console.log('PASS two internal refunds, initial entitlements restored');
   return reply({ok:true});
  }
  if(req.method!=='POST'||req.url!=='/api/payments/sms/ingest')return reply({},404);
  const row=orders.find(o=>o.device.id===req.headers['x-jobly-sms-device']);
  assert.ok(row && /^Bearer [A-Za-z0-9_-]{43}$/.test(req.headers.authorization||''));
  const body=await readBody(req);
  assert.ok(body.senderId===row.device.sender && body.smsBody===row.message);
  row.tries++;
  console.log('STEP '+row.provider+' attempt '+row.tries);
  if(row.provider==='SMS_MTN'&&row.tries===1)return reply({error:'TEMPORARY'},503);
  const result=await call('payments/sms/ingest',{headers:{authorization:req.headers.authorization,'x-jobly-sms-device':row.device.id},body});
  assert.ok(result.processingStatus==='MATCHED'&&result.entitlementChanged);
  row.matched=true;
  return reply(result);
 }catch(e){
  failed=true;
  console.log('FAIL '+e.name+' '+(e.code||'')+' at '+(e.stack?.match(/receiver\.mjs:\d+/)?.[0]||'ingest'));
  return reply({},500);
 }
}).listen(18777,'127.0.0.1',()=>console.log('STEP private HTTPS ready'));
