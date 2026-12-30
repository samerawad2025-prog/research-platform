// Launch plan day 2: share image text, Arabic drawing order and share links.
// Run: node scripts/test-share-card.js
const assert = require('node:assert/strict')
const { cardModel, cardFingerprint, rtlPieces, shareText, whatsappText, shareLinks, shorten, authorsLine } = require('../lib/public/shareCard')
const { shapeArabic } = require('../lib/public/arabicShape')

let passed = 0
function check(name, fn) {
  fn()
  passed++
  console.log(`ok     ${name}`)
}

const en = {
  public_id: 'k2yv2v9p69bn',
  title: 'A Comparative Study of Financial Performance Stability in Selected Sudanese Insurance Companies Across the Pre-Armed Conflict and Armed Conflict Eras 2021–2025',
  title_ar: null,
  authors: ['Mohamed Arbab', 'Abubakr Abdelwahab', 'Abdelrahman Salah', 'Othman Homaida', 'Meshkat Yasir', 'Shadin Alabass'].map((name) => ({ name, linkedin_url: null })),
  year: 2026,
  document_type: 'thesis',
  institution: { name_en: 'University of Khartoum', name_ar: 'جامعة الخرطوم' },
  unit: { text: 'School Of Management Studies, Department Of Accounting and Financial Management' },
  fulltext: null,
  // Never drawn or shared, whatever else a record carries.
  abstract: 'PRIVATE-LOOKING ABSTRACT',
}
const ar = { ...en, public_id: 'arabcxnmpq23', title: null, title_ar: 'أثر النزاع المسلح على الأداء المالي لشركات التأمين', authors: [{ name: 'محمد أرباب' }, { name: 'أبوبكر عبد الوهاب' }], unit: { name_ar: 'كلية الدراسات الإدارية', name_en: 'School of Management Studies' }, document_type: 'article', year: '٢٠٢٦' }

check('an English-titled record gets an English card with its type, year, institution and picture', () => {
  const m = cardModel(en)
  assert.equal(m.lang, 'en')
  assert.equal(m.dir, 'ltr')
  assert.equal(m.eyebrow, 'Thesis · 2026')
  assert.equal(m.institution, 'University of Khartoum')
  assert.equal(m.authors, 'Mohamed Arbab, Abubakr Abdelwahab, Abdelrahman Salah and 3 others')
  assert.equal(m.titleSize, 42)
  assert.ok(m.title.length <= 160)
  // A long title takes the platform line's room.
  assert.equal(m.platform, '')
  assert.equal(cardModel({ ...en, title: 'A short title' }).platform, 'Sudanese Academic Research Platform')
  // Abstract only: the picture invites reading the abstract, not the study.
  assert.equal(m.action, 'Read the abstract')
  assert.equal(cardModel({ ...en, fulltext: { pages: 10 } }).action, 'Read the study')
  // The study's own picture from the site: its photograph, else its drawing.
  assert.equal(m.photo.file, '/research-art/khartoum-nile')
  assert.equal(cardModel({ ...en, public_id: 'abcdefghjkmn' }).photo, null)
  assert.equal(cardModel({ ...en, public_id: 'abcdefghjkmn' }).topic, 'insurance')
  assert.ok(!JSON.stringify(m).includes('PRIVATE-LOOKING'))
})

check('an Arabic-only record gets an Arabic card; an unusable year is left out, not guessed', () => {
  const m = cardModel(ar)
  assert.equal(m.lang, 'ar')
  assert.equal(m.dir, 'rtl')
  assert.equal(m.title, ar.title_ar)
  assert.equal(m.eyebrow, 'ورقة بحثية')
  assert.equal(m.institution, 'جامعة الخرطوم')
  assert.equal(m.authors, 'محمد أرباب وأبوبكر عبد الوهاب')
  assert.equal(m.action, 'اقرأ الملخص')
})

check('authors that would not fit on one line are counted instead', () => {
  const long = ['Areeg Hassaballa Omer Elamin', 'Lamees Aljaily Abdelrahman Mohamed', 'Nora Abdallah Aboauf Mohamed', 'Rawan Ashraf Hassan Ahmed', 'Saba Omer Hassan Mohammed']
  const m = cardModel({ ...en, authors: long.map((name) => ({ name })) })
  assert.equal(m.authors, 'Areeg Hassaballa Omer Elamin and 4 others')
  assert.equal(authorsLine(['A', 'B', 'C'], 'en', 2), 'A, B and 1 other')
})

