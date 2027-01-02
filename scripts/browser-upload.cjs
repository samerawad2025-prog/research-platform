// Hosted CI and local: built app, the three submission API calls answered
// here, and a slow stand-in for Storage on 127.0.0.1:3199 so the browser
// really sends the file and reports real progress. No credentials, no
// database, no external request.
const assert = require('node:assert/strict')
const http = require('node:http')
const { spawn } = require('node:child_process')
const { mkdirSync } = require('node:fs')
const { chromium } = require('playwright')
const { AGREEMENTS } = require('../lib/submission/agreements')
const { agreementText } = require('../lib/submission/agreementText')

const APP = 'http://127.0.0.1:3100'
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const json = (route, data, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) })
const LOCALE_COOKIE = 'sarp_lang'
const SIZE = 12 * 1024 * 1024
const PDF = Buffer.alloc(SIZE, 0x20)
PDF.write('%PDF-1.7\n')

// What happens to the next upload: 'slow' takes it at about 3 MB a second,
// 'drop' cuts the connection part way through the second piece and stays
// down ('offline') until the test brings it back.
let behaviour = 'slow'
const uploads = []
// The one resumable upload the stand-in holds.
const held = { offset: 0, length: 0, head: '' }
const throttle = (req, bytes) => {
  req.pause()
  setTimeout(() => req.resume(), Math.ceil(bytes / (3 * 1024 * 1024) * 1000))
}
function storage() {
  return http.createServer((req, res) => {
    const cors = {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,HEAD,POST,PUT,PATCH,OPTIONS',
      'access-control-allow-headers': req.headers['access-control-request-headers'] || '*',
      'access-control-expose-headers': 'Location,Upload-Offset,Upload-Length',
    }
    if (req.method === 'OPTIONS') return res.writeHead(204, cors).end()
    const record = { method: req.method, url: req.url, headers: req.headers, bytes: 0, head: '' }
    uploads.push(record)
    if (behaviour === 'offline') return req.destroy()
    const resumable = req.url.startsWith('/storage/v1/upload/resumable/sign')
    if (resumable && req.method === 'POST') {
      held.offset = 0
      held.length = Number(req.headers['upload-length'])
      held.head = ''
      return res.writeHead(201, { ...cors, location: 'http://127.0.0.1:3199/storage/v1/upload/resumable/sign/synthetic' }).end()
    }
    if (resumable && req.method === 'HEAD') return res.writeHead(200, { ...cors, 'upload-offset': String(held.offset), 'upload-length': String(held.length) }).end()
    if (resumable) {
      assert.equal(Number(req.headers['upload-offset']), held.offset, 'a piece starts where the last one stopped')
      req.on('data', (chunk) => {
        if (held.offset === 0) held.head = chunk.subarray(0, 600).toString('latin1')
        held.offset += chunk.length
        record.bytes += chunk.length
        if (behaviour === 'drop' && held.offset > SIZE * 0.6) {
          behaviour = 'offline'
          return req.destroy()
        }
        throttle(req, chunk.length)
      })
      return req.on('end', () => res.writeHead(204, { ...cors, 'upload-offset': String(held.offset) }).end())
    }
    req.on('data', (chunk) => {
      if (record.bytes === 0) record.head = chunk.subarray(0, 600).toString('latin1')
      record.bytes += chunk.length
      throttle(req, chunk.length)
    })
    req.on('end', () => res.writeHead(200, { ...cors, 'content-type': 'application/json' }).end('{"Key":"papers/x","Id":"x"}'))
  })
}

function terms(language) {
  const agreements = Object.values(AGREEMENTS)
    .filter((a) => a.language === language && agreementText(a))
    .slice(-1)
    .map((a) => ({ id: a.id, language: a.language, versionLabel: a.versionLabel, versionDate: a.versionDate, sha256: a.sha256, text: agreementText(a), bundledKnowledge: true }))
  assert.equal(agreements.length, 1, `an agreement in ${language}`)
  return {
    available: true, agreements,
    processing: { decision: 'manual', choices: ['manual'], terms: null },
    offer: { token: 'synthetic-offer', decision: 'manual', expiresAt: new Date(Date.now() + 3600_000).toISOString() },
    maxFileBytes: 50 * 1024 * 1024, fileTypes: ['pdf', 'docx'],
  }
}

