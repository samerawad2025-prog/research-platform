// Launch plan day 5: live counts on the home page, from public records only.
// Run: node scripts/test-home-stats.js
const assert = require('node:assert/strict')
const { computeStats, latestStudies, loadHomeStats } = require('../lib/public/homeStats')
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
  await check('recently added: newest approval first, stable, public fields only, no undated guess', async () => {
    const items = [
      rec(1, { title: 'Older', approved_at: '2026-11-16T22:59:05Z', abstract: 'x', supervisor_name: 'S' }),
      rec(2, { title_ar: 'أحدث', approved_at: '2026-12-12T12:05:01Z' }),
      rec(3, { title: 'Undated' }),
      rec(4, { title: 'Same time B', approved_at: '2026-11-20T00:00:00Z' }),
      rec(5, { title: 'Same time A', approved_at: '2026-11-20T00:00:00Z' }),
      rec(6, { approved_at: '2027-01-01T00:00:00Z' }), // no title: never shown
    ]
    const l = latestStudies(items)
    assert.deepEqual(l.map((x) => x.public_id), ['id2', 'id4', 'id5'])
    assert.deepEqual(latestStudies(items, 10).map((x) => x.public_id), ['id2', 'id4', 'id5', 'id1', 'id3'])
    assert.deepEqual(Object.keys(l[0]).sort(), ['authors', 'document_type', 'fulltext', 'institution', 'public_id', 'title', 'title_ar', 'unit', 'year'])
    assert.deepEqual(l[0].authors, ['Mohamed Arbab', 'Author 2'])
    assert.equal(l[0].fulltext, true)
    assert.equal(latestStudies(items, 10)[3].abstract, undefined)
    // The stub's records have no title, so none is listed, but the counts stand.
    const r = await loadHomeStats(db({ total: 4 }))
    assert.deepEqual(r.data.latest, [])
    assert.equal(r.data.studies, 4)
  })

  await check('the years label agrees with one year or a span, in both languages', async () => {
    assert.equal(LANDING_MESSAGES.en.stats.years(true), 'year covered')
    assert.equal(LANDING_MESSAGES.en.stats.years(false), 'years covered')
    assert.notEqual(LANDING_MESSAGES.ar.stats.years(true), LANDING_MESSAGES.ar.stats.years(false))
  })

  await check('the public lead and the full path never call the review peer review or promise more', async () => {
    for (const l of ['en', 'ar']) {
      const w = LANDING_MESSAGES[l]
      assert.equal(w.afterConfirm.length, 2)
      assert.ok(w.leadPublic && w.latestHeading && w.latestAll(3))
    }
    assert.match(LANDING_MESSAGES.en.afterConfirm[0].text, /administrative check, not peer review/)
    assert.match(LANDING_MESSAGES.ar.afterConfirm[0].text, /مراجعة إدارية وليست تحكيماً علمياً/)
    assert.doesNotMatch(LANDING_MESSAGES.en.leadPublic, /future publication|peer[- ]review|guarantee/i)
  })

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
