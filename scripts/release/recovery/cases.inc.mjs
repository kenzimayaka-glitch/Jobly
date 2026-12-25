async function recoveryEmail(req) {
 const link=new URL(req.url);
 assert.equal(link.origin,keys.API_URL);
 assert.equal(link.pathname,'/auth/v1/recover');
 const headers=new Headers(req.headers);
 for(const h of ['host','apikey','authorization','content-length'])headers.delete(h);
 return fetch('http://127.0.0.1:55880/recover'+link.search,{method:'POST',headers,body:await req.arrayBuffer(),redirect:'error',signal:AbortSignal.timeout(10000)});
}
environment.NEXT_PUBLIC_JOBLY_RECOVERY_CODE_ENABLED='true';
let rangeCalls=0;
async function offlineRange(endpoint){
 assert.ok(/^https:\/\/api\.pwnedpasswords\.com\/range\/[0-9A-F]{5}$/.test(endpoint));
 rangeCalls++;
 return new Response('0'.repeat(35)+':0\n');
}
const {getAuthUser}=routeModule('@/lib/server-auth');
const api=routeModule('@/app/api/auth/recovery/route');
const origin='http://127.0.0.1:3000';
const app='https://jobly.test';
const fresh=()=>client(keys.API_URL,keys.ANON_KEY);
async function create(){
 const email='jobly-'+randomUUID()+'@example.com',password=randomUUID()+'Ab1!';
 const {user}=await read(db.auth.admin.createUser({email,password,email_confirm:true}));
 const profile={id:randomUUID(),authUserId:user.id,email,username:'JB-'+randomUUID().slice(0,6)};
 await read(db.from('User').insert(profile).select('id').single());
 return {email,password,profile};
}
const mail=async path=>{
 const res=await fetch('http://127.0.0.1:54324/api/v1/'+path,{redirect:'error',signal:AbortSignal.timeout(3000)});
 assert.equal(res.status,200);
 return res.json();
};
async function inbox(subject,email){
 for(let i=0;i<30;i++){
  const hit=(await mail('messages')).messages.find(m=>m.To.some(v=>v.Address.toLowerCase()===email));
  if(hit){console.log(subject, "private recipient matched",hit.Subject===subject?"custom subject":"provider subject");return mail('message/'+encodeURIComponent(hit.ID));}
  await new Promise(ok=>setTimeout(ok,500));
 }
 throw Error('Test message not received by isolated Mailpit');
}
async function call(body,proof='',expected=[200]){
 const r=await api.POST(new NextRequest(app+'/api/auth/recovery',{method:'POST',headers:{
  'content-type':'application/json',origin:app,'x-vercel-forwarded-for':'192.0.2.87',
  ...(proof?{cookie:'jobly_recovery_v2='+proof}:{})
 },body:JSON.stringify(body)}));
 assert.ok(expected.includes(r.status),body.action+' HTTP '+r.status);
 assert.match(r.headers.get('cache-control'),/no-store/);
 const data=await r.json();
 assert.ok(!('access_token' in data||'refresh_token' in data));
 const cookie=r.cookies.get('jobly_recovery_v2');
 if(cookie?.value)assert.ok(cookie.httpOnly&&cookie.secure&&cookie.sameSite==='strict');
 return {data,proof:cookie?.value};
}
async function testReset(){
 const {email,password,profile}=await create();
 const login=async password=>read(fresh().auth.signInWithPassword({email,password}));
 const old=(await login(password)).session;
 const auth=async token=>getAuthUser(new NextRequest(origin+'/api/me',{headers:{authorization:'Bearer '+token}}));
 assert.ok((await auth(old.access_token))?.id===profile.authUserId);
 const challenge=await call({action:'request',mode:'password',email,identifier:profile.username});
 assert.ok(challenge.proof);
 const receipt=await inbox('JOBLY-RECOVERY',email);
 const code=(receipt.Text+' '+receipt.HTML).match(/JOBLY-OTP\s+(\d{6,10})/)?.[1];
 assert.ok(code);
 await call({action:'verify',code},'',[400]);
 const grant=await call({action:'verify',code},challenge.proof);
 assert.ok(grant.data.verified&&grant.proof);
 await call({action:'verify',code},challenge.proof,[400]);
 console.log('PASS real recovery code, same challenge required and OTP replay refused');
 const changed=randomUUID()+'Zb2!';
 const payload={action:'reset',password:changed,confirmation:changed};
 const reply=await call(payload,grant.proof);
 assert.ok(reply.data.changed&&reply.data.revocationConfirmed&&rangeCalls===1);
 await call(payload,grant.proof,[401,409]);
 assert.ok((await fresh().auth.signInWithPassword({email,password})).error);
 console.log('PASS password change, spent grant and previous password refused');
 assert.ok(!(await auth(old.access_token)));
 assert.ok((await fresh().auth.refreshSession({refresh_token:old.refresh_token})).error);
 const newer=(await login(changed)).session;
 assert.ok(newer.access_token!==old.access_token && (await auth(newer.access_token))?.id===profile.authUserId);
 console.log('PASS device and refresh sessions revoked, original identity retrieved by new login');
}
async function testReturn(){
 // Provider exchange only. This does not impersonate Google or launch Android.
 const {email,profile}=await create();
 const destination=origin+'/auth/callback';
 const store=new Map();
 const sdk=createClient(keys.API_URL,keys.ANON_KEY,{auth:{flowType:'pkce',persistSession:true,
  autoRefreshToken:false,detectSessionInUrl:false,storage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}},
  global:{fetch:async(input,init)=>{
   const req=new Request(input,init);assert.equal(new URL(req.url).origin,keys.API_URL);
   return fetch(req,{redirect:'error',signal:AbortSignal.timeout(5000)});
  }}});
 const sent=await sdk.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:destination}});
 assert.ok(!sent.error);
 const receipt=await inbox('JOBLY-LOGIN',email);
 const href=receipt.HTML.match(/href="([^"]+)"/)?.[1]?.replaceAll('&amp;','&');
 assert.ok(href);
 const link=new URL(href);
 assert.ok([keys.API_URL,'http://localhost:54321'].includes(link.origin));
 link.hostname='127.0.0.1';
 assert.equal(link.pathname,'/auth/v1/verify');
 const redirect=await fetch(link,{redirect:'manual'});
 assert.ok([302,303,307].includes(redirect.status));
 const dest=new URL(redirect.headers.get('location'));
 assert.ok(dest.origin+dest.pathname===destination);
 const code=dest.searchParams.get('code');
 assert.ok(code&&!dest.hash);
 const result=await sdk.auth.exchangeCodeForSession(code);
 assert.ok(!result.error && result.data.session?.user.id===profile.authUserId);
 assert.ok((await sdk.auth.exchangeCodeForSession(code)).error);
 console.log('PASS provider PKCE email return to expected destination, identity and no second exchange');
}
let failed=0;
for(const test of [testReset,testReturn]){
 try{await test()}catch(e){
  // Never log the provider response, email or credentials.
  console.error(test.name,e.name,e.code||'',/^(verify|request|reset) HTTP [0-9]+$/.test(e.message)?e.message:'',
   e.stack?.split('\n').filter(l=>l.startsWith('    at ')&&l.includes('check.mjs:')).slice(0,4));
  failed++;
 }
}
if(failed)process.exitCode=1;
