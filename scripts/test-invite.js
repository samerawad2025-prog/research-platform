// Inviting researchers (lib/i18nInvite.js): the printable call for research,
// "Share the call" and the site's link previews say the same things in both
// languages, claim no more than the platform does, and the QR code and
// share links carry only the public submission address.
// Run: node scripts/test-invite.js
const assert = require('node:assert/strict')
const { FLYER, INVITE_MESSAGES, SHARE_CARDS, SHARE_META } = require('../lib/i18nInvite')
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
  for (const key of Object.keys(SHARE_META.en)) sameShape(SHARE_META.en[key], SHARE_META.ar[key], `SHARE_META.${key}`)
  assert.deepEqual(Object.keys(SHARE_META.en), Object.keys(SHARE_CARDS))
  assert.deepEqual(Object.keys(SHARE_META.ar), Object.keys(SHARE_CARDS))
})

check('The review is administrative, not peer review; no university endorsement or guarantee', () => {
  assert.match(FLYER.en.note, /administrative check, not peer review/)
  assert.match(FLYER.ar.note, /مراجعة إدارية وليست تحكيماً علمياً/)
  assert.match(FLYER.en.note, /not issued or endorsed by any university/)
  assert.match(FLYER.ar.note, /لا تصدرها أي جامعة ولا تعتمدها/)
  // Everything except the disclaimer itself, which names what the platform is not.
  const all = JSON.stringify([{ ...FLYER.en, note: '' }, INVITE_MESSAGES.en, SHARE_CARDS, SHARE_META])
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
    const t = INVITE_MESSAGES[locale]
    const links = shareLinks(t.shareText, url, t.whatsappText)
    const wa = new URL(links.whatsapp)
    assert.equal(wa.origin, 'https://wa.me')
    assert.match(t.whatsappText, /^\*[^*\n]+\*\n/)
    assert.equal(wa.searchParams.get('text'), `${t.whatsappText}\n${url}`)
    assert.equal(new URL(links.telegram).searchParams.get('url'), url)
    for (const href of Object.values(links)) assert.doesNotMatch(decodeURIComponent(href), /\/confirm|token/i)
  }
})

check('The flyer QR code encodes a short, scannable submission address', () => {
  const q = qrPath('https://research-platform-5zpu.vercel.app/submit')
  assert.ok(q.size <= 41, `QR version stays small enough to print at 40 mm (${q.size} modules)`)
  assert.ok(q.d.length > 0)
})

check('Preview pictures carry one short line in each language; titles and text stay short', () => {
  for (const [key, card] of Object.entries(SHARE_CARDS)) {
    assert.ok(ARABIC.test(card.ar) && !ARABIC.test(card.en), key)
    assert.ok(card.ar.length <= 34 && card.en.length <= 40, `${key}: the line must be drawn large`)
    if (card.chip) assert.ok(ARABIC.test(card.chip.ar) && !ARABIC.test(card.chip.en), key)
  }
  // WhatsApp shows the title in at most two lines, then about 80 characters.
  for (const locale of ['en', 'ar']) for (const [key, m] of Object.entries(SHARE_META[locale])) {
    assert.ok(m.title.length <= 40, `${locale}.${key} title`)
    assert.ok(m.description.length <= 80, `${locale}.${key} description`)
  }
})

check('The committed preview pictures are JPEGs, 1200 by 630, light enough for WhatsApp, at the version the pages announce', () => {
  const { readFileSync } = require('node:fs')
  const { createHash } = require('node:crypto')
  const { join } = require('node:path')
  const hash = createHash('sha256')
  for (const key of Object.keys(SHARE_CARDS)) {
    const jpg = readFileSync(join(__dirname, '..', 'public', 'share', `${key}.jpg`))
    assert.deepEqual([jpg[0], jpg[1]], [0xff, 0xd8], `${key} is a JPEG`)
    // Height and width sit in the frame header (marker FFC0 to FFC2).
    let at = 2
    while (!(jpg[at + 1] >= 0xc0 && jpg[at + 1] <= 0xc2)) at += 2 + jpg.readUInt16BE(at + 2)
    assert.deepEqual([jpg.readUInt16BE(at + 7), jpg.readUInt16BE(at + 5)], [1200, 630], `${key} size`)
    assert.ok(jpg.length < 300_000, `${key} is ${jpg.length} bytes`)
    hash.update(jpg)
  }
  const version = /SHARE_VERSION = '([0-9a-f]+)'/.exec(readFileSync(join(__dirname, '..', 'lib', 'seo.js'), 'utf8'))[1]
  assert.equal(version, hash.digest('hex').slice(0, 10), 'run scripts/share-art/render.cjs and update SHARE_VERSION in lib/seo.js')
})

console.log(`\n${passed} invitation checks passed.`)
