// "About the platform" wording (lib/i18nAbout.js): both languages say the
// same things, and the page never claims more than the platform does.
// Run: node scripts/test-about-page.js
const assert = require('node:assert/strict')
const { ABOUT_MESSAGES } = require('../lib/i18nAbout')
const { DATA_MESSAGES } = require('../lib/i18nData')

const { en, ar } = ABOUT_MESSAGES
let passed = 0
function check(name, fn) { fn(); passed++; console.log(`ok     ${name}`) }

check('English and Arabic have the same keys and the same number of points', () => {
  assert.deepEqual(Object.keys(ar).sort(), Object.keys(en).sort())
  for (const k of Object.keys(en)) {
    assert.equal(typeof ar[k], typeof en[k], k)
    if (Array.isArray(en[k])) assert.equal(ar[k].length, en[k].length, k)
    if (typeof en[k] === 'string') assert.ok(ar[k].trim() && /[؀-ۿ]/.test(ar[k]), `${k} is Arabic`)
  }
})

check('Review is called administrative, never peer review; same disclaimer as the data page', () => {
  assert.match(en.how.join(' '), /administrative check, not peer review/)
  assert.match(ar.how.join(' '), /مراجعة إدارية وليست تحكيماً علمياً/)
  assert.equal(en.means, DATA_MESSAGES.en.notEndorsed)
  assert.equal(ar.means, DATA_MESSAGES.ar.notEndorsed)
  const all = JSON.stringify(en)
  assert.doesNotMatch(all, /peer[- ]reviewed|accredited|endorsed by|official (site|service)|guarantee/i)
})

check('AI use is described with its opt-outs and limits in both languages', () => {
  assert.match(en.ai[0], /type the details instead/)
  assert.match(en.ai[1], /only studies whose authors allowed it/)
  assert.match(ar.ai[1], /سمح مؤلفوها/)
  assert.match(en.ai[2], /no invented numbers/)
})

console.log(`\n${passed} about-page checks passed.`)
