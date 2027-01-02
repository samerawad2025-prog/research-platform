// Hosted CI and local: built app, the submission API and confirmation database
// calls answered here, and a stand-in for Storage on 127.0.0.1:3199. One
// person deposits two theses in a row: the second form starts with their
// details and an empty file, author list and agreement. No credentials, no
// database, no external request.
const assert = require('node:assert/strict')
const http = require('node:http')
const { spawn } = require('node:child_process')
const { mkdirSync } = require('node:fs')
const { chromium } = require('playwright')
const { AGREEMENTS } = require('../lib/submission/agreements')
const { agreementText } = require('../lib/submission/agreementText')

const APP = 'http://127.0.0.1:3100'
// The interface's words (lib/i18n.jsx is JSX, so they are repeated here).
const WORDS = {
  en: {
    filled: 'Filled in from your last submission.',
    startEmpty: 'Start with an empty form',
    sameFile: 'You already submitted a file with this name and size. Check that this is the right one.',
    another: 'Submit another thesis or paper',
    anotherHint: 'Your name, contact details and choices will be filled in.',
    notResearch: 'This doesn’t look like an academic paper',
    newSubmission: 'Start a new submission',
  },
  ar: {
    filled: 'عبّأنا بياناتك من تقديمك السابق.',
    startEmpty: 'ابدأ بنموذج فارغ',
    sameFile: 'سبق أن قدّمت ملفاً بالاسم والحجم نفسيهما. تأكد أن هذا هو الملف المقصود.',
    another: 'قدّم رسالة أو ورقة أخرى',
    anotherHint: 'سنعبّئ اسمك وبيانات التواصل واختياراتك تلقائياً.',
    notResearch: 'لا يبدو هذا مستنداً أكاديمياً',
    newSubmission: 'ابدأ تقديم بحث جديد',
  },
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const json = (route, data, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) })
const pdf = (size) => {
  const bytes = Buffer.alloc(size, 0x20)
  bytes.write('%PDF-1.7\n')
  return bytes
}
const THESIS = { name: 'first-thesis.pdf', mimeType: 'application/pdf', buffer: pdf(2000) }
const NEXT = { name: 'second-thesis.pdf', mimeType: 'application/pdf', buffer: pdf(3000) }
const DEPOSITOR = { name: 'Synthetic Depositor', email: 'depositor@example.invalid', phone: '0912345678' }

const storage = () => http.createServer((req, res) => {
  const cors = {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET,HEAD,POST,PUT,OPTIONS',
    'access-control-allow-headers': req.headers['access-control-request-headers'] || '*',
  }
  if (req.method === 'OPTIONS') return res.writeHead(204, cors).end()
  req.resume()
  req.on('end', () => res.writeHead(200, { ...cors, 'content-type': 'application/json' }).end('{"Key":"papers/x","Id":"x"}'))
})

function terms(language) {
  const agreements = Object.values(AGREEMENTS)
    .filter((a) => a.language === language && agreementText(a))
    .slice(-1)
    .map((a) => ({ id: a.id, language: a.language, versionLabel: a.versionLabel, versionDate: a.versionDate, sha256: a.sha256, text: agreementText(a), bundledKnowledge: true }))
  assert.equal(agreements.length, 1, `an agreement in ${language}`)
  return {
    available: true, agreements,
    // Automatic reading is offered, so a choice of manual entry is a choice.
    processing: { decision: 'automatic', choices: ['automatic', 'manual'], terms: 'gemini_api_unpaid' },
    offer: { token: 'synthetic-offer', decision: 'automatic', expiresAt: new Date(Date.now() + 3600_000).toISOString() },
    maxFileBytes: 50 * 1024 * 1024, fileTypes: ['pdf', 'docx'],
  }
}

