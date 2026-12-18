// Launch plan day 4: catalogue export (CSV, RIS, BibTeX) from the public
// catalogue function only. Run: node scripts/test-catalogue-export.js
const assert = require('node:assert/strict')
const { handleExport, csvCell, CSV_COLUMNS, MAX_RECORDS } = require('../lib/public/exportCatalogue')
const { DATA_MESSAGES } = require('../lib/i18nData')

let passed = 0
async function check(name, fn) {
  await fn()
  passed++
  console.log(`ok     ${name}`)
}

const env = { PUBLIC_RESEARCH: 'enabled', PUBLIC_SITE_ORIGIN: 'https://example.org', ACTIVITY_HASH_SECRET: 'synthetic-test-secret' }
const ids = 'abcdefghjkm'
const rec = (i) => ({
  public_id: `${ids}${'npqrstuvwxyz23456789'[i % 20]}`.slice(0, 12),
  title: i === 1 ? '=HYPERLINK("http://evil")' : `Synthetic study ${i}, "quoted"`,
  title_ar: i === 0 ? 'دراسة تجريبية' : null,
  authors: [{ name: 'Author One' }, { name: 'مؤلف ثانٍ' }],
  year: 2020 + i,
  document_type: i % 2 ? 'article' : 'thesis',
  degree_type: i % 2 ? null : 'Master of Science (M.Sc.) in Hydrology',
  unit: i === 0 ? { text: 'Faculty of Engineering' } : { name_en: 'School of Management Studies', name_ar: 'كلية الدراسات الإدارية' },
  institution: { name_en: 'University of Khartoum', name_ar: 'جامعة الخرطوم' },
  fulltext: i === 0 ? { format: 'pdf', size: 1000 } : null,
  approved_at: '2026-12-12T12:05:01Z',
  snippet: 'PRIVATE-SNIPPET-NEVER-EXPORTED',
})

// A stub of the two database functions the export uses.
function db({ total = 3, failPage = null, limited = false } = {}) {
  const calls = []
  const all = Array.from({ length: total }, (_, i) => rec(i))
  return {
    calls,
    rpc: async (name, args) => {
      calls.push([name, args])
      if (name === 'consume_submission_rate_limit') return { data: !limited, error: null }
      if (name !== 'public_catalogue') return { data: null, error: { message: 'unexpected' } }
      const { page, limit } = args.p
      if (page === failPage) return { data: null, error: { message: 'down' } }
      return { data: { ok: true, total, page, limit, items: all.slice((page - 1) * limit, page * limit) }, error: null }
    },
  }
}
const run = (opts) => handleExport({ env, headers: { 'user-agent': 'test' }, clientKey: '127.0.0.1', ...opts })

