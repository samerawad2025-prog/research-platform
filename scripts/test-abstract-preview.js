// The browse-page card abstract: what shows before "Read more", and the
// fetch behind it. Run: node scripts/test-abstract-preview.js
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { SNIPPET_LENGTH, previewOf, directionOf, loadAbstract } = require('../lib/public/abstractPreview')

const ID = 'abcdefghjkmn'
const reply = (status, body) => async () => ({ status, ok: status >= 200 && status < 300, json: async () => body })

let failed = 0
async function check(name, fn) {
  try { await fn(); console.log('ok   ', name) } catch (e) { failed++; console.error('FAIL ', name, '\n', e) }
}

async function main() {
  await check('the length matches what the catalogue function sends', () => {
    const sql = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'schema.sql'), 'utf8')
    const sent = sql.match(/'snippet', left\(coalesce\(.*?, ''\), (\d+)\)/)
    assert.equal(Number(sent?.[1]), SNIPPET_LENGTH)
  })
  await check('a short abstract is shown whole, with no "Read more"', () => {
    assert.deepEqual(previewOf('Water use was measured on 40 farms.'), { text: 'Water use was measured on 40 farms.', cut: false })
    assert.equal(previewOf('x'.repeat(SNIPPET_LENGTH - 1)).cut, false)
    assert.deepEqual(previewOf(undefined), { text: '', cut: false })
  })
  await check('a cut snippet ends on a whole word, not on punctuation', () => {
    const snippet = ('Firms were surveyed in Khartoum. '.repeat(20)).slice(0, SNIPPET_LENGTH - 6) + 'examin'
    const r = previewOf(snippet)
    assert.equal(r.cut, true)
    assert.ok(r.text.endsWith('…'))
    assert.ok(!r.text.includes('examin'))
    assert.ok(!/[\s.,;:]…$/.test(r.text), r.text.slice(-20))
    const arabic = 'شملت الدراسة أربعين مزرعة، '.repeat(20).slice(0, SNIPPET_LENGTH)
    assert.ok(!/[\s،]…$/.test(previewOf(arabic).text))
  })
  await check('length is counted as the database counts it', () => {
    // 279 characters, one of them outside the basic plane (two UTF-16 units).
    assert.equal(previewOf('𝛼' + 'a'.repeat(SNIPPET_LENGTH - 2)).cut, false)
  })
  await check('direction follows the first letter', () => {
    assert.equal(directionOf('2023 دراسة عن SMEs'), 'rtl')
    assert.equal(directionOf('(SMEs) دراسة'), 'ltr')
    assert.equal(directionOf(''), 'ltr')
  })
  await check('the full text is the same language as the preview', async () => {
    const record = { abstract: 'English text.', abstract_ar: 'نص عربي.' }
    let asked
    const fetchImpl = async (url, options) => { asked = [url, options.cache]; return reply(200, record)() }
    assert.deepEqual(await loadAbstract(ID, 'en', { fetchImpl }), { status: 'ok', text: 'English text.' })
    assert.deepEqual(asked, [`/api/research/${ID}`, 'no-store'])
    assert.deepEqual(await loadAbstract(ID, 'ar', { fetchImpl }), { status: 'ok', text: 'نص عربي.' })
  })
  await check('a study withdrawn since the page loaded shows as gone', async () => {
    assert.deepEqual(await loadAbstract(ID, 'en', { fetchImpl: reply(404, { error: 'Not found.' }) }), { status: 'gone' })
  })
  await check('a failed, empty or unreadable answer is an error, never a stuck state', async () => {
    for (const fetchImpl of [
      reply(503, { error: 'Temporarily unavailable.' }),
      reply(200, {}),
      reply(200, { abstract: 42 }),
      async () => { throw new TypeError('Failed to fetch') },
      async () => ({ status: 200, ok: true, json: async () => { throw new SyntaxError('bad json') } }),
      (url, { signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted')))),
    ]) assert.deepEqual(await loadAbstract(ID, 'en', { fetchImpl, timeoutMs: 20 }), { status: 'error' })
  })
  console.log(failed ? `\n${failed} check(s) failed.` : '\nAll checks passed.')
  process.exit(failed ? 1 : 0)
}
main()
