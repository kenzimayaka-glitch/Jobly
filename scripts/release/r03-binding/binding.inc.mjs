// Appended to the fullstack loader only in this disposable job.
// User credentials, session, FID, database rows and request bodies must never reach logs.
console.info('R03_STAGE LOADER');
const device=routeModule('@/app/api/notifications/device/route');
const prefs=routeModule('@/app/api/notifications/preferences/route');
const {getAuthUser,getAuthSessionId}=routeModule('@/lib/server-auth');
const origin='http://127.0.0.1:18779';
const devices='/notifications/device',settings='/notifications/preferences';
async function createAccount(){
 const credentials={email:'r03-'+randomUUID()+'@example.com',password:randomUUID()+'Ab1!'};
 const {user}=await read(db.auth.admin.createUser({...credentials,email_confirm:true}));
 const uid=user.id, id=randomUUID();
 const sdk=client(keys.API_URL,keys.ANON_KEY);
 await read(db.from('User').insert({id,authUserId:uid,email:credentials.email,role:'TALENT'}).select('id').single());
 const {session}=await read(sdk.auth.signInWithPassword(credentials));
 assert.ok(session?.access_token && session.user.id===uid);
 return {id,uid,token:session.access_token,sdk};
}
console.info('R03_STAGE AUTH');
const owner=await createAccount(),other=await createAccount();
const methods=new Set(['GET '+settings,'PATCH '+settings,'POST '+devices,'DELETE '+devices]);
const operations=[];
let loggedIn=false,bound=false,revoked=false,finished=false;
function request(path,method,token,body){
 const headers=new Headers({'content-type':'application/json'});
 if(token)headers.set('authorization','Bearer '+token);
 return new NextRequest(origin+'/api'+path,{method,headers,body:body?JSON.stringify(body):undefined});
}
async function invoke(path,method,token,body,expected=200){
 assert.ok(methods.has(method+' '+path));
 const route=path===devices?device:prefs;
 const response=await route[method](request(path,method,token,body));
 assert.equal(response.status,expected);
 assert.match(response.headers.get('cache-control'),/no-store/);
 return response.json();
}
async function emptyQueue(){
 assert.equal((await read(db.from('JoblyPushDelivery').select('state'))).length,0);
 assert.equal((await read(db.from('Notification').select('id'))).length,0);
}
const rows=()=>read(db.from('JoblyNotificationDevice').select('fid,userId,sessionId'));
console.info('R03_STAGE PRIVATE_ROUTES');
for(const [path,method] of [[devices,'POST'],[devices,'DELETE'],[settings,'GET'],[settings,'PATCH']]){
 await invoke(path,method,null,method==='POST'||method==='PATCH'?{}:undefined,401);
}
console.info('R03_STAGE PATCH_REFUSED');
await invoke(settings,'PATCH',other.token,{push:'true'},400);
assert.equal((await invoke(settings,'GET',other.token)).preferences.push,false);
assert.equal((await rows()).length,0);
await emptyQueue();
console.info('R03_STAGE SERVER');
const server=createServer(async(req,res)=>{
 const reply=(body,status=200)=>{
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'private, no-store'});
  res.end(JSON.stringify(body));
 };
 try{
  const path=req.url,method=req.method,op=method+' '+path;
  if(req.headers.host!=='127.0.0.1:18779'||finished)return reply({},403);
  if(op==='GET /ready')return reply({ok:true});
  if(op==='POST /auth/username/login'&&!loggedIn&&!req.headers.authorization){
   loggedIn=true;
   return reply({access_token:owner.token});
  }
  if(op==='GET /result'){
   assert.ok(loggedIn && bound && revoked);
   assert.deepEqual(operations,[
     'GET '+settings,'PATCH '+settings,'PATCH '+settings,'GET '+settings,
     'POST '+devices,'DELETE '+devices,'PATCH '+settings,'GET '+settings
   ]);
   assert.equal((await rows()).length,0);
   await emptyQueue();
   const saved=await read(db.from('JoblyNotificationPreference').select('userId,settings').single());
   assert.ok(saved.userId===owner.id && saved.settings.push===false &&
     saved.settings.matching===false && saved.settings.events===true);
   for(const account of [owner,other]){
    const {error}=await account.sdk.auth.signOut({scope:'local'});
    assert.ok(!error);
   }
   finished=true;
   return reply({ok:true});
  }
  if(!loggedIn||req.headers.authorization!=='Bearer '+owner.token)return reply({},403);
  if(op==='GET /me'){
   const me=await getAuthUser(request(path,method,owner.token));
   assert.ok(me?.id===owner.uid);
   const user=await read(db.from('User').select('role,authUserId').eq('authUserId',me.id).single());
   return reply({user});
  }
  if(!methods.has(op))return reply({},404);
  let raw='';
  for await (const chunk of req){raw+=chunk;assert.ok(raw.length<1024)}
  const body=raw?JSON.parse(raw):undefined;
  console.info('R03_STAGE '+method+(path===devices?'_DEVICE':'_PREFERENCES'));
  const result=await invoke(path,method,owner.token,body);
  if(op==='POST '+devices){
   assert.ok(!bound && body.platform==='android' && result.ok===true);
   const checkOwner=async()=>{
    const records=await rows();
    assert.equal(records.length,1);
    const session=getAuthSessionId(request(path,method,owner.token,body));
    assert.ok(session && records[0].sessionId===session && records[0].userId===owner.id && records[0].fid===body.fid);
   };
   await checkOwner();
   console.info('R03_STAGE SECOND_ACCOUNT');
   const theirs=(await invoke(settings,'GET',other.token)).preferences;
   assert.ok(!theirs.push && theirs.matching && !theirs.events);
   await invoke(devices,'DELETE',other.token);
   await checkOwner();
   for(const sdk of [owner.sdk,other.sdk]){
    for(const table of ['JoblyNotificationDevice','JoblyNotificationPreference']){
     const readback=await sdk.from(table).select('userId');
     assert.ok(readback.error?.code==='42501'||(!readback.error && readback.data.length===0));
    }
   }
   bound=true;
  }
  if(op==='DELETE '+devices){
   assert.ok(result.ok===true && bound);
   assert.equal((await rows()).length,0);
   revoked=true;
  }
  await emptyQueue();
  operations.push(op);
  return reply(result);
 }catch{
  return reply({ok:false},500);
 }
});
server.listen(18779,'127.0.0.1');
