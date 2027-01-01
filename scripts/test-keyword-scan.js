// Pass-2 text selection for documents with a text layer (DOCX).
// No provider calls; pure string checks.
const assert = require('node:assert/strict')
const { findCandidateSections, buildPass2Text, buildPass1Text, MARKERS, PASS2_TEXT_BUDGET, PASS1_FRONT_CHARS } = require('../lib/extraction/keywordScan')

const filler = n => 'Lorem ipsum dolor sit amet. '.repeat(Math.ceil(n / 28)).slice(0, n)
const cover = 'University of Khartoum\nA thesis\nMarch 2019\n'
const doc = cover + filler(20000) + '\nSupervised by Dr. Example Supervisor\n' + filler(20000)

// 1. A field with a marker hit no longer hides a field without one.
const both = buildPass2Text(doc, ['supervisor_name', 'year'])
assert.ok(both.includes('Supervised by Dr. Example Supervisor'), 'supervisor excerpt kept')
assert.ok(both.includes('March 2019'), 'cover page reaches pass 2 for the unmarked year')
assert.ok(both.includes('[start of document, possibly relevant to: year]'), 'front section is labelled with the uncovered field')
assert.ok(both.length <= PASS2_TEXT_BUDGET, 'within the old fallback budget')
assert.deepEqual(findCandidateSections(doc, ['supervisor_name', 'year']).unmatched, ['year'])

// 2. Nothing matched: unchanged whole-front fallback.
assert.equal(buildPass2Text(doc, ['year']), doc.slice(0, PASS2_TEXT_BUDGET))

// 3. Every field matched: excerpts only, same shape as before.
const onlySup = buildPass2Text(doc, ['supervisor_name'])
assert.ok(onlySup.startsWith('[possibly relevant to: supervisor_name]\n'))
assert.ok(!onlySup.includes('[start of document'), 'no front section when every field has an excerpt')
assert.ok(!onlySup.includes('March 2019'))

// 4. Worst case: every field with markers hits, plus the unmarked year.
const all = Object.keys(MARKERS).filter(f => MARKERS[f].length)
const busy = filler(5000) + all.map(f => '\n' + MARKERS[f][0] + ' ' + filler(1200)).join('') + filler(5000)
const worst = buildPass2Text(busy, [...all, 'year'])
assert.ok(worst.includes('[start of document, possibly relevant to: year]'))
assert.ok(worst.length <= PASS2_TEXT_BUDGET, `worst case ${worst.length} stays within ${PASS2_TEXT_BUDGET}`)

// 5. No text layer.
assert.equal(buildPass2Text('', ['year']), '')
assert.equal(buildPass2Text(null, ['year']), '')
assert.equal(MARKERS.year.length, 0, 'year deliberately relies on the front of the document')

console.log('PASS keyword scan: unmarked fields get the front of the document, within the 12,000-character budget')

// 5. Pass 1 of a text document: an abstract past the first 6,000 characters
// is added under its own heading; everything else is unchanged.
const front = cover + filler(PASS1_FRONT_CHARS) + '\n'
const arabic = 'المستخلص\n' + 'هدفت هذه الدراسة إلى قياس الأثر. '.repeat(20)
const thesis = front + 'Abstract\nThis study measures the effect.\n' + filler(2000) + '\n' + arabic + '\n' + filler(40000)
const first = buildPass1Text(thesis)
assert.ok(first.startsWith(thesis.slice(0, PASS1_FRONT_CHARS)), 'the front is unchanged')
assert.ok(first.includes('This study measures the effect.') && first.includes(arabic), 'both abstracts reach pass 1')
assert.ok(first.length <= PASS1_FRONT_CHARS + 6000, 'at most the two sections are added')
assert.equal(first.split('المستخلص').length, 2, 'no text is sent twice')

const plain = cover + filler(30000)
assert.equal(buildPass1Text(plain), plain.slice(0, PASS1_FRONT_CHARS), 'no heading: the first 6,000 characters as before')
const contents = front + 'المستخلص ........ 4\nملخص النتائج والتوصيات\nThe abstract of this work is short.\n' + filler(9000)
assert.equal(buildPass1Text(contents), contents.slice(0, PASS1_FRONT_CHARS), 'a contents entry or a sentence is not a heading')
const late = cover + filler(40000) + '\nملخص الدراسة\n' + filler(100)
assert.equal(buildPass1Text(late), late.slice(0, PASS1_FRONT_CHARS), 'a closing summary past the front matter is left alone')
assert.equal(buildPass1Text(null), '')
console.log('PASS keyword scan: pass 1 reaches an abstract that follows long front matter')

// 6. Arabic as it is really typed: tatweel, vowel marks, no hamza on alef.
for (const heading of ['المســتخلص', 'الْمُسْتَخْلَص', 'مستخلص الرسالة', 'المستخلص باللغة العربية', 'ملخص الأطروحة:']) {
  const body = 'هدفت الدراسة إلى قياس الأثر.'
  assert.ok(buildPass1Text(front + heading + '\n' + body + '\n' + filler(9000)).includes(heading + '\n' + body), `heading ${heading}`)
}
for (const line of ['اشراف: د. علي', 'إشــراف: د. علي']) {
  const found = findCandidateSections(filler(3000) + '\n' + line + '\n', ['supervisor_name'])
  assert.ok(found.found && found.excerpts[0].excerpt.includes(line), `supervisor label in ${line}, text unchanged`)
}
const arabicCover = 'جامعة الخرطوم\nإعداد الطالبة: سارة محمد\n' + filler(20000) + '\nالباحث\n'
assert.ok(findCandidateSections(arabicCover, ['researchers']).excerpts[0].excerpt.includes('سارة محمد'), 'the cover author, not a later الباحث')
console.log('PASS keyword scan: Arabic labels are found as typed')
