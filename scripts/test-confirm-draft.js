#!/usr/bin/env node
//
// The confirmation page's in-tab draft (lib/confirm/draft.js).
//
// Run: node scripts/test-confirm-draft.js

const assert = require('node:assert')
const { draftKey, snapshot, saveDraft, readDraft, clearDraft } = require('../lib/confirm/draft')

let failed = 0
function check(name, fn) {
  try {
    fn()
    console.log(`ok     ${name}`)
  } catch (err) {
    console.error(`FAIL   ${name} — ${err.message}`)
    failed++
  }
}

function memory() {
  const map = new Map()
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  }
}

const TOKEN = 'a-private-confirmation-token-0123456789'
const values = { title: 'Extracted title', year: '2025' }
const people = [{ full_name: 'Amna', author_order: 1 }]
const base = snapshot(values, people)
const typed = { ...values, title: 'Corrected title' }

check('what was typed comes back over the same details', () => {
  const s = memory()
  saveDraft(TOKEN, base, typed, people, s)
  assert.deepStrictEqual(readDraft(TOKEN, base, s), { values: typed, researchers: people })
})

check('the private token is never written, in the key or the value', () => {
  const s = memory()
  saveDraft(TOKEN, base, typed, people, s)
  for (const [k, v] of s.map) assert(!k.includes(TOKEN) && !v.includes(TOKEN))
  assert.notStrictEqual(draftKey(TOKEN), draftKey(TOKEN + 'x'))
})

check('a draft over details that have since changed is dropped', () => {
  const s = memory()
  saveDraft(TOKEN, base, typed, people, s)
  assert.strictEqual(readDraft(TOKEN, snapshot({ ...values, year: '2024' }, people), s), null)
  assert.strictEqual(s.map.size, 0)
})

check('typing back to the original, or confirming, leaves nothing behind', () => {
  const s = memory()
  saveDraft(TOKEN, base, typed, people, s)
  saveDraft(TOKEN, base, values, people, s)
  assert.strictEqual(s.map.size, 0)
  saveDraft(TOKEN, base, typed, people, s)
  clearDraft(TOKEN, s)
  assert.strictEqual(s.map.size, 0)
})

check('damaged or blocked storage never breaks the page', () => {
  const s = memory()
  s.map.set(draftKey(TOKEN), '{not json')
  assert.strictEqual(readDraft(TOKEN, base, s), null)
  const blocked = { getItem() { throw new Error('no') }, setItem() { throw new Error('no') }, removeItem() { throw new Error('no') } }
  saveDraft(TOKEN, base, typed, people, blocked)
  assert.strictEqual(readDraft(TOKEN, base, blocked), null)
  saveDraft(TOKEN, base, typed, people, null)
  assert.strictEqual(readDraft(TOKEN, base, null), null)
})

if (failed) process.exit(1)
console.log('All confirmation draft checks passed.')
