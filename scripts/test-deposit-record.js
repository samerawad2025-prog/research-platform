// Launch plan day 3: the QR code drawn on the printable deposit record.
// The page itself is covered by scripts/browser-knowledge.cjs.
// Run: node scripts/test-deposit-record.js
const assert = require('node:assert/strict')
const { qrPath } = require('../lib/public/qr')
const { PUBLIC_MESSAGES } = require('../lib/i18nPublic')

let passed = 0
function check(name, fn) {
  fn()
  passed++
  console.log(`ok     ${name}`)
}

const URL_ = 'https://research-platform-5zpu.vercel.app/research/k2yv2v9p69bn'

function cells(d) {
  return new Set([...d.matchAll(/M(\d+) (\d+)h1v1h-1z/g)].map((m) => `${m[1]},${m[2]}`))
}

check('a record address gives a version 5 code (37 modules) with a 4-module quiet zone', () => {
  const q = qrPath(URL_)
  assert.equal(q.size, 37 + 8)
  const set = cells(q.d)
  assert.ok(set.size > 300)
  for (const key of set) {
    const [x, y] = key.split(',').map(Number)
    assert.ok(x >= 4 && y >= 4 && x < q.size - 4 && y < q.size - 4, `dark module ${key} in the quiet zone`)
  }
})

check('the three finder patterns are where a scanner looks for them', () => {
  const q = qrPath(URL_)
  const set = cells(q.d)
  const n = q.size - 8
  for (const [ox, oy] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
    for (let i = 0; i < 7; i++) {
      // Outer ring dark, ring inside it light, 3x3 centre dark.
      assert.ok(set.has(`${ox + i + 4},${oy + 4}`) && set.has(`${ox + i + 4},${oy + 10}`))
      assert.ok(set.has(`${ox + 4},${oy + i + 4}`) && set.has(`${ox + 10},${oy + i + 4}`))
    }
    assert.ok(!set.has(`${ox + 5},${oy + 5}`))
    assert.ok(set.has(`${ox + 7},${oy + 7}`))
  }
})

check('the same address always gives the same code; a different one does not', () => {
  assert.equal(qrPath(URL_).d, qrPath(URL_).d)
  assert.notEqual(qrPath(URL_).d, qrPath(URL_.replace('k2yv', 'k3yv')).d)
})

check('the deposit wording says it is not a credential, in both languages', () => {
  for (const lang of ['en', 'ar']) {
    const d = PUBLIC_MESSAGES[lang].record.deposit
    for (const key of ['link', 'heading', 'statementNoDate', 'verify', 'notCredential', 'print', 'printHint', 'back', 'qr', 'noUrl', 'address', 'citation']) {
      assert.equal(typeof d[key], 'string', `${lang}.${key}`)
    }
    assert.ok(d.statement('12 December 2026').includes('12 December 2026'))
  }
  assert.match(PUBLIC_MESSAGES.en.record.deposit.notCredential, /not a degree/)
  assert.match(PUBLIC_MESSAGES.en.record.deposit.notCredential, /not issued by the University of Khartoum/)
  assert.match(PUBLIC_MESSAGES.ar.record.deposit.notCredential, /ليس شهادة أكاديمية/)
})

console.log(`\nAll ${passed} checks passed.`)
