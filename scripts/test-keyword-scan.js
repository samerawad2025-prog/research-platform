// Pass-2 text selection for documents with a text layer (DOCX).
// No provider calls; pure string checks.
const assert = require('node:assert/strict')
const { findCandidateSections, buildPass2Text, MARKERS, PASS2_TEXT_BUDGET } = require('../lib/extraction/keywordScan')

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
