// Launch plan day 6: related public studies found by shared words, no AI.
// Run: node scripts/test-related-studies.js
const assert = require('node:assert/strict')
const { stem, recordTerms, rankRelated, loadRelated, LIMITS } = require('../lib/public/relatedStudies')
const { RELATED_MESSAGES } = require('../lib/i18nRelated')
const { normalize } = require('../lib/public/discovery')

let passed = 0
async function check(name, fn) {
  await fn()
  passed++
  console.log(`ok     ${name}`)
}

const ids = ['abcdefghjkmn', 'abcdefghjkmp', 'abcdefghjkmq', 'abcdefghjkmr']
const records = [
  { public_id: ids[0], title: 'Financial Performance of Sudanese Insurance Companies in Armed Conflict', abstract: 'This study compares insurance companies. Insurance premiums fell during the armed conflict. Results show financial performance declined.', authors: [{ name: 'A One' }] },
  { public_id: ids[1], title: 'Financial Performance and Technology in African Economies', abstract: 'Financial performance improves with technology adoption across economies.', authors: [{ name: 'B Two' }, { name: 'C Three' }, { name: 'D Four' }, { name: 'E Five' }], year: 2026 },
  { public_id: ids[2], title: 'Recovery of Industrial SMEs After Armed Conflict', abstract: 'Industrial SMEs need recovery support after armed conflict in Khartoum.', authors: [] },
  { public_id: ids[3], title: 'التأمين الصحي في ولاية الخرطوم', abstract: 'تدرس هذه الدراسة التأمين الصحي وأداء شركات التأمين.', authors: [] },
]
const fold = (r) => normalize([r.title, r.title_ar, r.abstract, r.abstract_ar].filter(Boolean).join(' '))
// The catalogue search as migration 0016 runs it: every query word must
// appear in the folded title or abstract.
function db({ fail = null } = {}) {
  const calls = []
  return {
    calls,
    rpc: async (name, args) => {
      calls.push(args.p)
      if (name !== 'public_catalogue') return { error: { message: 'unexpected' } }
      if (fail && fail(args.p)) return { error: { message: 'down' } }
      const q = args.p.q ? normalize(args.p.q) : ''
      const hits = records.filter((r) => !q || fold(r).includes(q))
      return { data: { ok: true, total: hits.length, page: 1, limit: args.p.limit, items: hits.slice(0, args.p.limit) } }
    },
  }
}

;(async () => {
  await check('stems find singular and plural forms in English and Arabic', () => {
    assert.equal(stem('companies'), 'compan')
    assert.equal(stem('insurers'), 'insurer')
    assert.equal(stem('business'), 'business')
    assert.equal(stem('status'), 'status')
    assert.equal(stem('التامين'), 'تامين')
    assert.equal(stem('للتامين'), 'تامين')
  })

  await check('terms favour the title and skip words every study uses', () => {
    const terms = recordTerms(records[0])
    assert.ok(terms.length <= LIMITS.terms)
    const keys = terms.map((t) => t.key)
    assert.deepEqual(keys.slice(0, 3), ['insurance', 'financial', 'performance'])
    for (const generic of ['sudanese', 'results', 'this', 'study', 'during']) assert.ok(!keys.includes(generic), generic)
    assert.ok(terms.every((t) => t.label === t.label.toLowerCase()), 'shown in lower case')
    assert.deepEqual(recordTerms({ title: 'Industrial SMEs' }).map((t) => t.label), ['industrial', 'SMEs'])
    assert.deepEqual(recordTerms({}), [])
  })

  await check('related studies share two distinctive words and name them', async () => {
    const sb = db()
    const r = await loadRelated(sb, records[0])
    assert.equal(r.unavailable, false)
    assert.deepEqual(r.items.map((x) => x.publicId), [ids[1], ids[2]])
    assert.deepEqual(r.items[0].shared, ['financial', 'performance'])
    assert.deepEqual(r.items[1].shared, ['armed', 'conflict'])
    assert.deepEqual(r.items[0].authors, ['B Two', 'C Three', 'D Four'])
    assert.equal(r.items[0].moreAuthors, 1)
    assert.ok(!r.items.some((x) => x.publicId === ids[0]), 'never itself')
    // One count plus one catalogue search per word, nothing else.
    assert.equal(sb.calls.length, 1 + recordTerms(records[0]).length)
    assert.ok(sb.calls.every((p) => p.limit <= LIMITS.perTerm))
  })

  await check('Arabic records relate through Arabic words', async () => {
    const extra = { public_id: 'abcdefghjkms', title_ar: 'أداء شركات التأمين الصحي', abstract_ar: 'تحليل التأمين الصحي.' }
    records.push(extra)
    try {
      const r = await loadRelated(db(), extra)
      assert.deepEqual(r.items.map((x) => x.publicId), [ids[3]])
      assert.ok(r.items[0].shared.includes('التأمين'))
    } finally { records.pop() }
  })

  await check('a word every public study uses, or one shared word, relates nothing', () => {
    const terms = [{ key: 'a', label: 'a' }, { key: 'b', label: 'b' }, { key: 'c', label: 'c' }]
    const item = (id) => ({ public_id: id })
    const out = rankRelated({ selfId: ids[0], terms, all: 3, batches: [
      { total: 3, items: [item(ids[0]), item(ids[1]), item(ids[2])] },
      { total: 2, items: [item(ids[0]), item(ids[1])] },
      { total: 2, items: [item(ids[0]), item(ids[2]), item('not-a-public-id')] },
    ] })
    assert.deepEqual(out, [])
  })

  await check('any failed search hides the section instead of a partial list', async () => {
    assert.deepEqual(await loadRelated(db({ fail: (p) => p.q === 'performance' }), records[0]), { items: [], unavailable: true })
    assert.deepEqual(await loadRelated(db({ fail: (p) => !p.q }), records[0]), { items: [], unavailable: true })
    assert.deepEqual(await loadRelated(null, records[0]), { items: [], unavailable: true })
  })

  await check('messages exist in both languages with the same keys', () => {
    assert.deepEqual(Object.keys(RELATED_MESSAGES.ar).sort(), Object.keys(RELATED_MESSAGES.en).sort())
    assert.equal(RELATED_MESSAGES.en.more(2), 'and 2 more')
    assert.equal(RELATED_MESSAGES.ar.more(2), 'وباحثان آخران')
  })

  console.log(`\n${passed} related-studies checks passed`)
})().catch((e) => { console.error(e); process.exit(1) })
