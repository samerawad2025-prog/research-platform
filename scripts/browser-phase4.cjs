// Hosted CI only: built app, synthetic intercepted API responses.
// No real credentials or hosted database; unexpected remote requests fail.
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { mkdirSync } = require('node:fs')
const { chromium } = require('playwright')
const { KNOWLEDGE_MESSAGES } = require('../lib/i18nKnowledge')
const { REVIEW_ACTIONS } = require('../lib/i18nReviewActions')
const { ADMIN_MESSAGES } = require('../lib/i18nAdmin')
const { loadConfidentiality } = require('../lib/admin/confidentiality')
const APP = 'http://127.0.0.1:3100'
const PAPER = '22222222-2222-4222-8222-222222222222'
const TOKEN = 'a'.repeat(64)
const PUBLIC = '/research/abcdefghjkmn'
const json = (route, data, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) })
const wait = ms => new Promise(r => setTimeout(r, ms))
function scorecard(since) {
  return {
    snapshot_at: '2026-12-12T12:00:00Z', since, truncated: false,
    submissions: { started: 5, confirmed: 3, not_confirmed: 2 },
    processing: { extraction: { pending: 1, processing: 0, completed: 1, partial: 1, failed: 2 }, failure_codes: { api_error: 1, not_research: 1 }, manual_entries: 1, not_research: 1 },
    review: { pending: 2, needs_changes: 0, reviewed: 0, approved: 1, declined: 0, withdrawn: 0 },
    backlog: { awaiting_decision: 2, oldest_waiting_days: 8, needs_changes: 0 },
    reader_permission: { granted: 1, not_granted: 1, no_choice: 3 },
    activity: { page_view: 7, document_open: 0, document_download: 0, citation_export: 2 },
  }
}
function detail(status = 'approved', revision = 'r1', enabled = true) {
  const approved = status === 'approved'
  return {
    paper: { title: 'Synthetic publication workflow', year: 2026, submitted_at: '2026-01-01', manual_entry_source: 'researcher' },
    review: { status }, revision, viewer_role: 'administrator',
    states: { confirmed: true, approval_recorded: approved, publication_approved: approved },
    eligibility: { record_public: approved, fulltext_public: false, reasons: approved ? [] : ['not_approved'], fulltext_reasons: ['setting_is_record_abstract'] },
    public_url: approved && enabled ? PUBLIC : null, public_site_enabled: enabled,
    institution: {}, submitter: { claimed_role: 'author', name: 'Synthetic Sender', email: 'sender@example.invalid', whatsapp_number: '+249900000000' },
    evidence: { setting: 'record_abstract', problems: [] }, acceptance: {},
    authors: [], issues: [], notes: [], events: [], approvals: [],
    metadata_check: { missing: [], advisory: [] }, duplicates: { items: [], hidden_count: 0 },
    documents: { original: {}, versions: [] }, preconditions: { ok: true, failures: [] },
  }
}
function signIn() {
  localStorage.setItem('sarp-admin-auth', JSON.stringify({
    access_token: 'synthetic-access-token-for-ui-only', refresh_token: 'synthetic',
    expires_at: Math.floor(Date.now() / 1000) + 3600, expires_in: 3600, token_type: 'bearer',
    user: { id: '11111111-1111-4111-8111-111111111111', email: 'synthetic@example.invalid' },
  }))
}
// A phone gets its mail app, not Gmail's web compose page. It is checked in
// its own page with nothing captured first: in CI's older browser the long run
// lost its emulated touch screen part way, after full-page screenshots.
async function phoneEmail(browser) {
  const t = ADMIN_MESSAGES.en
  const ctx = await browser.newContext({ viewport: { width: 390, height: 900 }, hasTouch: true, isMobile: true })
  await ctx.addInitScript(signIn)
  const page = await ctx.newPage()
  let d = detail()
  await page.route('**/*', route => {
    const u = new URL(route.request().url())
    if (u.origin !== APP) return route.abort()
    if (u.pathname === '/api/admin/me') return json(route, { role: 'administrator', confidentiality_required: false })
    if (u.pathname === '/api/admin/institutions' || u.pathname === '/api/admin/staff') return json(route, [])
    if (u.pathname === '/api/admin/metrics-exclusion') return json(route, { ok: true })
    if (u.pathname === '/api/admin/reviews/' + PAPER) return json(route, d)
    return route.continue()
  })
  await page.goto(APP + '/admin/review/' + PAPER)
  assert.ok(await page.evaluate(() => matchMedia('(pointer: coarse)').matches), 'a touch screen is emulated')
  const tell = page.locator('[data-section="tell-h"]')
  const send = await tell.getByRole('link', { name: t.review.tellEmail, exact: true }).getAttribute('href')
  assert.ok(send.startsWith('mailto:sender@example.invalid?subject=') && send.includes('&body='), 'the phone gets the whole message')
  assert.equal(await tell.locator('a').count(), 2)
  d = detail('pending', 'r9')
  d.follow_up = true
  await page.reload()
  const followUp = await page.getByRole('link', { name: t.review.followUpEmail, exact: true }).getAttribute('href')
  assert.equal(followUp, 'mailto:sender@example.invalid?subject=' + encodeURIComponent(t.review.followUpSubject))
  assert.equal(await page.getByRole('link', { name: t.review.tellOtherMail, exact: true }).count(), 0)
  await ctx.close()
  console.log('PASS email links on a phone')
}
// Several studies wait: "Approve and next" moves down the list, and stays put
// whenever the approval did not make the study public.
async function reviewInTurn(browser, lang, width) {
  const t = ADMIN_MESSAGES[lang], a = REVIEW_ACTIONS[lang]
  const ids = ['aaaaaaaa', 'bbbbbbbb', 'cccccccc', 'dddddddd'].map((x) => `${x}-2222-4222-8222-222222222222`)
  const [A, B, C, D] = ids
  const titles = { [A]: 'Study A on water', [B]: 'Study B on schools', [C]: 'Study C on health', [D]: 'Study D on roads' }
  const day = { [A]: 4, [B]: 3, [C]: 2, [D]: 1 }
  const status = Object.fromEntries(ids.map((id) => [id, 'pending']))
  const embargoed = new Set([C])
  let listFails = true, listDelay = 0
  const saves = []
  const ctx = await browser.newContext({ viewport: { width, height: 900 } })
  await ctx.addCookies([{ name: 'sarp_lang', value: lang, url: APP }])
  await ctx.addInitScript(signIn)
  const page = await ctx.newPage()
  const failures = []
  page.on('pageerror', (e) => failures.push(e.message))
  const study = (id) => {
    const d = detail(status[id], 'rev-' + status[id])
    d.paper = { ...d.paper, title: titles[id], submitted_at: `2027-01-0${day[id]}T10:00:00+00:00` }
    if (embargoed.has(id) && status[id] === 'approved') {
      d.eligibility = { record_public: false, fulltext_public: false, reasons: ['embargo'], fulltext_reasons: [] }
      d.public_url = null
    }
    return d
  }
  await page.route('**/*', async (route) => {
    const req = route.request(), u = new URL(req.url())
    if (u.origin !== APP) return route.abort()
    const path = u.pathname.replace('/api/admin/', '')
    if (path === 'me') return json(route, { role: 'administrator', confidentiality_required: false })
    if (path === 'institutions' || path === 'staff') return json(route, [])
    if (path === 'metrics-exclusion') return json(route, { ok: true })
    if (path === 'queue') {
      assert.equal(u.searchParams.get('status'), 'pending')
      assert.equal(u.searchParams.get('confirmed'), 'yes')
      if (listFails) return json(route, { reason: 'database_not_ready' }, 503)
      if (listDelay) await wait(listDelay)
      const items = ids.filter((id) => status[id] === 'pending').map((id) => ({ paper_id: id, title: titles[id], submitted_at: `2027-01-0${day[id]}T10:00:00+00:00`, status: 'pending', states: { confirmed: true }, institution: {} }))
      return json(route, { total: items.length, items })
    }
    const id = ids.find((x) => path === 'reviews/' + x || path === `reviews/${x}/decision`)
    if (id && path.endsWith('/decision')) {
      saves.push({ id, ...req.postDataJSON() })
      status[id] = saves.at(-1).decision
      await wait(500)
      return json(route, { ok: true, status: status[id], revision: 'rev-' + status[id] })
    }
    if (id) {
      if (status[id] === 'approved') await wait(600) // long enough to see the check before moving on
      return json(route, study(id))
    }
    return route.continue()
  })
  const decision = page.locator('[data-section="decision"]')
  const arrival = page.locator('[data-arrival]')
  // The link at the top; the phone bar offers the same once a study is settled.
  const next = (n) => page.getByRole('navigation', { name: a.waitingNav }).getByRole('link', { name: new RegExp('^' + a.nextWaiting(n).replace(/[()]/g, '\\$&')) })
  const heading = (name) => page.getByRole('heading', { level: 1, name, exact: true })
  const approveAndNext = decision.getByRole('button', { name: a.approveNext, exact: true })
  const approve = decision.getByRole('button', { name: a.approve, exact: true })
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
  const opensAtTop = async (title) => {
    await heading(title).waitFor()
    await approve.waitFor()
    assert.equal(await page.evaluate(() => scrollY), 0, 'the next study opens at its top')
  }
  // Follows a link while scrolled right down, without Playwright scrolling to it.
  const followFromBottom = async (link) => {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await link.evaluate((el) => el.click())
  }

  // The list cannot be read: the review still works, and says so.
  await page.goto(APP + '/admin/review/' + A)
  await page.getByText(a.waitingUnknown, { exact: false }).waitFor()
  assert.equal(await approve.count(), 1)
  assert.equal(await approveAndNext.count(), 0)
  listFails = false
  await page.getByRole('button', { name: t.retry, exact: true }).click()
  await next(3).waitFor()
  assert.equal(await approveAndNext.count(), 0, 'buttons already on screen do not move')
  // A slow list does not hold the page, and does not move the buttons either.
  listDelay = 2500
  await page.reload()
  await approve.waitFor()
  await next(3).waitFor()
  assert.equal(await approveAndNext.count(), 0)
  listDelay = 0
  await page.reload()
  await approveAndNext.waitFor()
  assert.equal(await approve.count(), 1, 'staying on the study is still possible')
  assert.ok(await fits(), 'review fits the screen')
  await page.screenshot({ path: 'artifacts/ui/admin-next-' + lang + '.png' })

  await approveAndNext.click()
  await page.getByText(a.openingNext, { exact: true }).waitFor()
  await heading(titles[B]).waitFor()
  assert.equal(new URL(page.url()).pathname, '/admin/review/' + B)
  // Buttons wait a moment, so a second tap cannot approve this one too.
  assert.equal(await approveAndNext.isDisabled(), true)
  assert.deepEqual(saves.map((x) => x.id), [A])
  assert.ok((await arrival.textContent()).includes(titles[A]))
  assert.equal(await arrival.getByRole('link', { name: a.view, exact: true }).getAttribute('href'), PUBLIC)
  assert.ok(await arrival.evaluate((el) => el === document.activeElement), 'the change of screen is announced')
  await next(2).waitFor()
  assert.ok(await fits(), 'the next study fits the screen')
  await page.screenshot({ path: 'artifacts/ui/admin-next-arrived-' + lang + '.png' })

  // Back to the one just approved, straight onto its message card.
  await arrival.getByRole('button', { name: a.tell, exact: true }).click()
  await heading(titles[A]).waitFor()
  await page.locator('#tell-h').waitFor()
  await page.waitForFunction(() => document.activeElement?.id === 'tell-h')
  assert.equal(await arrival.count(), 0)
  // Down at the message on a phone, the next study is still within reach.
  if (width < 768) await page.locator('[data-quick-bar]').getByRole('link', { name: a.nextWaiting(3), exact: true }).click()
  else await next(3).click()
  await opensAtTop(titles[B])

  // Approve and stay: the list moves on only when asked.
  await approve.click()
  await page.getByText(a.saved.approved, { exact: true }).waitFor()
  if (width < 768) {
    // Scrolled past the card on a phone, the next study stays within reach.
    await page.setViewportSize({ width, height: 420 })
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await page.locator('[data-quick-bar]').getByRole('link', { name: a.nextWaiting(2), exact: true }).waitFor()
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(() => window.scrollTo(0, 0))
  }
  await followFromBottom(decision.getByRole('link', { name: new RegExp(a.next + '.*' + titles[C]) }))
  await opensAtTop(titles[C])
  assert.equal(await arrival.count(), 0)

  // Approved but under embargo, so not public: stay and say why.
  await approveAndNext.click()
  await page.getByText(t.review.reasons.embargo, { exact: true }).waitFor()
  assert.equal(new URL(page.url()).pathname, '/admin/review/' + C)
  await page.getByText(a.saved.approved, { exact: true }).waitFor()
  await followFromBottom(decision.getByRole('link', { name: new RegExp(titles[D]) }))
  await opensAtTop(titles[D])

  // The last one: nothing to move on to, and it says so.
  assert.equal(await approveAndNext.count(), 0)
  await approve.click()
  await page.getByText(a.noneWaiting, { exact: true }).waitFor()
  assert.deepEqual(saves.map((x) => x.id), ids)
  assert.deepEqual(saves.map((x) => x.decision), ['approved', 'approved', 'approved', 'approved'])
  assert.ok(await fits(), 'the last study fits the screen')
  assert.deepEqual(failures, [])
  console.log('PASS review one after another ' + lang + ' at ' + width + 'px')
  await ctx.close()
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
      const ctx = await browser.newContext({ viewport: { width, height: 900 } })
      await ctx.addCookies([{ name: 'sarp_lang', value: lang, url: APP }])
      await ctx.addInitScript(signIn)
      let granted = false
      const scorecardQueries = []
      let d = detail(), saves = [], publication = 'published', publicationCalls = 0
      const failures = []
      const passwordChanges = []
      const page = await ctx.newPage()
      page.on('pageerror', e => failures.push(e.message))
      await page.route('**/*', async route => {
        const req = route.request(), u = new URL(req.url())
        if (u.origin === 'http://127.0.0.1:3199') {
          if (u.pathname.endsWith('/get_paper_for_confirmation')) return json(route, {
            paper_id: PAPER, title: 'Synthetic study', year: 2026, metadata_confirmed_at: '2026-01-01',
            extraction_status: 'completed', researchers: [{ full_name: 'Synthetic Author', author_order: 1 }],
            extraction_detail: {}, automatic_processing: false,
          })
          if (u.pathname.endsWith('/confirm_researcher_metadata')) return json(route, { ok: true })
          if (u.pathname === '/auth/v1/token') {
            const sent = req.postDataJSON()
            if (sent.password !== 'first-password-1') return json(route, { code: 'invalid_credentials', msg: 'Invalid login credentials' }, 400)
            return json(route, { access_token: 'synthetic-access-token-for-ui-only', refresh_token: 'synthetic', expires_in: 3600, token_type: 'bearer', user: { id: '11111111-1111-4111-8111-111111111111', email: sent.email } })
          }
          if (u.pathname === '/auth/v1/user') {
            passwordChanges.push(req.postDataJSON()?.password)
            return json(route, { id: '11111111-1111-4111-8111-111111111111', email: 'synthetic@example.invalid' })
          }
          failures.push('unexpected database request: ' + u.pathname)
          return route.abort()
        }
        if (u.origin !== APP) { failures.push('unexpected remote host: ' + u.hostname); return route.abort() }
        if (u.pathname === '/api/admin/me') return json(route, { role: 'administrator', confidentiality_required: false })
        if (u.pathname === '/api/admin/institutions' || u.pathname === '/api/admin/staff') return json(route, [])
        if (u.pathname === '/api/admin/metrics-exclusion') return json(route, { ok: true })
        if (u.pathname === '/api/admin/scorecard') {
          scorecardQueries.push(u.searchParams.get('since'))
          return json(route, scorecard(u.searchParams.get('since')))
        }
        if (u.pathname === '/api/admin/reviews/' + PAPER) return json(route, d)
        if (u.pathname === '/api/admin/reviews/' + PAPER + '/files/check') return json(route, { checked: true, comments: 3, tracked: true })
        if (u.pathname === '/api/admin/queue') return json(route, { total: 1, items: [{ paper_id: PAPER, submitted_at: '2026-01-01', title: null, status: 'pending', states: { confirmed: false }, institution: {}, follow_up: true }] })
        if (u.pathname.endsWith('/decision')) {
          saves.push(req.postDataJSON())
          const wanted = saves.at(-1).decision
          d = detail(wanted === 'reopen' ? 'pending' : wanted, 'r' + (saves.length + 1))
          await wait(700) // long enough to see the pressed button working
          return json(route, { ok: true, status: d.review.status, revision: d.revision })
        }
        if (u.pathname === '/api/knowledge') {
          const b=req.postDataJSON()
          assert.equal(b.token,TOKEN)
          assert.ok(!req.headers().referer)
          if(b.granted!==undefined)granted=b.granted
          return json(route,{granted,text:'Synthetic optional permission',hash:'b'.repeat(64),version:'synthetic'})
        }
        if (u.pathname === '/api/submissions/publication-status') {
          publicationCalls++
          assert.deepEqual(req.postDataJSON(), { token: TOKEN })
          assert.ok(!req.headers().referer, 'private URL is not sent as referrer')
          return publication === 'error' ? json(route, { reason: 'unavailable' }, 503) :
            json(route, { state: publication, publicUrl: publication === 'published' ? PUBLIC : null,
              ...(publication === 'published' && { record: { public_id: PUBLIC.split('/').pop(), title: 'Synthetic study', title_ar: null, year: 2026, institution: null, authors: [{ name: 'Synthetic Author' }] } }) })
        }
        if (u.pathname === PUBLIC) {
          assert.ok(!req.headers().referer, 'public navigation contains no private referrer')
          return route.fulfill({ contentType: 'text/html', body: '<h1>Synthetic public record</h1>' })
        }
        return route.continue()
      })
      const t = ADMIN_MESSAGES[lang]
      await page.goto(APP + '/admin/review/' + PAPER)
      const a = REVIEW_ACTIONS[lang]
      // The phone bar repeats the forward step once the card has scrolled away.
      const approve = page.getByRole('button',{name:a.approve,exact:true}).first()
      const busy = page.locator('[data-section="decision"] button[aria-busy="true"]')
      await page.getByRole('link',{name:t.review.publicLinkOpen,exact:true}).waitFor()
      assert.equal(await approve.count(),0,'an approved record does not offer Approve again')
      assert.equal(await page.getByRole('combobox').count(),0,'default view has no dropdowns')
      assert.equal(await page.getByRole('textbox').count(),0,'default view has no text inputs')
      assert.equal(await page.getByText(t.review.notNotified,{exact:true}).count(),0)
      assert.equal(await page.getByText(t.review.isPublic,{exact:true}).isVisible(),true)
      await page.getByRole('button',{name:a.edit,exact:true}).click()
      for(const id of ['hi-h','nt-h','is-h','au-h'])assert.equal(await page.locator('[data-section="'+id+'"]').count(),0)
      assert.equal(await page.getByText(t.review.versionsHeading,{exact:true}).count(),0)
      assert.equal(await page.locator('[data-section="rc-h"]').count(),0)
      assert.equal(await page.locator('[data-section="as-h"]').count(),0)
      await page.getByRole('button',{name:a.done,exact:true}).click()
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.screenshot({path:'artifacts/ui/admin-'+lang+'.png',fullPage:true})
      // Staff replace the first password an administrator gave them.
      const pw = t.password
      await page.getByRole('button', { name: pw.heading, exact: true }).click()
      const current = page.getByLabel(pw.current, { exact: true }), next = page.getByLabel(pw.next(10), { exact: true }), again = page.getByLabel(pw.again, { exact: true })
      const save = page.getByRole('button', { name: pw.submit, exact: true })
      await current.fill('wrong-password-1'); await next.fill('second-password-2'); await again.fill('second-password-3'); await save.click()
      await page.getByText(pw.mismatch, { exact: true }).waitFor()
      await again.fill('second-password-2'); await save.click()
      await page.getByText(pw.wrongCurrent, { exact: true }).waitFor()
      assert.equal(passwordChanges.length, 0, 'nothing changes without the current password')
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'password panel fits viewport')
      await page.screenshot({ path: 'artifacts/ui/admin-password-' + lang + '.png' })
      await current.fill('first-password-1'); await save.click()
      await page.getByText(pw.done, { exact: true }).waitFor()
      assert.deepEqual(passwordChanges, ['second-password-2'])
      await page.getByRole('button', { name: pw.close, exact: true }).click()
      // A public study offers a ready message for its sender: the public page
      // and the submission page, never anything private.
      const tell = page.locator('[data-section="tell-h"]')
      for (const href of await tell.locator('a').evaluateAll((links) => links.map((l) => l.getAttribute('href')))) {
        const sent = decodeURIComponent(href)
        assert.match(sent, /^(https:\/\/wa\.me\/249900000000\?text=|https:\/\/mail\.google\.com\/mail\/\?view=cm&fs=1&tf=cm&to=sender@example\.invalid&su=|mailto:sender@example\.invalid\?subject=)/)
        // A mail link too long for Windows carries the subject only.
        if (!sent.startsWith('mailto:') || sent.includes('&body=')) assert.ok(sent.includes(APP + PUBLIC) && sent.includes(APP + '/submit'), 'message links the public and submission pages')
        assert.ok(!sent.includes(TOKEN) && !sent.includes(PAPER) && !sent.includes('/confirm'), 'no private address in the message')
      }
      // A computer gets WhatsApp, Gmail and the mail program.
      assert.equal(await tell.locator('a').count(), 3)
      await page.screenshot({ path: 'artifacts/ui/admin-tell-' + lang + '.png' })
      if (lang === 'en') {
        // A message too long for a computer's mail link is copied instead.
        await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: APP })
        await tell.getByRole('button', { name: 'العربية', exact: true }).click()
        const other = tell.getByRole('link', { name: t.review.tellOtherMail, exact: true })
        assert.ok(!decodeURIComponent(await other.getAttribute('href')).includes('body='))
        await other.click()
        await tell.getByText(t.review.tellPaste, { exact: true }).waitFor()
        assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await tell.locator('textarea').inputValue())
        await tell.getByRole('button', { name: 'English', exact: true }).click()
      }
      // Notes inside a full-text file are flagged above the decision.
      const notes = page.locator('[data-hidden-content]')
      assert.equal(await notes.count(), 0, 'no file check unless full text may be published')
      d.evidence.setting = 'record_abstract_fulltext'
      await page.reload()
      await notes.waitFor()
      assert.ok((await notes.textContent()).includes(t.review.hiddenComments(3)))
      d.evidence.setting = 'record_abstract'
      await page.reload()
      await approve.or(page.getByRole('button', { name: a.archive, exact: true })).first().waitFor()
      // Removing an existing public approval requires confirmation.
      await page.getByRole('button',{name:a.archive,exact:true}).click()
      assert.equal(saves.length,0)
      await page.getByRole('button',{name:t.cancel,exact:true}).click()
      assert.equal(saves.length,0)
      await page.getByRole('button',{name:a.archive,exact:true}).click()
      await page.getByRole('button',{name:a.confirm,exact:true}).click()
      await busy.first().waitFor() // the pressed button says it is working
      await page.getByText(a.saved.withdrawn,{exact:true}).waitFor()
      assert.equal(saves[0].decision,'withdrawn')
      assert.equal(saves[0].expectedRevision,'r1')
      // Archived is not a dead end: it is reopened, then approved.
      await page.getByRole('heading',{name:t.status.withdrawn,exact:true}).waitFor()
      await page.getByRole('button',{name:a.reopen,exact:true}).first().click()
      await page.getByText(a.saved.reopen,{exact:true}).waitFor()
      assert.equal(saves[1].decision,'reopen')
      await approve.click()
      await busy.first().waitFor()
      await page.getByText(a.saved.approved,{exact:true}).waitFor()
      await page.getByRole('heading',{name:t.status.approved,exact:true}).waitFor()
      assert.equal(saves.length,3)
      assert.equal(saves[2].decision,'approved')
      await page.getByRole('button',{name:a.decline,exact:true}).click()
      await page.getByRole('button',{name:a.confirm,exact:true}).click()
      await page.getByText(a.saved.declined,{exact:true}).waitFor()
      assert.equal(saves[3].decision,'declined')
      assert.equal(await page.getByText(t.review.notNotified,{exact:true}).count(),0)
      // Depositor authority and file selection appear only when approval needs them.
      d=detail('pending','r4');d.submitter.claimed_role='authorized_depositor'
      await page.reload();await approve.waitFor();await approve.click()
      await page.getByRole('textbox',{name:a.authorityPrompt,exact:true}).waitFor()
      assert.equal(saves.length,4,'authority is never assumed by clicking Approve')
      d=detail('pending','r5');d.evidence.setting='record_abstract_fulltext'
      await page.reload();await approve.waitFor();await approve.click()
      await page.getByRole('button',{name:a.useOriginal,exact:true}).waitFor()
      assert.equal(saves.length,4,'original file is never selected without review')
      // A disabled catalogue never claims an eligible record is public.
      d = detail('approved', 'r3', false)
      await page.reload()
      await page.getByText(t.review.notPublic, { exact: true }).waitFor()
      assert.equal(await page.getByRole('link', { name: t.review.publicLinkOpen, exact: true }).count(), 0)
      await page.getByRole('button',{name:a.edit,exact:true}).click()
      assert.equal(await page.getByText(t.review.publicLinkOff, { exact: true }).isVisible(), true)

      // A file we could not read: flagged in the queue, with a way to reach the sender.
      d = detail('pending', 'r7')
      d.follow_up = true
      d.states.confirmed = false
      d.submitter.email = 'synthetic.sender@example.invalid'
      await page.goto(APP + '/admin')
      await page.getByText(t.queue.notRead, { exact: true }).waitFor()
      // Filters are folded away on a phone and always open on a wide screen.
      const status = page.getByRole('combobox', { name: t.queue.status })
      const toggle = page.getByRole('button', { name: t.queue.filters, exact: true })
      assert.equal(await status.isVisible(), width > 576)
      assert.equal(await toggle.isVisible(), width <= 576)
      if (width <= 576) {
        await toggle.click()
        await status.selectOption('pending')
        await page.getByRole('button', { name: t.queue.apply, exact: true }).click()
        await status.waitFor({ state: 'hidden' })
        assert.equal(await page.getByRole('button', { name: t.queue.filters + ' (1)', exact: true }).getAttribute('aria-expanded'), 'false')
      }
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'queue fits viewport')
      await page.screenshot({path:'artifacts/ui/admin-queue-'+lang+'.png',fullPage:true})
      await page.getByRole('link', { name: t.queue.untitled, exact: true }).click()
      await page.getByText(t.review.followUp, { exact: true }).waitFor()
      const mail = await page.getByRole('link', { name: t.review.followUpEmail, exact: true }).getAttribute('href')
      const mailto = 'mailto:synthetic.sender@example.invalid?subject=' + encodeURIComponent(t.review.followUpSubject)
      assert.equal(mail, 'https://mail.google.com/mail/?view=cm&fs=1&tf=cm&to=synthetic.sender%40example.invalid&su=' + encodeURIComponent(t.review.followUpSubject))
      assert.equal(await page.getByRole('link', { name: t.review.tellOtherMail, exact: true }).getAttribute('href'), mailto)
      assert.equal(await page.getByRole('heading', { name: t.review.unconfirmedHeading, exact: true }).count(), 1)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'follow-up notice fits viewport')

      // Pilot scorecard: administrator navigation, counts, date filter, text copy.
      const sc=t.scorecard
      await page.getByRole('link',{name:t.nav.scorecard,exact:true}).click()
      await page.getByRole('heading',{name:sc.heading,exact:true}).waitFor()
      await page.getByText(sc.completion(3,5),{exact:true}).waitFor()
      assert.equal(await page.getByText(sc.days(8),{exact:true}).count(),1,'oldest waiting age shown')
      assert.equal(await page.getByText(sc.failure.not_research,{exact:true}).count(),1,'failure reasons named in words')
      assert.ok((await page.locator('pre').innerText()).includes(sc.cohortAll))
      await page.getByLabel(sc.since,{exact:true}).fill('2026-12-01')
      await page.getByRole('button',{name:sc.apply,exact:true}).click()
      await page.getByText(sc.cohortSince('2026-12-01'),{exact:false}).first().waitFor()
      assert.deepEqual(scorecardQueries,[null,'2026-12-01'])
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'scorecard fits viewport')
      await page.screenshot({path:'artifacts/ui/scorecard-'+lang+'.png',fullPage:true})

      const kt=KNOWLEDGE_MESSAGES[lang]
      publication='not_public'
      await page.goto(APP + '/confirm/' + TOKEN)
      const view=page.getByRole('link',{name:kt.viewResearch,exact:true})
      await view.waitFor()
      assert.equal(await page.locator('section[aria-labelledby="publication-status-heading"]').count(),0)
      assert.equal(await page.getByRole('heading',{name:kt.permission,exact:true}).count(),0)
      assert.equal(await page.getByRole('button', {name:lang==='ar'?'تأكيد هذه التفاصيل':'Confirm these details', exact:true}).count(),0)
      await page.getByRole('button',{name:kt.editDetails,exact:true}).click()
      await page.getByRole('button',{name:lang==='ar'?'تأكيد هذه التفاصيل':'Confirm these details',exact:true}).waitFor()
      await page.reload()
      await view.waitFor()
      assert.equal(await view.getAttribute('referrerpolicy'),'no-referrer')
      await page.screenshot({path:'artifacts/ui/completion-'+lang+'.png',fullPage:true})
      await view.click()
      await page.getByRole('heading',{name:'Synthetic study',exact:true}).waitFor()
      await page.getByText(kt.pending,{exact:true}).waitFor()
      assert.ok(await page.getByText(kt.onlyYou,{exact:true}).isVisible())
      assert.equal(await page.locator('meta[name="robots"]').getAttribute('content').then(x=>x.includes('noindex')),true)
      await page.getByText(kt.publicPreview,{exact:true}).click()
      assert.equal(await page.locator('#own-research-title').count(),1)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.screenshot({path:'artifacts/ui/private-catalogue-'+lang+'.png',fullPage:true})
      await page.getByText(kt.researchSettings,{exact:true}).click()
      const consent=page.getByRole('checkbox',{name:kt.agree,exact:true})
      await consent.waitFor()
      assert.equal(await consent.isChecked(),false)
      await consent.check()
      await page.getByRole('button',{name:kt.enable,exact:true}).click()
      await page.getByText(kt.enabled,{exact:true}).waitFor()
      assert.equal(await page.getByRole('button',{name:kt.revoke,exact:true}).isVisible(),false)
      await page.getByText(kt.manage,{exact:true}).click()
      await page.getByRole('button',{name:kt.revoke,exact:true}).click()
      await page.getByRole('button',{name:kt.enable,exact:true}).waitFor()
      assert.equal(granted,false)
      publication='error'
      await page.reload()
      await page.getByText(kt.statusUnavailable,{exact:true}).waitFor()
      assert.equal(await page.getByText(kt.pending,{exact:true}).count(),0)
      publication='published'
      await page.reload()
      const link=page.getByRole('link',{name:kt.openPublished,exact:true})
      await link.waitFor()
      assert.equal(await link.getAttribute('href'),PUBLIC)
      assert.equal(await link.getAttribute('referrerpolicy'),'no-referrer')
      assert.ok(publicationCalls>=3)
      assert.equal(await page.getByText(kt.publicPreview,{exact:true}).count(),0,'no draft preview once published')
      assert.ok(await page.getByText(kt.onlyYouPublished,{exact:true}).isVisible())
      // The author can share the public address and print the deposit record
      // from here; no outgoing link carries the private token.
      const shares = await page.locator('a[data-share]').evaluateAll(links => links.map(l => decodeURIComponent(l.href)))
      assert.equal(shares.length, 5)
      assert.ok(shares.every(h => h.includes(APP + PUBLIC) && !h.includes(TOKEN)))
      assert.equal(await page.locator('a[href="' + PUBLIC + '/deposit"]').getAttribute('referrerpolicy'), 'no-referrer')
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.screenshot({path:'artifacts/ui/author-published-'+lang+'.png',fullPage:true})
      await link.click()
      await page.getByRole('heading',{name:'Synthetic public record'}).waitFor()
      await page.goto(APP)
      await page.getByRole('link', { name: lang === 'ar' ? 'تصفّح البحوث' : 'Browse research', exact: true }).first().waitFor()
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'landing fits viewport')
      await page.screenshot({ path: 'artifacts/ui/home-' + lang + '.png', fullPage: true })
      // The volunteer commitment (approved Version 1) is shown as formatted
      // text, in the reader's language, before anything else opens.
      const version = loadConfidentiality('volunteer-confidentiality-2026-12-31')
      let agreed = false
      const acknowledged = []
      // Registered last, so these win over the administrator answers above.
      await page.route(APP + '/api/admin/me', route => json(route, { role: 'volunteer', confidentiality_required: true, acknowledged: agreed }))
      await page.route(APP + '/api/admin/confidentiality', route => json(route, { required: true, acknowledged: agreed, version: { id: version.id, label: version.versionLabel, date: version.versionDate, texts: version.texts } }))
      await page.route(APP + '/api/admin/confidentiality/acknowledge', route => { acknowledged.push(route.request().postDataJSON()); agreed = true; return json(route, { ok: true }) })
      await page.goto(APP + '/admin')
      const commitment = page.getByRole('region', { name: t.confidentiality.textRegion })
      await commitment.waitFor()
      assert.equal(await commitment.getByRole('listitem').count(), 8)
      assert.equal(await commitment.getByRole('heading', { level: 2 }).count(), 1, 'headings follow the page title')
      assert.ok(!/##|\*\*/.test(await commitment.innerText()), 'formatted text, not raw markup')
      assert.equal(await commitment.getAttribute('dir'), lang === 'ar' ? 'rtl' : 'ltr')
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'commitment fits viewport')
      await page.screenshot({ path: 'artifacts/ui/admin-commitment-' + lang + '.png', fullPage: true })
      await page.getByRole('button', { name: t.confidentiality.submit, exact: true }).click()
      await commitment.waitFor({ state: 'detached' })
      assert.deepEqual(acknowledged, [{ versionId: version.id, language: lang }])
      assert.deepEqual(failures, [])
      console.log('PASS publication workflow ' + lang + ' at ' + width + 'px')
      await ctx.close()
    }
    await phoneEmail(browser)
    await reviewInTurn(browser, 'en', 1280)
    await reviewInTurn(browser, 'ar', 360)
    // Actual route shell: bad input is rejected and never cached.
    const bad = await fetch(APP + '/api/submissions/publication-status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: 'bare-paper-id' }) })
    assert.equal(bad.status, 400)
    assert.equal(bad.headers.get('cache-control'), 'no-store')
    assert.match(bad.headers.get('x-robots-tag'), /noindex/)
  } finally {
    if (browser) await browser.close()
    server.kill('SIGTERM')
  }
}
run().catch(e => { console.error(e); process.exitCode = 1 })
