import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { safePush } from '../../../lib/jobly-notifications.ts'

// Load only the actual scoring and emission functions. Never import the WIF sender,
// database client, or the dispatcher. Resolve their pure dependencies from disk.
const worker = new URL('../../../lib/jobly-notification-worker.ts', import.meta.url)
const src = readFileSync(worker, 'utf8')
const take = (from, to) => {
  const start = src.indexOf(from)
  const end = src.indexOf(to, start + 1)
  assert.ok(start >= 0 && end > start, 'Check worker boundaries before running this suite')
  return src.slice(start, end)
}
const imports = src.split('\n').filter(line =>
  /^import .*from\s*["']\.\/(job-compatibility|jobContent|jobly-notifications)["']/.test(line)
).map(line => line.replace(/["'](\.\/[\w-]+)["']/, (_, path) =>
  JSON.stringify(new URL(path + '.ts', worker).href)))
assert.equal(imports.length, 3)
const isolated = [...imports, take('function data<', 'async function candidateContext'),
  take('function matchScoreFor', 'async function scanPage'),
  'export { matchScoreFor, emitMatch }'].join('\n')
const { matchScoreFor, emitMatch } = await import('data:text/javascript;base64,' +
  Buffer.from(stripTypeScriptTypes(isolated)).toString('base64'))

const owner = '10000000-0000-4000-8000-000000000001'
const talent = '20000000-0000-4000-8000-000000000002'
const id = '30000000-0000-4000-8000-000000000003'
const privateText = 'private-marker@example.invalid'

async function simulate(target, options = {}) {
  const job = {
    id, recruiterUserId: owner, status: 'published', applicationReady: true,
    createdAt: new Date().toISOString(), countryCode: 'CM',
    title: 'Ingénieur logiciel', description: 'Compétences requises : SQL, Python.',
    minExperienceYears: target === 89.5 ? 40 : 10, location: 'Yaoundé', sector: 'Technologie',
    contract: 'CDI', remoteMode: 'NO', tags: ['SQL', 'Python'], languageRequirements: ['fr']
  }
  // Required + optional weights total 100. Five years lose 10 points,
  // six lose 8. A different contract preference loses one further point.
  const years = target === 89.5 ? 19 : target === 91 ? 6 : 5
  const candidate = {
    user: { id: talent, country: 'CM', preferredLanguages: ['fr'] },
    profile: { userId: talent, publicDiscoverable: !options.hidden, summary: privateText,
      location: 'Yaoundé', targetCities: ['Yaoundé'], targetRoles: [job.title],
      preferredSectors: [job.sector], contractPreferences: [target === 90 || target === 89.5 ? 'CDI' : 'CDD'] },
    experience: [{ startDate: new Date(Date.now() - (365 * years + 15) * 86400000).toISOString() }],
    skills: [{ name: 'SQL' }, { name: 'Python' }], education: [{ degree: 'Master' }]
  }
  const score = matchScoreFor('recruiter', job, candidate)
  assert.equal(score.matchPercent, Math.round(target))
  assert.equal(score.rawMatchPercent, target)
  const calls = []
  const db = {
    from(table) {
      const rows = {
        Application: options.applied ? { id } : null,
        Profile: { publicDiscoverable: !options.revoked },
        RecruiterJob: { ...job, recruiterUserId: options.transferred ? talent : owner }
      }
      assert.ok(Object.hasOwn(rows, table))
      return {
        select() { return this }, eq() { return this }, limit() { return this },
        async maybeSingle() { return { data: rows[table], error: null } }
      }
    },
    async rpc(name, args) {
      assert.equal(name, 'jobly_match_notice')
      calls.push(args)
      return { data: true, error: null }
    }
  }
  await emitMatch(db, 'recruiter', job, candidate)
  assert.ok(!JSON.stringify(calls).includes(privateText))
  return calls
}

for (const pct of [89, 89.5, 90, 91]) {
  test('Real score ' + pct + '% controls both recipients', async () => {
    const calls = await simulate(pct)
    assert.deepEqual(calls.map(c => [c.p_type, c.p_recipient, c.p_payload.score]),
      pct < 90 ? [] : [['MATCH90_TALENT', talent, pct], ['MATCH90_RECRUITER', owner, pct]])
    if (pct >= 90) {
      assert.equal(calls[0].p_entity, calls[1].p_entity)
      assert.equal(calls[1].p_payload.talentId, talent)
      assert.ok(!JSON.stringify(calls[0]).includes(owner))
    }
  })
}

for (const flag of ['hidden', 'revoked', 'transferred', 'applied']) {
  test('Privacy at 90% with ' + flag, async () => {
    const calls = await simulate(90, { [flag]: true })
    assert.deepEqual(calls.map(c => c.p_recipient), flag === 'applied' ? [] : [talent])
  })
}

test('Lock screen text discloses no match details', () => {
  for (const locale of ['fr', 'en', 'ar', 'es', 'pt', 'sw']) {
    const push = safePush(locale)
    assert.deepEqual(Object.keys(push).sort(), ['body', 'title'])
    assert.doesNotMatch(JSON.stringify(push), /Ingénieur|Python|SQL|@|%|\d{2}/i)
  }
})
