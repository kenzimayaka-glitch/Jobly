let beforePatch=null;
const api=routeModule('@/app/api/talent/cv/original/route');
const pdf=Buffer.from(readFileSync('supabase/JOBLY-E2E-ANDROID-OFFERS-TEST.sql','utf8').match(/cv_pdf constant text:='([^']+)'/)[1],'base64');
assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
const nextPdf=Buffer.concat([pdf,Buffer.from('\n')]);
const fresh=()=>client(keys.API_URL,keys.ANON_KEY);
async function account(){
 const credentials={email:'ci-'+randomUUID()+'@example.com',password:randomUUID()+'Ab1!'};
 const {user}=await read(db.auth.admin.createUser({...credentials,email_confirm:true}));
 const profile={id:randomUUID(),authUserId:user.id,email:credentials.email,username:"JB-Ci",firstName:"Noé"};
 await read(db.from('User').insert(profile).select('id').single());
 const login=async()=>(await read(fresh().auth.signInWithPassword(credentials))).session.access_token;
 return {id:profile.id,uid:user.id,login,token:await login()};
}
const owner=await account(),other=await account();
async function invoke(method,token,status,bytes){
 const headers=new Headers();
 if(token)headers.set('authorization','Bearer '+token);
 let body;
 if(bytes){
  body=new FormData();
  body.set('file',new File([bytes],'incoming.pdf',{type:'application/pdf'}));
  body.set('pages','1');
 }
 const r=await api[method](new NextRequest('http://127.0.0.1/api/talent/cv/original',{headers,method,body}));
 const result=await r.json();
 assert.equal(r.status,status,method+' returned '+r.status+' '+(result.error||''));
 if(status===200)assert.ok(result.ok);
 if(method==='GET'&&status===200)assert.match(r.headers.get('cache-control'),/no-store/);
 return result;
}
const upload=(bytes,status=200)=>invoke('POST',owner.token,status,bytes);
const files=async()=> (await read(db.storage.from(bucket).list(owner.uid))).map(f=>owner.uid+'/'+f.name);
async function expectCurrent(doc,bytes){
 const view=await invoke('GET',owner.token,200);
 assert.equal(view.expiresIn,60);
 assert.equal(view.fileName,doc.fileName);
 assert.equal(new URL(view.url).origin,keys.API_URL);
 const response=await fetch(view.url,{redirect:'error'});
 assert.equal(response.status,200);
 assert.ok(bytes.equals(Buffer.from(await response.arrayBuffer())));
 const row=await read(db.from('User').select('*').eq('id',owner.id).single());
 assert.equal(row.cvOriginalStoragePath,doc.storagePath);
 assert.equal(row.cvOriginalPageCount,1);
 assert.deepEqual(await files(),[doc.storagePath]);
}
await invoke('GET',null,401);
await invoke('DELETE',null,401);
await invoke('POST',null,401,pdf);
await invoke('GET',owner.token,404);
await upload(Buffer.from('image instead of a PDF'),415);
await upload(Buffer.alloc(3145729),413);
assert.deepEqual(await files(),[]);
console.log('PASS missing session, wrong header and oversized file rejected before storage');
const first=await upload(pdf);
assert.ok(first.storagePath.startsWith(owner.uid+'/'));
assert.match(first.fileName,/^CV_JB_Ci_Noe_[a-zA-Z]+_\d{4}\.pdf$/);
const token=await owner.login();
assert.notEqual(token,owner.token);
owner.token=token;
await expectCurrent(first,pdf);
console.log('PASS canonical name, distinct login, uncacheable 60-second URL and exact PDF bytes');
await invoke('GET',other.token,404);
await invoke('DELETE',other.token,200);
const denied=await fresh().storage.from(bucket).download(first.storagePath);
assert.ok(denied.error&&!denied.data);
await expectCurrent(first,pdf);
console.log('PASS isolated second profile and no anonymous access');
const second=await upload(nextPdf);
assert.notEqual(first.storagePath,second.storagePath);
await expectCurrent(second,nextPdf);
console.log('PASS replacement removed old PDF and returned new bytes');
let newer;
beforePatch=async()=>{newer=await upload(pdf)};
assert.equal((await upload(nextPdf,409)).error,'CV_CHANGED');
assert.ok(newer&&!beforePatch);
await expectCurrent(newer,pdf);
console.log('PASS stale upload discarded, intervening replacement stays available alone');
beforePatch=async()=>{newer=await upload(nextPdf)};
assert.equal((await invoke('DELETE',owner.token,409)).error,'CV_CHANGED');
assert.equal(beforePatch,null);
await expectCurrent(newer,nextPdf);
console.log('PASS late delete cannot clear intervening upload');
await invoke('DELETE',owner.token,200);
await invoke('GET',owner.token,404);
assert.deepEqual(await files(),[]);
await invoke('DELETE',owner.token,200);
console.log('PASS confirmed deletion, empty bucket and idempotent retry');
