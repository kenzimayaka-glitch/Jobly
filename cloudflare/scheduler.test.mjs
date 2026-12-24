import test from 'node:test'
import assert from 'node:assert/strict'
import worker from './scheduler.mjs'
import plan from './plan.json' with {type:'json'}
import config from './wrangler.json' with {type:'json'}
import vercel from '../vercel.json' with {type:'json'}
test('Schedule parity and safe default',async()=>{
  assert.deepEqual(plan,vercel.crons)
  assert.deepEqual(config.triggers.crons,[])
  assert.equal(config.vars.ENABLED,'false')
  await worker.scheduled({},config.vars)
})
for(const {schedule:cron,path} of plan) test(path,async()=>{
  let hits=0
  await worker.scheduled({cron},{ENABLED:'true',CRON_SECRET:'fixture',JOBLY:{fetch:async(url,options)=>{
    hits++
    assert.equal(url,'https://jobly.internal'+path)
    assert.equal(options.redirect,'manual')
    assert.equal(options.headers.authorization,'Bearer fixture')
    return new Response('{}')
  }}})
  assert.equal(hits,1)
})
test('Reject missing credentials, unknown schedules, redirects and failures',async()=>{
  const event={cron:plan[0].schedule}
  for(const status of [302,401,500]){
    const env={ENABLED:'true',CRON_SECRET:'fixture',JOBLY:{fetch:async()=>new Response(null,{status})}}
    await assert.rejects(worker.scheduled(event,env),/status/)
    await assert.rejects(worker.scheduled(event,{...env,CRON_SECRET:''}),/configuration/)
    await assert.rejects(worker.scheduled({cron:'unknown'},env),/configuration/)
  }
})
