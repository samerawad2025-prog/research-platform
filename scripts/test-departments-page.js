// "For departments and supervisors" wording (lib/i18nDepartments.js): both
// languages say the same things, no step bypasses an author's permission or
// choice, and the page never implies an agreement, endorsement or peer review.
// Run: node scripts/test-departments-page.js
const assert = require('node:assert/strict')
const { DEPARTMENTS_MESSAGES } = require('../lib/i18nDepartments')
const { DATA_MESSAGES } = require('../lib/i18nData')

const { en, ar } = DEPARTMENTS_MESSAGES
let passed = 0
function check(name, fn) { fn(); passed++; console.log(`ok     ${name}`) }

check('English and Arabic have the same keys and the same number of points', () => {
  assert.deepEqual(Object.keys(ar).sort(), Object.keys(en).sort())
  for (const k of Object.keys(en)) {
    assert.equal(typeof ar[k], typeof en[k], k)
    if (Array.isArray(en[k])) {
      assert.equal(ar[k].length, en[k].length, k)
      for (const x of ar[k]) assert.match(x, /[؀-ۿ]/, `${k} is Arabic`)
    }
    if (typeof en[k] === 'string') assert.ok(ar[k].trim() && /[؀-ۿ]/.test(ar[k]), `${k} is Arabic`)
  }
})

check('Authors stay in charge: their own submission, their permission, their sharing choice', () => {
  const steps = en.steps.join(' ')
  assert.match(steps, /Each graduate submits their own final file/)
  assert.match(steps, /only with that author’s permission/)
  assert.match(steps, /abstract only or the full paper/)
  assert.match(ar.steps.join(' '), /إلا بإذن ذلك المؤلف/)
  assert.match(en.permission.join(' '), /no one can choose for an author to share the full text/)
  assert.match(en.permission.join(' '), /withdrawn at any time/)
  assert.match(en.permission[2], /type the details instead/)
})

check('Review is administrative, never peer review; same disclaimer as the data page; nothing to sign or pay', () => {
  assert.match(en.steps.join(' '), /administrative check, not peer review/)
  assert.match(ar.steps.join(' '), /مراجعة إدارية وليست تحكيماً علمياً/)
  assert.equal(en.means, DATA_MESSAGES.en.notEndorsed)
  assert.equal(ar.means, DATA_MESSAGES.ar.notEndorsed)
  assert.match(en.help, /no form to sign and no fee/)
  const all = JSON.stringify({ ...en, means: '' })
  assert.doesNotMatch(all, /peer[- ]reviewed|accredited|endorsed by|partner(ship)?|official (site|service)|guarantee|agreement with/i)
  assert.match(en.gets[1], /prepared for Google Scholar/)
})

console.log(`\n${passed} departments-page checks passed.`)
