import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=path=>readFileSync(new URL('../apps/android/app/'+path,import.meta.url),'utf8')
const gradle=read('build.gradle.kts')
test('Explicit production origins, no implicit traffic cutover',()=>{
  assert.match(gradle,/\.orElse\("https:\/\/jobly-c0651\.vercel\.app"\)/)
  assert.ok(gradle.includes('setOf("jobly-c0651.vercel.app", "jobly.naxa-home.workers.dev")'))
  assert.ok(gradle.includes('joblyBaseUrl == "https://$joblyHost"'))
  assert.ok(gradle.includes('joblyPushEnabled = fcm != null && productionOrigin'))
  assert.match(gradle,/nativeQaEnabled.*!productionOrigin/)
})
for (const [name,condition] of Object.entries({
  NativeLoginScreen:'!BuildConfig.JOBLY_PRODUCTION_ORIGIN',
  NativeRecoveryScreen:'!BuildConfig.JOBLY_PRODUCTION_ORIGIN',
  JoblyPush:'BuildConfig.JOBLY_PRODUCTION_ORIGIN',
  DirectTalent:'if(BuildConfig.JOBLY_PRODUCTION_ORIGIN)"mpoyaegtwtmhookdzqdy.supabase.co"'
})) test(name+' uses production classification',()=>{
  const code=read('src/main/java/com/jobly/android/'+name+'.kt')
  assert.ok(code.includes(condition))
  assert.doesNotMatch(code,/jobly-c0651\.vercel\.app/)
})