check('long text is cut at a word boundary with an ellipsis', () => {
  const s = shorten('one two three four five six seven', 20)
  assert.equal(s, 'one two three four…')
  assert.ok(s.length <= 20)
  assert.equal(shorten('short', 20), 'short')
  assert.equal(authorsLine(['A'], 'en'), 'A')
  assert.equal(authorsLine(['A', 'B'], 'en'), 'A and B')
  assert.equal(authorsLine(['أ', 'ب', 'ج', 'د'], 'ar'), 'أ، ب، ج ومؤلف آخر')
  // English names keep an English comma on the Arabic page, and Arabic names an Arabic one on the English page.
  assert.equal(authorsLine(['A', 'B', 'C', 'D'], 'ar'), 'A, B, C ومؤلف آخر')
  assert.equal(authorsLine(['أ', 'ب', 'ج'], 'en'), 'أ، ب and ج')
})

check('the fingerprint changes with what is drawn, not with the abstract', () => {
  const f = cardFingerprint(en)
  assert.equal(cardFingerprint({ ...en, abstract: 'changed' }), f)
  assert.notEqual(cardFingerprint({ ...en, title: 'Corrected title' }), f)
  assert.notEqual(cardFingerprint({ ...en, authors: en.authors.slice(0, 1) }), f)
})

check('Arabic letters are given their joined shapes, lam-alef as one ligature, marks dropped', () => {
  // ب (initial) ي (medial) ت (final)
  assert.equal(shapeArabic('بيت'), 'ﺑﻴﺖ')
  // ا does not join to the next letter, so د stands alone.
  assert.equal(shapeArabic('اد'), 'ﺍﺩ')
  assert.equal(shapeArabic('لا'), 'ﻻ')
  assert.equal(shapeArabic('سلام'), 'ﺳﻼﻡ')
  assert.equal(shapeArabic('مؤلفَين'), shapeArabic('مؤلفين'))
  assert.equal(shapeArabic('CAMELS 2025'), 'CAMELS 2025')
})

check('an Arabic line is split into pieces in drawing order, keeping Latin runs and numbers readable', () => {
  const p = rtlPieces('الفترة 2021–2025: دراسة (CAMELS) باستخدام Monte Carlo · 2026')
  assert.deepEqual(p.slice(1), [':2021–2025', p[2], '(CAMELS)', p[4], 'Monte Carlo', '·', '2026'])
  // Each Arabic piece is its shaped letters, reversed for left-to-right drawing.
  assert.equal(p[0], Array.from(shapeArabic('الفترة')).reverse().join(''))
})

check('share text names the study, its first authors, institution and year in the reader’s language', () => {
  assert.equal(shareText(en, 'en'), `“${shorten(en.title, 160)}” by Mohamed Arbab et al. (University of Khartoum, 2026), on the Sudanese Academic Research Platform:`)
  assert.equal(shareText({ ...en, authors: en.authors.slice(0, 2) }, 'ar'), `«${shorten(en.title, 160)}»، تأليف Mohamed Arbab وAbubakr Abdelwahab (جامعة الخرطوم، 2026)، على المنصة السودانية للبحث الأكاديمي:`)
  assert.equal(shareText(ar, 'ar'), '«أثر النزاع المسلح على الأداء المالي لشركات التأمين»، تأليف محمد أرباب وأبوبكر عبد الوهاب (جامعة الخرطوم)، على المنصة السودانية للبحث الأكاديمي:')
  assert.ok(!shareText(en, 'en').includes('PRIVATE-LOOKING'))
})

check('the WhatsApp message puts the title in bold, then who and where, then the address on its own line', () => {
  const short = { ...en, title: 'A *study* of insurers', authors: en.authors.slice(0, 1) }
  assert.equal(whatsappText(short, 'en'), '*A study of insurers*\nMohamed Arbab · University of Khartoum, 2026\nOn the Sudanese Academic Research Platform:')
  assert.equal(whatsappText(ar, 'ar').split('\n')[0], `*${ar.title_ar}*`)
  const url = 'https://example.org/research/k2yv2v9p69bn'
  const wa = new URL(shareLinks(shareText(short, 'en'), url, whatsappText(short, 'en')).whatsapp)
  assert.ok(wa.searchParams.get('text').endsWith(`Platform:\n${url}`))
})

check('share links go only to each service’s own share page, fully encoded', () => {
  const url = 'https://example.org/research/k2yv2v9p69bn'
  const text = 'A “study” & more #1?'
  const l = shareLinks(text, url)
  assert.deepEqual(Object.keys(l), ['whatsapp', 'telegram', 'linkedin', 'x', 'facebook'])
  assert.equal(new URL(l.whatsapp).origin, 'https://wa.me')
  assert.equal(new URL(l.whatsapp).searchParams.get('text'), `${text} ${url}`)
  assert.equal(new URL(l.telegram).searchParams.get('url'), url)
  assert.equal(new URL(l.telegram).searchParams.get('text'), text)
  assert.equal(new URL(l.linkedin).searchParams.get('url'), url)
  assert.equal(new URL(l.x).searchParams.get('text'), text)
  assert.equal(new URL(l.facebook).searchParams.get('u'), url)
  for (const href of Object.values(l)) assert.equal(new URL(href).protocol, 'https:')
})

console.log(`\nAll ${passed} checks passed.`)
