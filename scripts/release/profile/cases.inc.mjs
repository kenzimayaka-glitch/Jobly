// Synthetic swatches only. A fresh GoTrue login is used for each owner readback.
import sharp from 'sharp';
const api=routeModule('@/app/api/auth/profile-photo/route');
const bucket='profile-photos-private';
await read(db.storage.createBucket(bucket,{public:false,allowedMimeTypes:['image/jpeg','image/png','image/webp']}));
const fresh=()=>client(keys.API_URL,keys.ANON_KEY);
async function account(){
 const credentials={email:'ci-'+randomUUID()+'@example.com',password:randomUUID()+'Ab1!'};
 const {user}=await read(db.auth.admin.createUser({...credentials,email_confirm:true}));
 const profile={id:randomUUID(),authUserId:user.id,email:credentials.email};
 await read(db.from('User').insert(profile).select('id').single());
 const login=async()=>(await read(fresh().auth.signInWithPassword(credentials))).session.access_token;
 return {id:profile.id,uid:user.id,login,token:await login()};
}
const owner=await account(),other=await account();
async function invoke(method,token,expected=200,body,query=''){
 const headers=new Headers();
 if(token)headers.set('authorization','Bearer '+token);
 if(typeof body==='string')headers.set('content-type','application/json');
 const r=await api[method](new NextRequest('http://127.0.0.1/api/auth/profile-photo'+query,{headers,method,body}));
 assert.equal(r.status,expected,method+' HTTP '+r.status+' instead of '+expected);
 assert.match(r.headers.get('cache-control'),/no-store/);
 return r;
}
async function upload(color){
 const bytes=await sharp({create:{width:220,height:220,channels:3,background:color}}).withExif({IFD0:{Artist:'Runner'}}).jpeg().toBuffer();
 assert.ok((await sharp(bytes).metadata()).exif);
 const form=new FormData();
 form.set('photo',new File([bytes],'portrait.jpg',{type:'image/jpeg'}));
 const data=await (await invoke('POST',owner.token,200,form)).json();
 assert.ok(data.ok&&data.hasPhoto&&data.visibility==='PRIVATE'&&!data.legacy);
 const row=await read(db.from('User').select('*').eq('id',owner.id).single());
 assert.ok(!row.profilePhotoConsentAt&&!row.profilePhotoUrl&&row.profilePhotoStoragePath.startsWith(owner.uid+'/'));
 return row.profilePhotoStoragePath;
}
const publicRead=status=>invoke('GET',null,status,undefined,'?userId='+owner.id);
const patch=(token,visibility,consent,status)=>invoke('PATCH',token,status,JSON.stringify({visibility,consent}));
await invoke('GET',null,401);
const path=await upload('#187C48');
await publicRead(404);
const denied=await fresh().storage.from(bucket).download(path);
assert.ok(denied.error&&!denied.data);
const second=await owner.login();
assert.ok(second&&second!==owner.token);
owner.token=second;
const view=await (await invoke('GET',second)).json();
assert.ok(view.hasPhoto&&view.visibility==='PRIVATE');
assert.equal(new URL(view.url).origin,keys.API_URL);
const image=await fetch(view.url,{redirect:'error'});
assert.equal(image.status,200);
const normalized=Buffer.from(await image.arrayBuffer());
assert.ok(!(await sharp(normalized).metadata()).exif);
console.log('PASS private upload, metadata removal, re-login and signed owner read');
assert.equal((await (await invoke('GET',other.token)).json()).hasPhoto,false);
await patch(other.token,'PUBLIC',true,409);
await patch(second,'PUBLIC',false,400);
await publicRead(404);
console.log('PASS other account isolation and no publication without explicit consent');
await patch(second,'PUBLIC',true,200);
const pub=await publicRead(200);
assert.ok(normalized.equals(Buffer.from(await pub.arrayBuffer())));
await patch(second,'PRIVATE',false,200);
await publicRead(404);
console.log('PASS explicit opt-in followed by revocation');
await patch(second,'PUBLIC',true,200);
const replaced=await upload('#2464AA');
assert.notEqual(replaced,path);
await publicRead(404);
console.log('PASS replacing a previously shared picture restores privacy');
