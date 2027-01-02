#!/usr/bin/env node
//
// The resumable upload (lib/submission/resumableUpload.js) against a stand-in
// Storage server that can drop the connection part way.
//
// Run: node scripts/test-resumable-upload.js

const assert = require('node:assert')
const { resumableUpload, PIECE_BYTES } = require('../lib/submission/resumableUpload')
const { classifyUpload } = require('../lib/submission/clientFlow')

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

const ENDPOINT = 'https://synthetic.supabase.co/storage/v1/upload/resumable/sign'
const SIZE = PIECE_BYTES * 2 + 1000

// `fault(request, server)` may answer in the server's place:
// { drop: bytesKept } loses the connection, { status, text } refuses.
function server(fault = () => null) {
  const s = { offset: 0, created: 0, requests: [], fault }
  s.XHR = class {
    constructor() { this.upload = {}; this.headers = {}; this.response = {} }
    open(method, url) { this.method = method; this.url = url }
    setRequestHeader(k, v) { this.headers[k] = v }
    getResponseHeader(k) { return this.response[k] ?? null }
    abort() {}
    send(body) {
      const request = { method: this.method, url: this.url, headers: this.headers, bytes: body?.size ?? 0 }
      s.requests.push(request)
      queueMicrotask(() => {
        const f = s.fault(request, s)
        if (f?.silent) return
        if (f && 'drop' in f) {
          // The browser has handed the whole piece over before it notices.
          this.upload.onprogress?.({ loaded: request.bytes })
          s.offset += f.drop
          return this.onerror()
        }
        if (f) { this.status = f.status; this.responseText = f.text || ''; return this.onload() }
        this.responseText = ''
        if (this.method === 'POST') { s.created++; s.offset = 0; this.status = 201; this.response = { Location: `${ENDPOINT}/upload-${s.created}` } }
        else if (this.method === 'HEAD') { this.status = 200; this.response = { 'Upload-Offset': String(s.offset) } }
        else if (Number(this.headers['Upload-Offset']) !== s.offset) this.status = 409
        else {
          this.upload.onprogress?.({ loaded: request.bytes })
          s.offset += request.bytes
          this.status = 204
          this.response = { 'Upload-Offset': String(s.offset) }
        }
        this.onload()
      })
    }
  }
  return s
}

function run(s, extra = {}) {
  const shares = []
  const waits = []
  const waiting = []
  const state = extra.state || {}
  const result = resumableUpload({
    file: new Blob([Buffer.alloc(SIZE)]), bucket: 'papers', path: 'intents/synthetic.pdf', token: 'signed-token',
    contentType: 'application/pdf', url: 'https://synthetic.supabase.co/', key: 'anon', state, XHR: s.XHR,
    onProgress: (x) => shares.push(x), onWaiting: (x) => waiting.push(x),
    wait: async (ms) => { waits.push(ms) }, delays: [1, 2, 3], ...extra,
  })
  return { result, shares, waits, waiting, state }
}
const methods = (s) => s.requests.map((r) => r.method).join(' ')

