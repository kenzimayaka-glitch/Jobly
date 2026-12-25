import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import test from 'node:test'
import {assignmentFolder,evidenceBytes,evidenceFile,housingUpdate} from '../lib/mobilityDesk.ts'

function load(path,verb,db,actor) {
  const raw=readFileSync('app/api/'+path+'/route.ts','utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'')
  const auth=async()=>({id:'auth'})
  return runInNewContext(stripTypeScriptTypes(raw,{mode:'transform'})+';'+verb,{
    NextResponse:Response,adminClient:()=>db,getAuthUser:auth,authUser:auth,ensureUser:async()=>actor,
    assignmentFolder,evidenceFile,evidenceBytes,housingUpdate,Buffer
  })
}

test('J007 requires active finance identity, reason and rejects a duplicate decision',async()=>{
  let active=false, done=false, commits=0
  const user={id:'u1',role:'ADMIN'}
  const review=load('admin/events/manual-payments/[submissionId]/review','POST',{
    from(name){
      assert.equal(name,'AdminIdentity')
      const scope={}
      return {select(){return this},eq(k,v){scope[k]=v;return this},maybeSingle(){
        assert.deepEqual(scope,{authUserId:'auth',ownerUserId:'u1'})
        return {data:{active}}
      }}
    },
    rpc(name,args){
      assert.equal(name,'finalize_event_manual_payment')
      assert.equal(args.p_submission_id,'s1')
      assert.equal(args.p_admin_user_id,'u1')
      if(done)return {error:{message:'MANUAL_PAYMENT_ALREADY_REVIEWED'}}
      assert.equal(args.p_approved,false)
      done=true
      commits++
      return {data:{status:'REJECTED'}}
    }
  },user)
  const call=async(decision,reviewNote='')=>(await review({json:async()=>({decision,reviewNote})},{params:Promise.resolve({submissionId:'s1'})})).status
  assert.equal(await call('APPROVE'),403)
  active=true
  assert.equal(await call('REJECT'),422)
  assert.equal(await call('REJECT','Unreadable'),200)
  assert.equal(await call('APPROVE'),409)
  assert.equal(commits,1)
})

test('J032 limits evidence to owned financial assignments and private storage',async()=>{
  const provider='008b7f54-2f39-463b-89d6-a6d664efad0c'
  const assignment='aced37a5-1d4e-4a5f-86aa-22df1ae24e62'
  let owned=false, isPublic=false, reads=0
  const get=load('mobility/partner/evidence','GET',{
    from(table){
      const filters={}
      return {select(){return this},eq(k,v){filters[k]=v;return this},in(k,v){filters[k]=v;return this},maybeSingle(){
        if(table==='MobilityServiceProvider'){
          assert.deepEqual(filters,{userId:'member',providerType:'FINANCE',kycStatus:'VERIFIED',status:'ACTIVE'})
          return {data:{id:provider}}
        }
        assert.equal(table,'MobilityProviderAssignment')
        assert.equal(filters.id,assignment)
        assert.equal(filters.providerId,provider)
        assert.equal(filters['MobilityProviderService.providerId'],provider)
        assert.equal(filters['MobilityProviderService.serviceType'],'FINANCING')
        return {data:owned?{id:assignment,status:'ACCEPTED'}:null}
      }}
    },
    storage:{getBucket:async()=>({data:{public:isPublic}}),from:bucket=>({list:async folder=>{
      assert.equal(bucket,'mobility-provider-documents')
      assert.equal(folder,assignmentFolder(provider,assignment))
      reads++
      return {data:[{name:'1.jpg'},{name:'elsewhere.jpg'}]}
    }})}
  },{id:'member'})
  const request={method:'GET',nextUrl:new URL('https://jobly.test/?assignment='+assignment)}
  assert.equal((await get(request)).status,404)
  owned=true
  isPublic=true
  assert.equal((await get(request)).status,503)
  assert.equal(reads,0)
  isPublic=false
  const result=await get(request)
  assert.equal(result.status,200)
  assert.deepEqual((await result.json()).slots,[1])
  assert.equal(reads,1)
})

test('J032 chunked evidence, conflicting length, duplicate and closed file', async()=>{
  const provider='008b7f54-2f39-463b-89d6-a6d664efad0c'
  const assignment='aced37a5-1d4e-4a5f-86aa-22df1ae24e62'
  let status='ACCEPTED',writes=0
  const bytes=Buffer.from([255,216,255,...Array(100).fill(0),255,217])
  const post=load('mobility/partner/evidence','POST',{
    from(name){
      return {select(){return this},eq(){return this},in(){return this},
        maybeSingle(){return {data:name==='MobilityServiceProvider'?{id:provider}:{id:assignment,status}}}}
    },
    storage:{getBucket:async()=>({data:{public:false}}),from:()=>({upload:async(path,data,opts)=>{
      assert.equal(path,assignmentFolder(provider,assignment)+'/1.jpg')
      assert.equal(opts.upsert,false)
      assert.deepEqual(data,bytes)
      return {error:writes++>0?{}:null}
    }})}
  },{id:'owner'})
  const send=(data,declared=null)=>post({method:'POST',nextUrl:new URL('https://jobly.test/?assignment='+assignment+'&slot=1'),
      headers:new Headers(declared===null?{}:{'content-length':String(declared)}),
      body:new ReadableStream({start(controller){
        controller.enqueue(Buffer.from(data.slice(0,20)))
        controller.enqueue(Buffer.from(data.slice(20)))
        controller.close()
      }})})
  const body=JSON.stringify({jpeg:bytes.toString('base64')})
  assert.equal((await send(body,body.length+2)).status,400)
  assert.equal((await send('x'.repeat(1400001))).status,413)
  assert.equal(writes,0)
  assert.equal((await send(body)).status,201)
  assert.equal((await send(body,body.length)).status,409)
  status='COMPLETED'
  assert.equal((await send(body)).status,409)
  assert.equal(writes,2)
})

test('J034 PATCH checks provider, current state, currency and revision',async()=>{
  const row={id:'aced37a5-1d4e-4a5f-86aa-22df1ae24e62',providerId:'org',status:'ACTIVE',
    currency:'XAF',serviceType:'HOUSING',updatedAt:'2026-01-01T01:02:03.004Z'}
  const post=load('mobility/partner/services','PATCH',{
    from(table){
      const filters={}
      return {select(){return this},eq(k,v){filters[k]=v;return this},in(k,v){filters[k]=Array.from(v);return this},
        update(patch){this.patch=patch;return this},maybeSingle(){
          if(table==='MobilityServiceProvider'){
            assert.deepEqual(filters,{userId:'member',providerType:'HOUSING',kycStatus:'VERIFIED',status:'ACTIVE'})
            return {data:{id:'org'}}
          }
          assert.equal(table,'MobilityProviderService')
          assert.deepEqual(Object.keys(filters).sort(),['currency','id','providerId','serviceType','status','updatedAt'])
          for(const [k,v] of Object.entries(filters))if(Array.isArray(v)?!v.includes(row[k]):v!==row[k])return {data:null}
          Object.assign(row,this.patch)
          return {data:row}
        }}
    }
  },{id:'member'})
  const payload={id:row.id,title:'Chambre',city:'Yaoundé',description:'',priceAmount:45000,serviceCapacity:1,status:'PAUSED',updatedAt:row.updatedAt}
  const patch=()=>post({json:async()=>payload})
  for(const [key,bad] of Object.entries({providerId:'other',serviceType:'TRANSPORT',currency:'USD',status:'ARCHIVED'})){
    const original=row[key]
    row[key]=bad
    assert.equal((await patch()).status,409)
    row[key]=original
  }
  assert.equal((await patch()).status,200)
  assert.equal(row.status,'PAUSED')
  assert.equal((await patch()).status,409)
  payload.updatedAt=row.updatedAt
  payload.status='ACTIVE'
  assert.equal((await patch()).status,200)
  assert.equal(row.status,'ACTIVE')
})
