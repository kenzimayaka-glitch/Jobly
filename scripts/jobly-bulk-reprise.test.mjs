// Exercise the real handlers with an in-memory account and no outbound traffic.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'

const email='candidate@example.invalid'
const actor='00000000-0000-4000-8000-000000000019'
const password='Password-Fixture-Only!'
const body={email,action:'confirm',code:'12345678',password,privacyAccepted:true}
const profile={email,firstName:'QA',lastName:'Candidate',country:'CM',phone:'000000000',username:'JB-CI',privacyAccepted:true}
const pending=()=>({id:actor,email,authUserId:null,role:'TALENT',username:null,privacyAcceptedAt:null,aiWelcomeGrantedAt:null,aiWelcomeCredits:0})
const ago=minutes=>new Date(Date.now()-minutes*60000).toISOString()
function fixture(settings={}){
  const users=[{...pending(),...settings.row}]
  const profiles=[]
  const writes=[],authCalls=[]
  const user={id:actor,email,created_at:ago(11),email_confirmed_at:ago(0),app_metadata:{provider:'email'},identities:[{provider:'email'}],...settings.user}
  const db={from(table){
    const rows=table==='User'?users:profiles
    const conditions=[]
    let patch
    const q={
      select(){return this},eq(k,v){conditions.push(x=>x[k]===v);return this},is(k,v){return this.eq(k,v)},
      ilike(k,v){return this.eq(k,v)},insert(o){rows.push(o);return {error:null}},
      update(o){patch=o;return this},
      async maybeSingle(){
        if(patch&&settings.race)users[0].authUserId='other'
        const row=rows.find(x=>conditions.every(f=>f(x)))
        if(row&&patch){writes.push(table);Object.assign(row,patch)}
        return {data:row?{...row}:null}
      }
    }
    return q
  }}
  const denied={data:{user:null,session:null},error:{code:'otp_expired'}}
  const success={data:{user,session:{access_token:'qa'}}}
  const auth={
    async verifyOtp(p){authCalls.push(p.type);return settings.invalid || (settings.resume&&p.type==='signup')?denied:success},
    async signInWithPassword(p){authCalls.push('existing');return p.password===password?success:denied},
    async signOut(){authCalls.push('logout')},
    async updateUser(){writes.push('password');return {data:{user}}}
  }
  const deps={NextResponse:Response,adminClient:()=>db,createClient:()=>({auth}),getAuthUser:async()=>user,
    normalizeRecoveryEmail:x=>x,isProviderEmailOtp:x=>/^\d{8}$/.test(x),validateIdentityPassword:()=>null,
    assertPasswordNotPwned:async()=>{},enforceApiRateLimit:async()=>null,managedAccessAllowed:()=>true,
    JOBLY_IDENTITY_V2:true,canonicalJoblyIdentifier:s=>s,literalIdentityPattern:s=>s,
    process:{env:{NEXT_PUBLIC_SUPABASE_URL:'https://ofqqrryamslxoqkklraw.supabase.co',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'fixture-only',NEXT_PUBLIC_JOBLY_IDENTITY_V2_ENABLED:'true'}}}
  function call(name,payload){
    const src=stripTypeScriptTypes(readFileSync('app/api/auth/'+name+'/route.ts','utf8')).replace(/^import .*$/gm,'').replace(/^export /gm,'')
    const post=Function(...Object.keys(deps),src+'\nreturn POST')(...Object.values(deps))
    return post(new Request('https://example.invalid',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)}))
  }
  return {users,profiles,writes,authCalls,signup:(extra={})=>call('android-signup',{...body,...extra}),complete:()=>call('complete-signup',profile)}
}
test('R01 a fresh signup challenge works beyond ten minutes, with one account and one welcome grant',async()=>{
  for(const age of [9,11,1440]){
    const f=fixture({user:{created_at:ago(age)}})
    assert.equal((await f.signup()).status,200)
    assert.deepEqual(f.authCalls,['signup'])
    assert.equal((await f.complete()).status,200)
    assert.equal(f.users.length,1)
    assert.equal(f.users[0].authUserId,actor)
    assert.equal(f.users[0].aiWelcomeCredits,30)
    assert.equal(f.profiles.length,1)
    assert.deepEqual(f.writes,['password','User'])
    assert.equal((await f.signup()).status,409)
    assert.deepEqual(f.writes,['password','User'])
  }
})
test('R01 email sign-in after interrupted setup cannot overwrite a previously assigned password',async()=>{
  for(const match of [true,false]){
    const f=fixture({resume:true,user:{email_confirmed_at:ago(10)}})
    assert.equal((await f.signup({password:match?password:'different-password'})).status,match?200:409)
    assert.deepEqual(f.writes,[])
    assert.deepEqual(f.authCalls.slice(0,3),['signup','email','existing'])
  }
})
test('R01 expired proofs and previously confirmed, managed and linked identities never authorize password writes',async()=>{
  for(const options of [
    {invalid:true},{user:{email_confirmed_at:ago(8)}},{user:{recovery_sent_at:ago(1)}},
    {user:{app_metadata:{provider:'email',jobly_managed_v2:true}}},
    {user:{identities:[{provider:'google'}]}},{row:{authUserId:actor}},{row:{authUserId:'other'}},
    {row:{email:'other@example.invalid'}},{row:{username:'JB-TAKEN'}},{row:{role:'RECRUITER'}}
  ]){
    const f=fixture(options)
    assert.ok([401,403,409].includes((await f.signup()).status))
    assert.deepEqual(f.writes,[])
  }
})
test('R01 a stale claim or a shell with historical data is never assigned or credited',async()=>{
  for(const options of [
    {race:true},{row:{email:'other@example.invalid'}},{row:{role:'RECRUITER'}},{row:{username:'JB-OTHER'}},
    {row:{aiWelcomeGrantedAt:ago(1)}},{row:{aiWelcomeCredits:30}},{row:{privacyAcceptedAt:ago(1)}},{row:{authUserId:'other'}}
  ]){
    const f=fixture(options)
    assert.equal((await f.complete()).status,409)
    assert.deepEqual(f.writes,[])
    assert.equal(f.profiles.length,0)
  }
})