;(async () => {
  await check('sends 6 MB pieces with the signed token and never overwrites', async () => {
    const s = server()
    const { result, shares } = run(s)
    assert.deepStrictEqual(await result, { error: null })
    assert.strictEqual(methods(s), 'POST PATCH PATCH PATCH')
    assert.deepStrictEqual(s.requests.slice(1).map((r) => r.bytes), [PIECE_BYTES, PIECE_BYTES, 1000])
    const [create] = s.requests
    assert.strictEqual(create.url, ENDPOINT)
    assert.strictEqual(create.headers['x-signature'], 'signed-token')
    assert.strictEqual(create.headers['x-upsert'], 'false')
    assert.strictEqual(create.headers['Upload-Length'], String(SIZE))
    const meta = Object.fromEntries(create.headers['Upload-Metadata'].split(',').map((p) => p.split(' ')).map(([k, v]) => [k, atob(v)]))
    assert.deepStrictEqual(meta, { bucketName: 'papers', objectName: 'intents/synthetic.pdf', contentType: 'application/pdf' })
    assert.strictEqual(shares.at(-1), 1)
    assert.ok(shares.every((x, i) => i === 0 || x >= shares[i - 1]), 'progress never goes back')
  })

  await check('a dropped connection carries on from what the server holds', async () => {
    let patches = 0
    const s = server((r) => (r.method === 'PATCH' && ++patches === 2 ? { drop: 500 } : null))
    const { result, waiting, shares } = run(s)
    assert.deepStrictEqual(await result, { error: null })
    assert.ok(shares.includes(PIECE_BYTES / SIZE) && shares.some((x, i) => x < shares[i - 1]), 'the bar drops back to what arrived')
    assert.strictEqual(methods(s), 'POST PATCH PATCH HEAD PATCH PATCH')
    assert.strictEqual(s.requests[4].headers['Upload-Offset'], String(PIECE_BYTES + 500))
    assert.strictEqual(s.created, 1)
    assert.strictEqual(s.offset, SIZE)
    assert.ok(waiting.includes(true) && waiting.at(-1) === false, 'says it is waiting, then stops saying so')
  })

  await check('headway resets the patience, so many short drops still finish', async () => {
    const s = server((r, server_) => (r.method === 'PATCH' && server_.requests.filter((x) => x.method === 'PATCH').length <= 12 ? { drop: 1000 } : null))
    const { result } = run(s)
    assert.deepStrictEqual(await result, { error: null })
  })

  await check('no connection at all: gives up, and the next press carries on the same upload', async () => {
    let online = true
    let patches = 0
    const s = server((r) => {
      if (r.method === 'PATCH' && ++patches === 2) online = false
      return online ? null : { drop: 0 }
    })
    const first = run(s)
    const out = await first.result
    assert.strictEqual(classifyUpload(out.error), 'failed')
    assert.deepStrictEqual(first.waits, [1, 2, 3])
    assert.ok(first.state.location, 'the upload address is kept')

    online = true
    s.requests.length = 0
    assert.deepStrictEqual(await run(s, { state: first.state }).result, { error: null })
    assert.strictEqual(methods(s), 'HEAD PATCH PATCH')
    assert.strictEqual(s.created, 1)
  })

  await check('a lost last answer is not a second upload', async () => {
    let patches = 0
    const s = server((r) => (r.method === 'PATCH' && ++patches === 3 ? { drop: 1000 } : null))
    assert.deepStrictEqual(await run(s).result, { error: null })
    assert.strictEqual(methods(s), 'POST PATCH PATCH PATCH HEAD')
  })

  await check('a stalled connection is dropped and resumed', async () => {
    let patches = 0
    const s = server((r) => (r.method === 'PATCH' && ++patches === 1 ? { silent: true } : null))
    assert.deepStrictEqual(await run(s, { stallMs: 20 }).result, { error: null })
    assert.strictEqual(methods(s), 'POST PATCH HEAD PATCH PATCH PATCH')
  })

  await check('a forgotten upload is started again', async () => {
    const s = server((r) => (r.method === 'HEAD' ? { status: 404 } : null))
    assert.deepStrictEqual(await run(s, { state: { location: `${ENDPOINT}/gone` } }).result, { error: null })
    assert.strictEqual(methods(s), 'HEAD POST PATCH PATCH PATCH')
  })

  await check('refusals are not retried and read as the single upload would', async () => {
    for (const [status, text, kind] of [
      [403, 'invalid signature: jwt expired', 'linkExpired'],
      [413, 'Maximum size exceeded', 'tooLarge'],
      [409, 'The resource already exists', 'uploaded'],
    ]) {
      const s = server(() => ({ status, text }))
      const { result, waits, state } = run(s)
      assert.strictEqual(classifyUpload((await result).error), kind, text)
      assert.strictEqual(s.requests.length, 1)
      assert.deepStrictEqual(waits, [])
      assert.ok(!state.location)
    }
  })

  process.exit(failed ? 1 : 0)
})()