const INTENT = {
  intentId: '11111111-1111-4111-8111-111111111111', intentToken: 'synthetic-intent',
  expiresAt: new Date(Date.now() + 3600_000).toISOString(),
  processing: { decision: 'manual', offered: 'manual', choice: 'manual', changedFromOffer: false },
  upload: { bucket: 'papers', path: 'submissions/synthetic.pdf', token: 'synthetic-upload' },
}

async function fill(page, buffer = PDF) {
  const fields = page.locator('form input:not([type=hidden])')
  await page.locator('input[autocomplete="name"]').fill('Synthetic Researcher')
  await page.locator('input[type="email"]').fill('researcher@example.invalid')
  await page.locator('select[required]').first().selectOption('author')
  await page.locator('input[type="file"]').setInputFiles({ name: 'thesis.pdf', mimeType: 'application/pdf', buffer })
  await fields.and(page.locator('[type=checkbox]')).last().check()
}

async function run() {
  const mock = storage()
  await new Promise((r) => mock.listen(3199, '127.0.0.1', r))
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3100'], { stdio: 'ignore', env: process.env })
  let browser
  try {
    for (let i = 0; ; i++) {
      try { if ((await fetch(APP + '/submit')).ok) break } catch {}
      assert(i < 100, 'the app did not start')
      await wait(200)
    }
    mkdirSync('artifacts/ui', { recursive: true })
    browser = await chromium.launch()

    // Before any script has run or the terms have arrived, the page already
    // says what it is for and what happens next.
    for (const [lang, title, heading, next] of [
      ['en', 'Submit your thesis or paper | Sudanese Academic Research Platform', 'Submit your research', 'What happens next'],
      ['ar', 'قدّم رسالتك أو ورقتك البحثية | المنصة السودانية للبحث الأكاديمي', 'قدّم بحثك', 'ماذا يحدث بعد ذلك'],
    ]) {
      const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } })
      await context.addCookies([{ name: LOCALE_COOKIE, value: lang, url: APP }])
      const page = await context.newPage()
      await page.goto(APP + '/submit')
      assert.equal(await page.title(), title)
      assert.equal(await page.locator('h1').innerText(), heading)
      assert.equal(await page.locator('h2').first().innerText(), next)
      assert.equal(await page.locator('form').count(), 0, 'no form before the terms')
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no horizontal scroll')
      await wait(600) // the page's entrance fade
      await page.screenshot({ path: `artifacts/ui/submit-first-paint-${lang}.png` })
      console.log(`ok     first paint without scripts (${lang})`)
      await context.close()
    }

    for (const [lang, width] of [['en', 1280], ['ar', 390]]) {
      const context = await browser.newContext({ viewport: { width, height: 900 } })
      await context.addCookies([{ name: LOCALE_COOKIE, value: lang, url: APP }])
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      const scripts = []
      page.on('response', (r) => { if (r.request().resourceType() === 'script') scripts.push(r.text()) })
      let sendTerms
      const termsHeld = new Promise((r) => { sendTerms = r })
      let termsAsked = 0, asked
      const firstAsk = new Promise((r) => { asked = r })
      await page.route('**/api/submissions/terms', async (route) => { termsAsked++; asked(); await termsHeld; await json(route, terms(lang)) })
      // No script arrives until the agreement has been asked for, so the
      // page can only load if that request does not wait for the scripts.
      await page.route('**/_next/static/**/*.js', async (route) => { await firstAsk; await route.continue() })
      await page.route('**/api/submissions/intent', (route) => json(route, INTENT, 201))
      await page.route('**/api/submissions/finalize', (route) => json(route, { confirmationToken: 'synthetic-confirmation' }))
      await page.goto(APP + '/submit')
      await page.locator('html[lang="' + lang + '"]').waitFor()
      // While the form is on its way the footer waits below the screen, so it
      // does not jump when the form arrives.
      await page.locator('main [role="status"]').waitFor()
      assert(await page.evaluate(() => document.querySelector('footer').getBoundingClientRect().top >= window.innerHeight), 'the footer is below the screen while loading')
      // The words on screen stay the same elements when the form arrives.
      await page.locator('h1').evaluate((h) => { window.__heading = h })
      sendTerms()
      await page.locator('form').waitFor()
      assert(await page.evaluate(() => window.__heading === document.querySelector('h1')), 'the heading is not redrawn')
      assert.equal(termsAsked, 1, 'the early answer is used, not asked again')
      const loaded = (await Promise.all(scripts)).join('')
      assert(loaded.includes('uploadToSignedUrl'), 'the storage client is loaded with the page')
      assert(!loaded.includes('AuthApiError'), 'the sign-in library is not loaded with the page')

      // The connection drops part way: the page says so, waits, and carries
      // on by itself from where it stopped.
      behaviour = 'drop'
      uploads.length = 0
      await fill(page)
      await page.locator('button[type="submit"]').click()
      const bar = page.locator('progress')
      await bar.waitFor()
      await page.waitForFunction(() => { const v = document.querySelector('progress')?.value; return v > 10 && v < 90 })
      assert.match(await bar.getAttribute('aria-valuetext'), /\d+%.*12\.0/)
      assert(await page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }))), 'leaving is questioned while uploading')
      const waiting = page.locator('[role="status"]').filter({ hasText: lang === 'en' ? 'Connection lost' : 'انقطع الاتصال' })
      await waiting.waitFor()
      assert((await bar.evaluate((p) => p.value)) < 75, 'only what arrived is shown while waiting')
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no horizontal scroll')
      await bar.scrollIntoViewIfNeeded()
      await page.screenshot({ path: `artifacts/ui/upload-progress-${lang}.png` })
      const kept = held.offset
      behaviour = 'slow'
      await page.waitForURL('**/confirm/synthetic-confirmation', { timeout: 30_000 })

      // What actually reached storage: one upload, carried on, not restarted.
      assert.equal(uploads.filter((u) => u.method === 'POST').length, 1)
      assert(uploads.some((u) => u.method === 'HEAD'), 'asked how far it got')
      assert(kept > SIZE / 2)
      assert.equal(held.offset, SIZE)
      assert.equal(uploads.filter((u) => u.method === 'PATCH').reduce((n, u) => n + u.bytes, 0), SIZE, 'nothing sent twice')
      const [sent] = uploads
      assert.match(sent.url, /^\/storage\/v1\/upload\/resumable\/sign$/)
      assert.equal(sent.headers.apikey, 'placeholder-anon-key')
      assert.equal(sent.headers['x-signature'], 'synthetic-upload')
      assert.equal(sent.headers['x-upsert'], 'false')
      assert.match(held.head, /%PDF-1\.7/)
      assert.deepEqual(errors, [])
      console.log(`ok     upload progress (${lang}, ${width}px)`)
      await context.close()
    }

    // A file of 6 MB or less still goes in one request.
    {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.route('**/api/submissions/terms', (route) => json(route, terms('en')))
      await page.route('**/api/submissions/intent', (route) => json(route, INTENT, 201))
      await page.route('**/api/submissions/finalize', (route) => json(route, { confirmationToken: 'synthetic-confirmation' }))
      await page.goto(APP + '/submit')
      await page.locator('form').waitFor()
      uploads.length = 0
      await fill(page, PDF.subarray(0, 1024 * 1024))
      await page.locator('button[type="submit"]').click()
      await page.waitForURL('**/confirm/synthetic-confirmation', { timeout: 30_000 })
      assert.equal(uploads.length, 1)
      const [sent] = uploads
      assert.equal(sent.method, 'PUT')
      assert.match(sent.url, /^\/storage\/v1\/object\/upload\/sign\/papers\/submissions\/synthetic\.pdf\?token=synthetic-upload$/)
      assert.equal(sent.headers.authorization, 'Bearer placeholder-anon-key')
      assert.match(sent.headers['content-type'], /^multipart\/form-data; boundary=/)
      assert.match(sent.head, /%PDF-1\.7/)
      assert.deepEqual(errors, [])
      console.log('ok     a small file goes in one request')
      await context.close()
    }

    // Reached by a link inside the site, where no early request runs: the
    // form asks once itself, and switching language does not ask again.
    {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      let termsAsked = 0
      await page.route('**/api/submissions/terms', async (route) => { termsAsked++; await json(route, terms('en')) })
      await page.goto(APP + '/about')
      await page.locator('header nav a[href="/submit"]').click()
      await page.locator('form').waitFor()
      assert.equal(termsAsked, 1)
      await page.locator('header button[lang="ar"]').click()
      await page.locator('html[lang="ar"]').waitFor()
      await page.locator('h1').filter({ hasText: 'قدّم بحثك' }).waitFor()
      await wait(500)
      assert.equal(termsAsked, 1, 'no second request after a language switch')
      assert.deepEqual(errors, [])
      console.log('ok     arriving by a link inside the site')
      await context.close()
    }
  } finally {
    await browser?.close()
    server.kill()
    mock.closeAllConnections()
    mock.close()
  }
}
run().catch((e) => { console.error(e); process.exit(1) })
