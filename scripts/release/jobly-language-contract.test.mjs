import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeJobLanguage} from '../../lib/jobLanguage.ts'
import {candidateLanguages,qualifiesForMatchAlert} from '../../lib/jobly-notifications.ts'
import {adaptiveMatch} from '../../lib/job-compatibility.ts'

test('Canonical languages and aliases survive normalization',()=>{
  for (const [alias, code] of [['Français','fr'],[' English ','en'],['ESPAÑOL','es'],['Português','pt'],['العربية','ar'],['Kiswahili','sw']]){
    assert.equal(normalizeJobLanguage(alias),code)
    assert.equal(normalizeJobLanguage(code),code)
  }
  for (const value of [null,'','constructor','__proto__','XX']) assert.equal(normalizeJobLanguage(value),null)
  assert.deepEqual(candidateLanguages({preferredLanguages:['fr','FR','es','ar','pt','sw'],englishLevel:'B2'}),['fr','es','ar','pt','sw','en'])
})
test('A missing required language blocks the alert even with a displayed 100 percent',()=>{
  const score=adaptiveMatch({targetRoles:['Data analyst']},5,[],[{name:'SQL'}],[],
      {title:'Data analyst',tags:['SQL'],description:'SQL required',languageRequirements:['fr']},['en'])
  assert.equal(score.matchPercent,100)
  assert.ok(score.breakdown.some(x=>x.id==='language-fr' && x.status==='UNKNOWN'))
  assert.equal(qualifiesForMatchAlert(score),false)
})
