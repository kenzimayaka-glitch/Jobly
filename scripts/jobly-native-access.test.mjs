import {stripTypeScriptTypes} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
const source=path=>readFileSync(path,"utf8")
function route(path,method,deps){
  const code=stripTypeScriptTypes(source(path)).replace(/^import .*$/gm,"").replace(/^export /gm,"")
  return Function(...Object.keys(deps),code+"\nreturn "+method)(...Object.values(deps))
}
const url="https://ofqqrryamslxoqkklraw.supabase.co"
const address="test@example.invalid"
const body={action:"confirm",email:address,password:"Example-Password-2026!",code:"123456",privacyAccepted:true}
const signup=(opts={})=>{
  const updates=[],logouts=[]
  const db={from(){return {select(){return this},eq(){return this},maybeSingle(){return {data:opts.account}}}}}
  const user={id:"qa",email:address,email_confirmed_at:new Date().toISOString(),app_metadata:{provider:"email"},created_at:new Date(Date.now()-5000).toISOString(),...opts.user}
  const auth={
    verifyOtp:async input=>({data:{user,session:{access_token:"qa"}}}),
    signOut:async input=>logouts.push(input),
    updateUser:async input=>{updates.push(input);return {data:{user}}}
  }
  const POST=route("app/api/auth/android-signup/route.ts","POST",{
    process:{env:{NEXT_PUBLIC_SUPABASE_URL:url,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"qa",NEXT_PUBLIC_JOBLY_IDENTITY_V2_ENABLED:"true",...opts.env}},
    NextResponse:Response,adminClient:()=>db,createClient:()=>({auth}),managedAccessAllowed:()=>true,
    enforceApiRateLimit:()=>opts.blocked?new Response(null,{status:429}):null,assertPasswordNotPwned:()=>{},
    normalizeRecoveryEmail:x=>x,isProviderEmailOtp:x=>/^\d{6}$/.test(x),validateIdentityPassword:()=>null
  })
  return {updates,logouts,call:(input=body)=>POST(new Request("https://jobly.test",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(input)}))}
}
for(const [name,opts,status] of [
  ["production",{env:{VERCEL_ENV:"production"}},503],
  ["foreign backend",{env:{NEXT_PUBLIC_SUPABASE_URL:"https://example.invalid"}},503],
  ["throttled",{blocked:true},429],
  ["existing name",{account:{username:"JB-TEST"}},409],
  ["established identity",{user:{created_at:"2020-01-01T00:00:00Z",email_confirmed_at:"2020-01-01T00:01:00Z"}},409],
  ["managed identity",{user:{app_metadata:{jobly_managed_v2:true}}},403],
  ["wrong address",{user:{email:"another@example.invalid"}},401]
])test("signup refuses "+name,async()=>{
  const s=signup(opts)
  assert.equal((await s.call()).status,status)
  assert.equal(s.updates.length,0)
  if([401,403,409].includes(status))assert.deepEqual(s.logouts,[{scope:"local"}])
})
test("one proof and consent required",async()=>{
  const s=signup()
  for(const bad of [{privacyAccepted:false},{tokenHash:"b".repeat(64)},{code:"bad"}])
    assert.equal((await s.call({...body,...bad})).status,400)
  assert.equal(s.updates.length,0)
  assert.equal((await s.call()).status,200)
  assert.equal(s.updates.length,1)
})
test("public listing allowlist excludes source records",async()=>{
  const token="a".repeat(44)
  const GET=route("app/api/public/recruitment-listing/[token]/route.ts","GET",{
    NextResponse:Response,safeName:x=>x.dossierNumber,
    loadPublicOfficialListing:async value=>{
      if(value!==token)throw Error("revoked")
      return {companyName:"QA",posts:[{title:"Developer",candidates:[{email:"private",firstName:"secret",dossierNumber:"JOB-001"}]}]}
    }
  })
  const fetchListing=token=>GET(null,{params:Promise.resolve({token})})
  const response=await fetchListing(token)
  assert.equal(response.headers.get("cache-control"),"private, no-store")
  assert.deepEqual(await response.json(),{companyName:"QA",posts:[{title:"Developer",entries:["JOB-001"]}],errata:[]})
  assert.equal((await fetchListing("short")).status,404)
  assert.equal((await fetchListing("b".repeat(44))).status,404)
})

