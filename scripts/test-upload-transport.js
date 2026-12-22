#!/usr/bin/env node
//
// The upload transport (lib/submission/uploadTransport.js) with a stand-in
// XMLHttpRequest: what it sends, what it reports, and how it fails.
//
// Run: node scripts/test-upload-transport.js

const assert = require('node:assert')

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

let last
class FakeXHR {
  constructor() {
    this.upload = {}
    this.headers = {}
    this.aborted = false
    last = this
  }
  open(method, url) { this.method = method; this.url = url }
  setRequestHeader(k, v) { this.headers[k] = v }
  getResponseHeader(k) { return k === 'content-type' ? 'application/json' : null }
  send(body) { this.body = body }
  abort() { this.aborted = true; this.onabort?.() }
  answer(status, text) { this.status = status; this.responseText = text; this.onload() }
}

;(async () => {
  const { progressFetch } = require('../lib/submission/uploadTransport')
  const run = (shares, options = {}) =>
    progressFetch((x) => shares.push(x), { XHR: FakeXHR, ...options })('https://example.invalid/upload', {
      method: 'PUT', headers: new Headers({ apikey: 'k', Authorization: 'Bearer k' }), body: 'bytes',
    })

  await check('carries method, address, headers and body; reports progress; returns a Response', async () => {
    const shares = []
    const pending = run(shares)
    assert.deepStrictEqual([last.method, last.url, last.body], ['PUT', 'https://example.invalid/upload', 'bytes'])
    assert.deepStrictEqual(last.headers, { apikey: 'k', authorization: 'Bearer k' })
    last.upload.onprogress({ lengthComputable: true, loaded: 25, total: 100 })
    last.upload.onprogress({ lengthComputable: false, loaded: 30, total: 0 })
    last.upload.onload()
    last.answer(200, '{"Key":"papers/x"}')
    const res = await pending
    assert.deepStrictEqual(shares, [0.25, 1])
    assert.strictEqual(res.ok, true)
    assert.deepStrictEqual(await res.json(), { Key: 'papers/x' })
  })

  await check('a refusal keeps its status and message, so it is classified as before', async () => {
    const pending = run([])
    last.answer(409, '{"message":"The resource already exists"}')
    const res = await pending
    assert.strictEqual(res.status, 409)
    assert.match((await res.json()).message, /already exists/)
  })

  await check('a network failure rejects', async () => {
    const pending = run([])
    last.onerror()
    await assert.rejects(pending, /Network request failed/)
  })

  await check('a connection that stops moving is given up', async () => {
    const pending = run([], { stallMs: 20 })
    await assert.rejects(pending, /aborted|stalled/i)
    assert.strictEqual(last.aborted, true)
  })

  await check('progress keeps a slow upload alive past the stall limit', async () => {
    const pending = run([], { stallMs: 60 })
    for (let i = 1; i <= 4; i++) {
      await new Promise((r) => setTimeout(r, 30))
      last.upload.onprogress({ lengthComputable: true, loaded: i, total: 4 })
    }
    assert.strictEqual(last.aborted, false)
    last.answer(200, '{}')
    assert.strictEqual((await pending).status, 200)
  })

  if (failed) process.exit(1)
  console.log('All upload transport checks passed.')
})()
