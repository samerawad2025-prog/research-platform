// Hosted CI and local: built app, the confirmation page's database calls
// answered here. Corrections typed and not confirmed survive a reload in
// the same tab; on a phone, Enter never confirms, a failed check leads to
// its field, and long text stays in view. No credentials, no database, no
// external request.
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { mkdirSync } = require('node:fs')
const { chromium } = require('playwright')

const APP = 'http://127.0.0.1:3100'
const TOKEN = 'synthetic-confirmation-token-0123456789'
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const json = (route, data) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(data) })
const paper = (year) => ({
  paper_id: '11111111-1111-4111-8111-111111111111',
  title: 'Groundwater recharge in the Gezira scheme', title_ar: null,
  abstract: 'A synthetic abstract.', abstract_ar: null,
  year, extraction_status: 'completed', extraction_detail: {},
  metadata_confirmed_at: null, manual_entry_source: null,
  researchers: [{ researcher_id: '22222222-2222-4222-8222-222222222222', full_name: 'Synthetic Researcher', author_order: 1, linkedin_url: null, linkedin_public: false, is_submitter: true }],
})
const TYPED = 'Corrected title: groundwater recharge'

async function run() {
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
      const context = await browser.newContext({ viewport: { width, height: 900 } })
      await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: APP })
      await context.addCookies([{ name: 'sarp_lang', value: lang, url: APP }])
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('dialog', (d) => d.accept()) // the leave-page question on reload
      let year = 2025
      let confirms = 0
      await page.route('**/rest/v1/rpc/get_paper_for_confirmation', (route) => json(route, paper(year)))
      await page.route('**/rest/v1/rpc/confirm_researcher_metadata', (route) => { confirms += 1; return json(route, null) })
      await page.route('**/api/**', (route) => json(route, {}))
      await page.goto(`${APP}/confirm/${TOKEN}`)

      // The title is the first detail field: a button until it is edited.
      const title = page.locator('button[class*="valueButton"]').first()
      const titleIs = async (text) => assert((await title.textContent()).includes(text), `title shows "${text}"`)
      const typeTitle = async (text) => {
        await title.click()
        const input = page.locator('[class*="editInput"]')
        await input.fill(text)
        await input.press('Tab')
      }
      const notice = page.locator('[class*="draftNotice"]')
      const author = page.locator('textarea[class*="nameInput"]').first()
      await title.waitFor()
      assert.equal(await notice.count(), 0, 'no notice on a first visit')

      // The private link can be copied, and the copy goes to the clipboard only.
      const keep = page.locator('[data-keep-link]')
      const copiesTheLink = async () => {
        await page.evaluate(() => navigator.clipboard.writeText(''))
        await keep.locator('button').click()
        await keep.locator('[role="status"]').filter({ hasText: /\S/ }).waitFor()
        assert.equal(await page.evaluate(() => navigator.clipboard.readText()), `${APP}/confirm/${TOKEN}`)
      }
      await copiesTheLink()

      // A name removed by mistake comes back.
      await page.locator('button[class*="removeButton"]').first().click()
      assert.equal(await page.locator('textarea[class*="nameInput"]').count(), 0)
      await page.locator('[class*="removedNote"] button').click()
      assert.equal(await author.inputValue(), paper(year).researchers[0].full_name)
      if (width < 480) {
        const box = await page.locator('button[class*="removeButton"]').first().boundingBox()
        assert(box.width >= 44 && box.height >= 44, 'the remove control is thumb sized')
      }

      // The keyboard's Enter key closes a box. It never confirms the record.
      await author.press('Enter')
      await page.getByRole('button', { name: lang === 'ar' ? /^الجامعة/ : /^University/ }).click()
      await page.locator('input[class*="editInput"]').press('Enter')
      assert.equal(await page.locator('[class*="editInput"]').count(), 0, 'Enter closes the box')
      await wait(300)
      assert.equal(confirms, 0, 'Enter does not confirm')

      // A browser submits on Enter from a tick box too.
      await page.locator('button[class*="addLinkButton"]').first().click()
      const link = page.locator('[class*="socialInputs"] input[type="text"]')
      await link.fill('https://www.linkedin.com/in/synthetic-researcher')
      await page.locator('[class*="publicChoice"] input').press('Enter')
      await wait(300)
      assert.equal(confirms, 0, 'Enter on a tick box does not confirm')
      await link.fill('')

      // A blank name: Confirm leads to it and says why beside it.
      const name = paper(year).researchers[0].full_name
      await author.fill('')
      await page.locator('form button[type="submit"]').click()
      await page.waitForFunction(() => document.activeElement?.matches('textarea[class*="nameInput"]'))
      assert(await author.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight }), 'the blank name is on screen')
      assert.equal(await page.locator('[class*="rowError"]').count(), 1)
      await author.fill(name)
      assert.equal(await page.locator('[class*="rowError"]').count(), 0, 'the message goes once it is fixed')

      // The "needs your attention" notice goes to the first flagged field.
      await page.locator('[class*="attentionJump"]').click()
      assert(await page.evaluate(() => Boolean(document.activeElement?.closest('[data-attention]'))))

      // A long name wraps and a long abstract opens whole: nothing hidden.
      const whole = (locator) => locator.evaluate((el) => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1)
      await author.fill('Abdelrahman Mohamed Elhassan Abdalla Ibrahim Abdelgadir Osman')
      assert(await whole(author), 'the whole name is visible')
      await author.fill(name)
      await page.getByRole('button', { name: lang === 'ar' ? /^الملخص/ : /^Abstract/ }).click()
      const abstract = page.locator('textarea[class*="editInput"]')
      await abstract.fill(Array(40).fill('A synthetic sentence about groundwater recharge.').join(' '))
      assert(await whole(abstract), 'the whole abstract is visible while editing')
      await abstract.fill(paper(year).abstract)
      await abstract.press('Tab')

      // Type, reload: it is still there.
      await typeTitle(TYPED)
      await author.fill('Corrected Name')
      await page.reload()
      await notice.waitFor()
      await titleIs(TYPED)
      assert.equal(await author.inputValue(), 'Corrected Name')
      const stored = await page.evaluate(() => JSON.stringify(Object.entries(sessionStorage).filter(([k]) => k.startsWith('sarp_confirm_draft_'))))
      assert.notEqual(stored, '[]')
      assert(!stored.includes(TOKEN), 'the draft does not repeat the private token')
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no horizontal scroll')
      await notice.scrollIntoViewIfNeeded()
      await page.screenshot({ path: `artifacts/ui/confirm-draft-${lang}.png` })

      // Discard: back to what is stored, and it stays that way.
      await notice.locator('button').click()
      await titleIs(paper(year).title)
      await page.reload()
      await title.waitFor()
      await wait(300)
      assert.equal(await notice.count(), 0)
      await titleIs(paper(year).title)

      // The stored record changed in between: the old draft is not used.
      await typeTitle(TYPED)
      year = 2024
      await page.reload()
      await title.waitFor()
      await wait(300)
      assert.equal(await notice.count(), 0)
      await titleIs(paper(year).title)

      // Confirming erases the draft.
      await typeTitle(TYPED)
      await page.locator('form button[type="submit"]').click()
      await title.waitFor({ state: 'detached' })
      await wait(300)
      assert.equal(await page.evaluate(() => Object.keys(sessionStorage).filter((k) => k.startsWith('sarp_confirm_draft_')).length), 0)

      // Done: the private link can still be copied.
      await keep.waitFor()
      await copiesTheLink()

      // Done: an invitation to pass the call on, never the private link.
      const invite = page.locator('[data-share-call]')
      await invite.waitFor()
      const hrefs = await invite.locator('a').evaluateAll((links) => links.map((a) => decodeURIComponent(a.href)))
      assert.equal(hrefs.length, 4)
      for (const href of hrefs) {
        assert(href.includes(APP + '/submit'), 'shares the submission page')
        assert(!href.includes(TOKEN) && !href.includes('/confirm/'), 'never the private link')
      }
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no horizontal scroll')
      await wait(700) // the page's entrance fade
      await page.screenshot({ path: `artifacts/ui/confirmed-invite-${lang}.png`, fullPage: true })

      assert.deepEqual(errors, [])
      console.log(`ok     confirmation draft (${lang}, ${width}px)`)
      await context.close()
    }
  } finally {
    await browser?.close()
    server.kill()
  }
}
run().catch((e) => { console.error(e); process.exit(1) })
