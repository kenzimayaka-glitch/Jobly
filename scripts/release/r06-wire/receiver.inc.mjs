// The only inputs are two orders created on this runner and the emulator's SMS broadcast flow.
import {createServer} from 'node:https';
const orders=[];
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
const tmp=process.env.RUNNER_TEMP;
let failed=false;
createServer({key:readFileSync(tmp+'/wire.key'),cert:readFileSync(tmp+'/wire.pem')},async(req,res)=>{
 const reply=(data,code=200)=>{res.writeHead(code,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(data))};
 try{
  if(req.url==='/ready')return reply({ok:true});
  if(req.url==='/api/qa/devices')return reply({devices:orders.map(o=>o.device)});
  if(req.url==='/inbound')return reply(orders.map(o=>[o.device.sender,o.message]));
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
   console.log('PASS two internal refunds, initial entitlements restored');
   return reply({ok:true});
  }
  if(req.method!=='POST'||req.url!=='/api/payments/sms/ingest')return reply({},404);
  const row=orders.find(o=>o.device.id===req.headers['x-jobly-sms-device']);
  assert.ok(row && req.headers.authorization==='Bearer '+row.device.token);
  let raw='';for await(const chunk of req){raw+=chunk;assert.ok(raw.length<8192)}
  const body=JSON.parse(raw);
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
