// Inviting researchers (lib/i18nInvite.js): the printable call for research,
// "Share the call" and the site's preview card say the same things in both
// languages, claim no more than the platform does, and the QR code and
// share links carry only the public submission address.
// Run: node scripts/test-invite.js
const assert = require('node:assert/strict')
const { FLYER, INVITE_MESSAGES, SITE_CARD } = require('../lib/i18nInvite')
const { ABOUT_MESSAGES } = require('../lib/i18nAbout')
const { shareLinks } = require('../lib/public/shareCard')
const { qrPath } = require('../lib/public/qr')

let passed = 0
function check(name, fn) { fn(); passed++; console.log(`ok     ${name}`) }
const ARABIC = /[؀-ۿ]/

function sameShape(en, ar, where) {
  assert.deepEqual(Object.keys(ar).sort(), Object.keys(en).sort(), where)
  for (const k of Object.keys(en)) {
    assert.equal(typeof ar[k], typeof en[k], `${where}.${k}`)
    if (Array.isArray(en[k])) assert.equal(ar[k].length, en[k].length, `${where}.${k}`)
    if (typeof en[k] === 'string') {
      assert.ok(en[k].trim(), `${where}.${k} English is not empty`)
      assert.ok(ARABIC.test(ar[k]), `${where}.${k} is Arabic`)
    }
  }
}

check('English and Arabic have the same keys and the same number of points', () => {
  sameShape(FLYER.en, FLYER.ar, 'FLYER')
  sameShape(INVITE_MESSAGES.en, INVITE_MESSAGES.ar, 'INVITE_MESSAGES')
  sameShape(SITE_CARD.en, SITE_CARD.ar, 'SITE_CARD')
})

check('The review is administrative, not peer review; no university endorsement or guarantee', () => {
  assert.match(FLYER.en.note, /administrative check, not peer review/)
  assert.match(FLYER.ar.note, /مراجعة إدارية وليست تحكيماً علمياً/)
  assert.match(FLYER.en.note, /not issued or endorsed by any university/)
  assert.match(FLYER.ar.note, /لا تصدرها أي جامعة ولا تعتمدها/)
  // Everything except the disclaimer itself, which names what the platform is not.
  const all = JSON.stringify([{ ...FLYER.en, note: '' }, INVITE_MESSAGES.en, SITE_CARD.en])
  assert.doesNotMatch(all, /peer[- ]reviewed|accredited|endorsed by|official (site|service)|guarantee|indexed (in|by) Google|will appear in Google/i)
  // Google Scholar: "prepared for", as on the About page, never a promise of indexing.
  assert.match(FLYER.en.why[0], /prepared for Google Scholar/)
  assert.match(ABOUT_MESSAGES.en.how[3], /prepared for Google Scholar/)
})

check('The steps match the live flow: file, check and choose sharing, review, public page', () => {
  assert.match(FLYER.en.steps[0], /PDF or Word/)
  assert.match(FLYER.en.steps[1], /abstract only or the full paper/)
  assert.match(FLYER.en.steps[2], /review by the platform team/)
  assert.match(FLYER.en.why[2], /keep your copyright and can ask to withdraw/)
  assert.match(FLYER.en.why[3], /Free, with no account, from any institution/)
})

check('Share the call: prefilled text and only the public submission address', () => {
  const url = 'https://example.org/submit'
  for (const locale of ['en', 'ar']) {
    const links = shareLinks(INVITE_MESSAGES[locale].shareText, url)
    const wa = new URL(links.whatsapp)
    assert.equal(wa.origin, 'https://wa.me')
    assert.equal(wa.searchParams.get('text'), `${INVITE_MESSAGES[locale].shareText} ${url}`)
    assert.equal(new URL(links.telegram).searchParams.get('url'), url)
    for (const href of Object.values(links)) assert.doesNotMatch(decodeURIComponent(href), /\/confirm|token/i)
  }
})

check('The flyer QR code encodes a short, scannable submission address', () => {
  const q = qrPath('https://research-platform-5zpu.vercel.app/submit')
  assert.ok(q.size <= 41, `QR version stays small enough to print at 40 mm (${q.size} modules)`)
  assert.ok(q.d.length > 0)
})

check('Preview card lines are short enough to draw large', () => {
  for (const lang of ['en', 'ar']) {
    assert.ok(SITE_CARD[lang].line1.length <= 24, lang)
    assert.ok(SITE_CARD[lang].line2.length <= 24, lang)
  }
})

console.log(`\n${passed} invitation checks passed.`)