const paper = () => ({
  paper_id: '11111111-1111-4111-8111-111111111111',
  title: 'Groundwater recharge in the Gezira scheme', title_ar: null,
  abstract: 'A synthetic abstract.', abstract_ar: null,
  year: '2025', extraction_status: 'completed', extraction_detail: {},
  metadata_confirmed_at: null, manual_entry_source: null, submitter_role: 'authorized_depositor',
  researchers: [{ researcher_id: '22222222-2222-4222-8222-222222222222', full_name: 'First Author', author_order: 1, linkedin_url: null, linkedin_public: false, is_submitter: false }],
})

// A still picture: the page's entrance finished, read from the top.
const picture = async (page, path, options) => {
  await wait(900)
  await page.screenshot({ path, ...options })
}
const noSideScroll = async (page) => assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no horizontal scroll')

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

    for (const [lang, width] of [['en', 1280], ['ar', 390]]) {
      const t = WORDS[lang]
      const context = await browser.newContext({ viewport: { width, height: 900 } })
      await context.addCookies([{ name: 'sarp_lang', value: lang, url: APP }])
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      const intents = []
      let finalized = 0
      let shown = paper()
      await page.route('**/api/**', (route) => json(route, {}))
      await page.route('**/api/submissions/terms', (route) => json(route, terms(lang)))
      await page.route('**/api/submissions/intent', (route) => {
        intents.push(route.request().postDataJSON())
        return json(route, {
          intentId: '11111111-1111-4111-8111-111111111111', intentToken: 'synthetic-intent',
          expiresAt: new Date(Date.now() + 3600_000).toISOString(),
          processing: { decision: 'manual', offered: 'automatic', choice: 'manual', changedFromOffer: false },
          upload: { bucket: 'papers', path: 'submissions/synthetic.pdf', token: 'synthetic-upload' },
        }, 201)
      })
      await page.route('**/api/submissions/finalize', (route) => json(route, { confirmationToken: `synthetic-confirmation-${++finalized}` }))
      await page.route('**/rest/v1/rpc/get_paper_for_confirmation', (route) => json(route, shown))
      await page.route('**/rest/v1/rpc/confirm_researcher_metadata', (route) => json(route, null))

      const name = page.locator('input[autocomplete="name"]')
      const email = page.locator('input[type="email"]')
      const phone = page.locator('input[type="tel"]')
      const role = page.locator('select[required]').first()
      const authors = page.locator('[aria-labelledby="authors-legend"] input')
      const picker = page.locator('input[type="file"]')
      const accept = page.locator('form input[type="checkbox"]').last()
      const submit = page.locator('button[type="submit"]')
      const notice = page.getByText(t.filled, { exact: true })
      const warning = page.getByText(t.sameFile, { exact: true })
      const steps = page.locator('#next-steps-heading')
      const startEmpty = page.getByRole('button', { name: t.startEmpty, exact: true })

      // The first deposit, typed in full, with manual entry and abstract only.
      await page.goto(APP + '/submit')
      await page.locator('form').waitFor()
      assert.equal(await notice.count(), 0, 'nothing is filled in on a first visit')
      assert.equal(await steps.count(), 1)
      await name.fill(DEPOSITOR.name)
      await email.fill(DEPOSITOR.email)
      await phone.fill(DEPOSITOR.phone)
      await role.selectOption('authorized_depositor')
      await authors.first().fill('First Author')
      await picker.setInputFiles(THESIS)
      await page.locator('input[type="radio"][value="record_abstract"]').check()
      await page.locator('form button[class*="quietButton"]').click() // enter details manually
      await accept.check()
      await submit.click()
      await page.waitForURL('**/confirm/synthetic-confirmation-1')

      // Confirming it ends on the thank-you screen, with the next one offered.
      await page.locator('form button[type="submit"]').click()
      const again = page.locator('a[href="/submit?again=1"]')
      await again.waitFor()
      assert.equal(await again.innerText(), t.another)
      assert.equal(await page.getByText(t.anotherHint, { exact: true }).count(), 1)
      const keep = await page.locator('[data-keep-link]').boundingBox()
      assert((await again.boundingBox()).y > keep.y, 'the private link comes first')
      await noSideScroll(page)
      await page.evaluate(() => window.scrollTo(0, 0))
      await picture(page, `artifacts/ui/deposit-done-${lang}.png`, { fullPage: true })

      // The next one: who and how are filled in; what is new starts empty.
      await again.click()
      await page.waitForURL('**/submit?again=1')
      await notice.waitFor()
      await page.locator('form').waitFor()
      assert.equal(await steps.count(), 0, 'the steps are not repeated')
      assert.equal(await name.inputValue(), DEPOSITOR.name)
      assert.equal(await email.inputValue(), DEPOSITOR.email)
      assert.equal((await phone.inputValue()).replace(/\D/g, ''), DEPOSITOR.phone)
      assert.equal(await role.inputValue(), 'authorized_depositor')
      assert.equal(await page.locator('input[type="radio"][value="record_abstract"]').isChecked(), true)
      assert.equal(await authors.count(), 1)
      assert.equal(await authors.first().inputValue(), '')
      assert.equal(await picker.evaluate((el) => el.files.length), 0)
      assert.equal(await accept.isChecked(), false, 'every deposit is accepted again')
      assert.equal(await submit.isDisabled(), true)
      await noSideScroll(page)
      await picture(page, `artifacts/ui/deposit-next-${lang}.png`, { fullPage: true })

      // The same file twice is pointed out, without blocking.
      await picker.setInputFiles(THESIS)
      await warning.waitFor()
      await warning.scrollIntoViewIfNeeded()
      await picture(page, `artifacts/ui/deposit-same-file-${lang}.png`)
      await picker.setInputFiles(NEXT)
      assert.equal(await warning.count(), 0)
      await authors.first().fill('Second Author')
      await accept.check()
      await submit.click()
      await page.waitForURL('**/confirm/synthetic-confirmation-2')
      assert.equal(intents.length, 2)
      const [first, second] = intents
      for (const key of ['fullName', 'email', 'whatsapp', 'claimedRole', 'publicationSetting', 'processingChoice']) assert.equal(second[key], first[key], key)
      assert.equal(second.processingChoice, 'manual')
      assert.deepEqual(second.authors, ['Second Author'])
      assert.equal(second.file.name, NEXT.name)
      assert.equal(second.accepted, true)

      // Typing the address shows an empty form: a shared computer.
      await page.goto(APP + '/submit')
      await page.locator('form').waitFor()
      assert.equal(await notice.count(), 0)
      assert.equal(await steps.count(), 1)
      assert.equal(await name.inputValue(), '')
      assert.equal(await email.inputValue(), '')
      await picker.setInputFiles(NEXT)
      await warning.waitFor() // still known as sent from this tab

      // Someone else takes over: everything is forgotten.
      await page.goto(APP + '/submit?again=1')
      await notice.waitFor()
      await picker.setInputFiles(NEXT)
      await warning.waitFor()
      await startEmpty.click()
      assert.equal(await notice.count(), 0)
      assert.equal(await warning.count(), 0)
      assert.equal(await name.inputValue(), '')
      assert.equal(await role.inputValue(), '')
      assert.equal(await picker.evaluate((el) => el.files.length), 0)
      assert(await name.evaluate((el) => el === document.activeElement), 'focus moves to the first field')
      await page.reload()
      await page.locator('form').waitFor()
      assert.equal(await notice.count(), 0, 'forgotten for good')
      assert.equal(await name.inputValue(), '')

      // A wrong file: "Start a new submission" keeps who is depositing too.
      shown = { ...paper(), extraction_status: 'failed', document_type: 'not_research', metadata_confirmed_at: null }
      await page.goto(APP + '/confirm/synthetic-confirmation-3')
      await page.locator('h1').filter({ hasText: t.notResearch }).waitFor()
      assert.equal(await page.getByRole('link', { name: t.newSubmission, exact: true }).getAttribute('href'), '/submit?again=1')

      assert.deepEqual(errors, [])
      console.log(`ok     two deposits in a row (${lang}, ${width}px)`)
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