test("native signup binds the opt-in to the correct environment",async()=>{
  const prod={VERCEL_ENV:"production",NEXT_PUBLIC_SUPABASE_URL:"https://mpoyaegtwtmhookdzqdy.supabase.co"}
  for(const env of [prod,{...prod,VERCEL_ENV:"preview",JOBLY_NATIVE_SIGNUP_ENABLED:"true"},{...prod,NEXT_PUBLIC_SUPABASE_URL:url,JOBLY_NATIVE_SIGNUP_ENABLED:"true"}]){
    const s=signup({env})
    assert.equal((await s.call()).status,503)
    assert.equal(s.updates.length,0)
  }
  const s=signup({env:{...prod,JOBLY_NATIVE_SIGNUP_ENABLED:"true"}})
  assert.equal((await s.call()).status,200)
  assert.equal(s.updates.length,1)
})

const dossier="00000000-0000-4000-8000-000000000012"
const rating={action:"candidateReview",applicationId:dossier,processRating:3,experienceRating:4,joblyRating:5,comment:" Bien ",recommendation:false}
function reviewApi(status="HIRED",owner="owner",rpcError=false){
 const calls=[],filters=[]
 const db={
   from(table){return {
     select(){return this},eq(k,v){filters.push([table,k,v]);return this},
     async maybeSingle(){return {data:table==="Application"?{userId:owner,recruitment360Status:status,recruiterJobId:"job"}:{id:"rec"}}},
     then(resolve){resolve({data:[]})}
   }},
   async rpc(fn,args){
     calls.push([fn,args])
     return rpcError?{error:{message:"REVIEW_NOT_OPEN"}}:{data:{id:"record",applicationId:dossier,reviewerUserId:"owner",reviewerRole:"TALENT",status:"PENDING"}}
   }
 }
 const handler=m=>route("app/api/recruitment360/reports/route.ts",m,{NextResponse:Response,getAuthUser:async()=>({id:"auth"}),adminClient:()=>db,ensureUser:async()=>({id:"owner",authUserId:"auth"})})
 return {calls,filters,post:(r=rating)=>handler("POST")({json:async()=>r}),get:()=>handler("GET")({nextUrl:new URL("https://jobly.test/?candidate=1&applicationId="+dossier+"&recruitmentId=rec")})}
}
test("only a closed candidate file allows feedback, caller fields cannot change ownership",async()=>{
 for(const state of ["HIRED","REJECTED","OFFER_DECLINED","WITHDRAWN"]){
   const api=reviewApi(state)
   const result=await api.post({...rating,actor:"other",reviewerRole:"RECRUITER"})
   assert.equal(result.status,200)
   assert.deepEqual(api.calls,[["recruitment360_lot7_submit_review",{p_application_id:dossier,p_actor_user_id:"owner",p_reviewer_role:"TALENT",p_process_rating:3,p_experience_rating:4,p_jobly_rating:5,p_recommendation:false,p_comment:"Bien"}]])
   assert.deepEqual(await result.json(),{id:"record",status:"PENDING"})
 }
 assert.equal((await reviewApi("INTERVIEW").post()).status,409)
 assert.equal((await reviewApi("HIRED","other").post()).status,403)
 assert.equal((await reviewApi("HIRED","owner",true).post()).status,409)
})
test("candidate review input bounds",async()=>{
 const api=reviewApi()
 for(const patch of [{processRating:0},{experienceRating:6},{joblyRating:1.5},{comment:"x".repeat(2001)},{recommendation:"yes"},{applicationId:""}])
   assert.equal((await api.post({...rating,...patch})).status,400)
 assert.equal(api.calls.length,0)
})
test("review readback is private and scoped to one candidate",async()=>{
 const api=reviewApi()
 const result=await api.get()
 assert.equal(result.status,200)
 assert.equal(result.headers.get("cache-control"),"private, no-store")
 assert.deepEqual(api.filters.filter(([t])=>t==="RecruitmentReview").map(x=>x.slice(1)),[["applicationId",dossier],["recruitmentId","rec"],["reviewerUserId","owner"],["reviewerRole","TALENT"]])
 assert.equal((await reviewApi("HIRED","other").get()).status,403)
})