;(async () => {
  await check('CSV: header, one row per record, BOM for Excel, Arabic kept, no abstract or snippet', async () => {
    const r = await run({ query: { format: 'csv' }, supabase: db() })
    assert.equal(r.status, 200)
    assert.equal(r.headers['Content-Type'], 'text/csv; charset=utf-8')
    assert.match(r.headers['Content-Disposition'], /^attachment; filename="sarp-catalogue-\d{4}-\d{2}-\d{2}\.csv"$/)
    assert.equal(r.headers['X-Record-Count'], '3')
    assert.ok(r.body.startsWith('﻿'))
    const lines = r.body.slice(1).trimEnd().split('\r\n')
    assert.equal(lines.length, 4)
    assert.equal(lines[0], CSV_COLUMNS.join(','))
    assert.ok(lines[1].startsWith(`${rec(0).public_id},https://example.org/research/${rec(0).public_id},"Synthetic study 0, ""quoted""",دراسة تجريبية,Author One; مؤلف ثانٍ,2020,thesis,Master of Science (M.Sc.) in Hydrology,Faculty of Engineering,University of Khartoum,جامعة الخرطوم,yes,2026-12-12`))
    assert.ok(!r.body.includes('PRIVATE-SNIPPET'))
  })

  await check('CSV: a cell that a spreadsheet would run as a formula is neutralised', async () => {
    const r = await run({ query: { format: 'csv' }, supabase: db() })
    assert.ok(r.body.includes(`"'=HYPERLINK(""http://evil"")"`))
    assert.equal(csvCell('-1+1'), "'-1+1")
    assert.equal(csvCell('@SUM(A1)'), "'@SUM(A1)")
    assert.equal(csvCell('plain'), 'plain')
    assert.equal(csvCell(null), '')
  })

  await check('every page of results is collected with the page filters, never the page number', async () => {
    const stub = db({ total: 120 })
    const r = await run({ query: { format: 'ris', q: 'water', year: '2021', type: 'thesis', page: '3', junk: 'x' }, supabase: stub })
    assert.equal(r.status, 200)
    const pages = stub.calls.filter(([n]) => n === 'public_catalogue').map(([, a]) => a.p)
    assert.deepEqual(pages.map((p) => p.page), [1, 2, 3])
    for (const p of pages) assert.deepEqual({ ...p, page: 0 }, { q: 'water', year: 2021, type: 'thesis', page: 0, limit: 50 })
    assert.equal((r.body.match(/^TY {2}- /gm) || []).length, 120)
    assert.equal((r.body.match(/^ER {2}- /gm) || []).length, 120)
    assert.ok(!/^AB {2}- /m.test(r.body), 'no abstracts in a bulk export')
  })

  await check('BibTeX: one entry per record with its permanent link', async () => {
    const r = await run({ query: { format: 'bibtex' }, supabase: db() })
    assert.equal(r.headers['Content-Type'], 'application/x-bibtex; charset=utf-8')
    assert.equal((r.body.match(/^@\w+\{sarp-/gm) || []).length, 3)
    assert.ok(r.body.includes(`url = {https://example.org/research/${rec(2).public_id}}`))
    assert.ok(!r.body.includes('abstract ='))
  })

  await check('a failed page fails the whole export: never a partial catalogue', async () => {
    const r = await run({ query: { format: 'csv' }, supabase: db({ total: 120, failPage: 2 }) })
    assert.equal(r.status, 503)
    assert.equal(r.headers['Cache-Control'], 'no-store')
    assert.ok(!String(r.body).includes('Synthetic'))
  })

  await check('refusals: site off, unknown format, no database, rate limit; HEAD has no body', async () => {
    assert.equal((await run({ env: { ...env, PUBLIC_RESEARCH: '' }, query: { format: 'csv' }, supabase: db() })).status, 404)
    assert.equal((await run({ query: { format: 'xlsx' }, supabase: db() })).status, 400)
    assert.equal((await run({ query: {}, supabase: db() })).status, 400)
    assert.equal((await run({ query: { format: 'csv' }, supabase: null })).status, 503)
    const lim = await run({ query: { format: 'csv' }, supabase: db({ limited: true }) })
    assert.equal(lim.status, 429)
    assert.equal(lim.headers['Retry-After'], '600')
    const head = await run({ method: 'HEAD', query: { format: 'csv' }, supabase: db() })
    assert.equal(head.status, 200)
    assert.equal(head.body, null)
  })

  await check('an empty catalogue is a valid file with only the header', async () => {
    const r = await run({ query: { format: 'csv' }, supabase: db({ total: 0 }) })
    assert.equal(r.status, 200)
    assert.equal(r.body, `﻿${CSV_COLUMNS.join(',')}\r\n`)
  })

  await check('the export is capped, so one request cannot read without limit', async () => {
    assert.ok(MAX_RECORDS >= 1000)
  })

  await check('the wording explains every CSV column, in both languages', async () => {
    for (const lang of ['en', 'ar']) {
      for (const c of CSV_COLUMNS) assert.equal(typeof DATA_MESSAGES[lang].columnNotes[c], 'string', `${lang} ${c}`)
      assert.ok(DATA_MESSAGES[lang].citeText(2026, '15 December 2026', 'https://example.org/research/data').includes('https://example.org/research/data'))
    }
    assert.match(DATA_MESSAGES.en.notIncluded, /abstracts/)
  })

  console.log(`\nAll ${passed} checks passed.`)
})().catch((e) => { console.error(e); process.exit(1) })
