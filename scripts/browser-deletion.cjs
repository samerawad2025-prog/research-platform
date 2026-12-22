// Hosted CI only: built app, synthetic intercepted API responses.
// Deleting a submission from the review area (migration 0023), in English
// on desktop and Arabic on a phone. No real credentials or database;
// unexpected remote requests fail.
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { mkdirSync } = require('node:fs')
const { chromium } = require('playwright')
const { REVIEW_ACTIONS } = require('../lib/i18nReviewActions')
const { DELETION } = require('../lib/i18nDeletion')
const APP = 'http://127.0.0.1:3100'
const PAPER = '22222222-2222-4222-8222-222222222222'
const OTHER = '33333333-3333-4333-8333-333333333333'
const json = (route, data, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const TITLE = 'Groundwater recharge in the Gezira scheme'
const TITLE_AR = 'تغذية المياه الجوفية في مشروع الجزيرة'

function detail() {
  return {
    paper: { title: TITLE, year: 2025, submitted_at: '2026-11-02', manual_entry_source: 'researcher' },
    review: { status: 'approved' }, revision: 'r1', viewer_role: 'administrator',
    states: { confirmed: true, approval_recorded: true, publication_approved: true },
    eligibility: { record_public: true, fulltext_public: false, reasons: [], fulltext_reasons: ['setting_is_record_abstract'] },
    public_url: '/research/abcdefghjkmn', public_site_enabled: true,
    institution: {}, submitter: { claimed_role: 'author' },
    evidence: { setting: 'record_abstract', problems: [] }, acceptance: {},
    authors: [], issues: [], notes: [], events: [], approvals: [],
    metadata_check: { missing: [], advisory: [] }, duplicates: { items: [], hidden_count: 0 },
    documents: { original: {}, versions: [] }, preconditions: { ok: true, failures: [] },
  }
}
const preview = {
  paper_id: PAPER, title: TITLE, title_ar: null, year: 2025, submitted_at: '2026-11-02T09:00:00Z', file_extension: 'pdf',
  review_status: 'approved', record_public: true, public_site_enabled: true, retention_days: 30, purge_after: '2027-01-11T12:00:00Z',
  removes: { files: 2, authors: 3, extraction_runs: 1, notes: 2, issues: 0, approvals: 1, article_versions: 0, reader_permission: true, public_address: true },
}

async function run() {
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3100'], { stdio: 'ignore', env: process.env })
  let browser
  try {
    let ready = false
    for (let n = 0; n < 60; n++) {
      try { if ((await fetch(APP)).ok) { ready = true; break } } catch {}
      await wait(500)
    }
    assert.ok(ready, 'built app starts')
    browser = await chromium.launch()
    mkdirSync('artifacts/ui', { recursive: true })
    for (const [lang, width] of [['en', 1280], ['ar', 390]]) {
      const D = DELETION[lang]
      const a = REVIEW_ACTIONS[lang]
      const ctx = await browser.newContext({ viewport: { width, height: 900 } })
      await ctx.addCookies([{ name: 'sarp_lang', value: lang, url: APP }])
      await ctx.addInitScript(() => {
        localStorage.setItem('sarp-admin-auth', JSON.stringify({
          access_token: 'synthetic-access-token-for-ui-only', refresh_token: 'synthetic',
          expires_at: Math.floor(Date.now() / 1000) + 3600, expires_in: 3600, token_type: 'bearer',
          user: { id: '11111111-1111-4111-8111-111111111111', email: 'synthetic@example.invalid' },
        }))
      })
      const calls = []
      let deleted = [
        { paper_id: OTHER, title: null, title_ar: TITLE_AR, year: 2024, deleted_at: '2026-12-01T10:00:00Z', deleted_by_email: 'admin@example.invalid', reason: 'test_or_duplicate', purge_after: '2026-12-31T10:00:00Z', purge_started: false },
      ]
      const failures = []
      const page = await ctx.newPage()
      page.on('pageerror', (e) => failures.push(e.message))
      await page.route('**/*', async (route) => {
        const req = route.request(), u = new URL(req.url())
        if (u.origin !== APP) { failures.push('unexpected remote host: ' + u.hostname); return route.abort() }
        const p = u.pathname
        if (!p.startsWith('/api/admin/')) return route.continue()
        const body = req.method() === 'POST' ? req.postDataJSON() : null
        calls.push([req.method(), p.replace('/api/admin/', ''), body])
        if (p === '/api/admin/me') return json(route, { role: 'administrator', confidentiality_required: false })
        if (p === '/api/admin/institutions' || p === '/api/admin/staff') return json(route, [])
        if (p === '/api/admin/metrics-exclusion') return json(route, { ok: true })
        if (p === '/api/admin/queue') return json(route, { total: 0, items: [], role: 'administrator' })
        if (p === '/api/admin/deleted') return json(route, deleted)
        if (p === `/api/admin/reviews/${PAPER}`) return json(route, detail())
        if (p === `/api/admin/reviews/${PAPER}/deletion`) return json(route, preview)
        if (p === `/api/admin/reviews/${PAPER}/delete`) return json(route, { ok: true, deleted_at: '2026-12-12T12:00:00Z', purge_after: '2027-01-11T12:00:00Z' })
        if (p.endsWith('/restore')) { deleted = deleted.filter((x) => !p.includes(x.paper_id)); return json(route, { ok: true }) }
        if (p.endsWith('/purge')) { deleted = deleted.filter((x) => !p.includes(x.paper_id)); return json(route, { ok: true, purged: true }) }
        failures.push('unexpected admin request: ' + p)
        return json(route, { reason: 'not_found' }, 404)
      })

      // ---- Review page: confirm, cancel, delete, undo.
      await page.goto(APP + '/admin/review/' + PAPER)
      const del = page.getByRole('button', { name: D.delete, exact: true })
      await del.waitFor()
      await page.getByRole('button', { name: a.approve, exact: true }).waitFor()
      assert.equal(await page.getByRole('combobox').count(), 0, 'no dropdown until Delete is chosen')
      await del.click()
      const heading = page.getByRole('heading', { name: D.heading })
      await heading.waitFor()
      assert.equal(await heading.evaluate((el) => el === document.activeElement), true, 'focus moves to the confirmation')
      await page.getByText(TITLE, { exact: true }).last().waitFor()
      await page.getByText(D.publicNow, { exact: true }).waitFor()
      for (const x of [D.removes.files(2), D.removes.authors(3), D.removes.notes(2), D.removes.reader_permission, D.removes.public_address]) {
        assert.equal(await page.getByText(x, { exact: true }).count(), 1, x)
      }
      assert.equal(await page.getByText(D.removes.issues(0), { exact: true }).count(), 0, 'nothing that is not there is listed')
      const confirm = page.getByRole('button', { name: D.confirm, exact: true })
      assert.equal(await confirm.isDisabled(), true, 'a reason is required')
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no horizontal scroll')
      await page.screenshot({ path: `artifacts/ui/delete-confirm-${lang}.png`, fullPage: true })
      // Escape cancels and returns focus to Delete; nothing was sent.
      await page.keyboard.press('Escape')
      await heading.waitFor({ state: 'detached' })
      assert.equal(await del.evaluate((el) => el === document.activeElement), true, 'focus returns to Delete')
      assert.equal(calls.filter((c) => c[1].endsWith('/delete')).length, 0)
      // Keyboard path: open, pick a reason, submit.
      await del.press('Enter')
      await heading.waitFor()
      await page.getByLabel(D.reason).selectOption('test_or_duplicate')
      await confirm.click()
      await page.getByRole('heading', { name: D.deletedHeading }).waitFor()
      assert.deepEqual(calls.find((c) => c[1].endsWith('/delete'))[2], { reason: 'test_or_duplicate' })
      assert.equal(await page.getByRole('button', { name: a.approve, exact: true }).count(), 0, 'the review actions are gone')
      await page.screenshot({ path: `artifacts/ui/delete-done-${lang}.png`, fullPage: true })
      await page.getByRole('button', { name: D.undoAction, exact: true }).click()
      await page.getByText(D.restoredBody, { exact: true }).waitFor()
      await page.getByRole('button', { name: a.approve, exact: true }).waitFor()
      assert.ok(calls.some((c) => c[1] === `reviews/${PAPER}/restore`))

      // ---- Review list: Recently deleted, restore and delete for good.
      await page.goto(APP + '/admin')
      const summary = page.locator('[data-section="recently-deleted"] summary')
      await summary.waitFor()
      await page.getByText(D.recentCount(1)).waitFor()
      await summary.click()
      await page.getByText(TITLE_AR, { exact: true }).waitFor()
      await page.getByText(D.reasons.test_or_duplicate, { exact: true }).waitFor()
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no horizontal scroll on the list')
      await wait(600) // the disclosure opens with a short transition
      await page.screenshot({ path: `artifacts/ui/recently-deleted-${lang}.png`, fullPage: true })
      await page.getByRole('button', { name: D.purgeNow, exact: true }).click()
      await page.getByText(D.purgeConfirm, { exact: true }).waitFor()
      await page.getByRole('button', { name: D.cancel, exact: true }).click()
      assert.equal(calls.filter((c) => c[1].endsWith('/purge')).length, 0, 'cancel sends nothing')
      await page.getByRole('button', { name: D.purgeNow, exact: true }).click()
      await page.getByRole('button', { name: D.purgeAction, exact: true }).click()
      await page.getByText(D.purged, { exact: true }).waitFor()
      assert.deepEqual(calls.find((c) => c[1].endsWith('/purge'))[2], { confirm: true })
      await page.getByText(D.recentEmpty, { exact: true }).waitFor()

      assert.deepEqual(failures, [])
      await ctx.close()
      console.log(`ok     deletion flow (${lang}, ${width}px)`)
    }
  } finally {
    if (browser) await browser.close()
    server.kill()
  }
}

run().catch((err) => { console.error(err); process.exit(1) })
