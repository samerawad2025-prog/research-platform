#!/usr/bin/env node
//
// What the submit page downloads and asks for while loading:
//   - the storage-only client sends the same upload request as the full
//     Supabase client it replaced (lib/submission/uploadStorage.mjs);
//   - no script loaded with the page pulls the full client back in;
//   - the agreement asked for early (lib/submission/earlyTerms.js) is used
//     once, and only when it is usable.
//
// Run: node scripts/test-submit-loading.js

const assert = require('node:assert')
const fs = require('node:fs')
const path = require('node:path')
const { createClient } = require('@supabase/supabase-js')
const { EARLY_TERMS_SCRIPT, takeEarlyTerms } = require('../lib/submission/earlyTerms')

const ROOT = path.join(__dirname, '..')
let failed = 0
async function check(name, fn) {
  try {
    await fn()
    console.log(`ok     ${name}`)
  } catch (err) {
    console.error(`FAIL   ${name} — ${err.message}`)
    failed++
  }
}

// The request a client makes for one signed upload: everything but the
// x-client-info label, which only names the library.
async function uploadRequest(storage) {
  const file = new File([Buffer.from('%PDF-1.7\nsynthetic')], 'thesis.pdf', { type: 'application/pdf' })
  const { error } = await storage.from('papers').uploadToSignedUrl('submissions/synthetic.pdf', 'signed-token', file, { contentType: 'application/pdf' })
  assert.ifError(error)
}
function recorder(seen) {
  return async (input, init = {}) => {
    const headers = new Headers(init.headers)
    headers.delete('x-client-info')
    const body = []
    for (const [name, value] of init.body) body.push([name, typeof value === 'string' ? value : [value.name, value.type, await value.text()]])
    seen.push({ method: init.method, url: String(input), headers: Object.fromEntries(headers), body })
    return new Response('{"Key":"papers/submissions/synthetic.pdf"}', { status: 200, headers: { 'content-type': 'application/json' } })
  }
}

// Follows static imports and requires of this repository's own files.
function reaches(entry, wanted, seen = new Set()) {
  if (seen.has(entry)) return null
  seen.add(entry)
  const source = fs.readFileSync(entry, 'utf8').replace(/\/\/.*$/gm, '')
  const specifiers = [...source.matchAll(/(?:^\s*(?:import|export)\s[^'"]*?from\s*|^\s*import\s*|require\()\s*['"]([^'"]+)['"]/gm)].map((m) => m[1])
  for (const spec of specifiers) {
    if (spec === wanted) return [path.relative(ROOT, entry), wanted]
    if (!spec.startsWith('.')) continue
    const target = path.resolve(path.dirname(entry), spec)
    const file = ['', '.js', '.jsx', '.mjs', '/index.js'].map((ext) => target + ext).find((f) => fs.existsSync(f) && fs.statSync(f).isFile())
    if (!file || file.endsWith('.css')) continue
    const found = reaches(file, wanted, seen)
    if (found) return [path.relative(ROOT, entry), ...found]
  }
  return null
}

;(async () => {
  const { uploadStorage } = await import('../lib/submission/uploadStorage.mjs')

  for (const [kind, key] of [['a legacy anon key', 'eyJhbGciOiJIUzI1NiJ9.synthetic.anon'], ['a publishable key', 'sb_publishable_synthetic']]) {
    for (const url of ['https://synthetic.supabase.co', 'https://synthetic.supabase.co/']) {
      await check(`same upload request as the full client, ${kind}, ${url.endsWith('/') ? 'trailing slash' : 'no slash'}`, async () => {
        const before = []
        const full = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, global: { fetch: recorder(before) } })
        await uploadRequest(full.storage)
        const after = []
        await uploadRequest(uploadStorage(recorder(after), url, key))
        assert.strictEqual(after.length, 1)
        assert.deepStrictEqual(after, before)
        assert.strictEqual(after[0].method, 'PUT')
        assert.strictEqual(after[0].url, 'https://synthetic.supabase.co/storage/v1/object/upload/sign/papers/submissions/synthetic.pdf?token=signed-token')
      })
    }
  }

  await check('nothing loaded with the submit page imports the full Supabase client', () => {
    for (const entry of ['components/AcceptanceSubmissionForm.jsx', 'components/LegacySubmissionForm.jsx', 'components/SiteShell.jsx', 'components/LocaleProvider.jsx']) {
      const chain = reaches(path.join(ROOT, entry), '@supabase/supabase-js')
      assert.strictEqual(chain, null, chain && chain.join(' -> '))
    }
  })

  // The script as the page writes it, run against a stand-in window.
  const run = (fetchImpl) => {
    const win = {}
    new Function('window', 'fetch', EARLY_TERMS_SCRIPT)(win, fetchImpl)
    return win
  }
  const answer = (status, body) => async () => ({ status, json: async () => body })
  const ready = { available: true, offer: { token: 't' }, agreements: [] }

  await check('asks for the agreement without caching it, at low priority', async () => {
    const calls = []
    run(async (...args) => { calls.push(args); return { status: 200, json: async () => ready } })
    assert.deepStrictEqual(calls, [['/api/submissions/terms', { cache: 'no-store', priority: 'low' }]])
  })

  await check('a usable early answer is taken once', async () => {
    const win = run(answer(200, ready))
    assert.deepStrictEqual(await takeEarlyTerms(win), { status: 200, body: ready })
    assert.strictEqual(await takeEarlyTerms(win), null, 'the next load asks again')
  })

  await check('an error, a refusal or a page that is not JSON leaves the form to ask', async () => {
    const cases = [
      async () => { throw new TypeError('Failed to fetch') },
      answer(429, { reason: 'rate_limited' }),
      answer(503, { reason: 'database_not_ready' }),
      answer(200, { available: false, agreements: [] }),
      async () => ({ status: 200, json: async () => { throw new SyntaxError('not JSON') } }),
    ]
    for (const fetchImpl of cases) assert.strictEqual(await takeEarlyTerms(run(fetchImpl)), null)
  })

  await check('with no early request (a link inside the site) there is nothing to take', async () => {
    assert.strictEqual(await takeEarlyTerms({}), null)
    assert.strictEqual(await takeEarlyTerms(null), null)
  })

  if (failed) process.exit(1)
  console.log('All submit page loading checks passed.')
})()
