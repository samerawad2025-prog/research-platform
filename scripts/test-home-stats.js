// Launch plan day 5: live counts on the home page, from public records only.
// Run: node scripts/test-home-stats.js
const assert = require('node:assert/strict')
const { computeStats, loadHomeStats } = require('../lib/public/homeStats')
const { LANDING_MESSAGES } = require('../lib/i18nLanding')

let passed = 0
async function check(name, fn) {
  await fn()
  passed++
  console.log(`ok     ${name}`)
}

const rec = (i, extra = {}) => ({ public_id: `id${i}`, authors: [{ name: 'Mohamed  Arbab' }, { name: `Author ${i}` }], year: 2020 + (i % 3), fulltext: i % 2 ? null : { format: 'pdf' }, ...extra })

function db({ total, failPage = null, slowMs = 0 }) {
  const all = Array.from({ length: total }, (_, i) => rec(i))
  const calls = []
  return {
    calls,
    rpc: async (name, args) => {
      calls.push([name, args])
      if (slowMs) await new Promise((r) => setTimeout(r, slowMs))
      if (name !== 'public_catalogue') return { error: { message: 'unexpected' } }
      const { page, limit } = args.p
      if (page === failPage) return { error: { message: 'down' } }
      return { data: { ok: true, total, page, limit, items: all.slice((page - 1) * limit, page * limit) } }
    },
  }
}

;(async () => {
  await check('counts studies, distinct named researchers, full text and the year span', async () => {
    const s = computeStats([rec(0), rec(1), rec(2, { authors: [{ name: 'mohamed arbab' }], year: null })])
    // "Mohamed  Arbab" and "mohamed arbab" are one person; Author 0 and Author 1 are two more.
    assert.deepEqual(s, { studies: 3, researchers: 3, fullText: 2, yearFrom: 2020, yearTo: 2021 })
    assert.deepEqual(computeStats([]), { studies: 0, researchers: 0, fullText: 0, yearFrom: null, yearTo: null })
  })

  await check('names are never merged by guessing: different spellings count separately', async () => {
    const s = computeStats([{ authors: [{ name: 'Mohamed Arbab' }, { name: 'Mohammed Arbab' }, { name: '' }, null] }])
    assert.equal(s.researchers, 2)
  })

  await check('reads every page of the public catalogue', async () => {
    const stub = db({ total: 120 })
    const r = await loadHomeStats(stub)
    assert.equal(r.data.studies, 120)
    assert.deepEqual(stub.calls.map(([, a]) => a.p.page), [1, 2, 3])
    for (const [name, a] of stub.calls) { assert.equal(name, 'public_catalogue'); assert.deepEqual(Object.keys(a.p).sort(), ['limit', 'page']) }
  })

  await check('no number rather than a wrong one: failed page, slow database, no database', async () => {
    assert.deepEqual(await loadHomeStats(db({ total: 120, failPage: 2 })), { error: true })
    assert.deepEqual(await loadHomeStats(db({ total: 3, slowMs: 200 }), 50), { error: true })
    assert.deepEqual(await loadHomeStats(null), { error: true })
  })

  await check('the wording exists in both languages, with four reasons each', async () => {
    for (const lang of ['en', 'ar']) {
      const w = LANDING_MESSAGES[lang]
      assert.equal(w.reasons.length, 4)
      for (const n of [1, 2, 3, 11, 120]) {
        assert.equal(typeof w.stats.studies(n), 'string')
        assert.equal(typeof w.stats.researchers(n), 'string')
        assert.equal(typeof w.stats.fullText(n), 'string')
      }
    }
    assert.equal(LANDING_MESSAGES.ar.stats.studies(2), 'دراستان عامتان')
  })

  console.log(`\nAll ${passed} checks passed.`)
})().catch((e) => { console.error(e); process.exit(1) })
