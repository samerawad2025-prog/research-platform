#!/usr/bin/env node
// Visitor counts never receive a private confirmation link, a staff page or
// a query string.
const assert = require('node:assert')
const { isPrivatePath, scrubVisit } = require('../lib/public/visits')

const O = 'https://example.invalid'
for (const path of ['/confirm/abc123', '/confirm/abc123/preview', '/CONFIRM/abc', '/admin', '/admin/settings']) {
  assert.ok(isPrivatePath(path), path)
  assert.strictEqual(scrubVisit({ type: 'pageview', url: O + path }), null, path)
}
for (const path of ['/', '/research', '/research/3tgtqz6e69bf', '/about', '/submit', '/administration-studies']) assert.ok(!isPrivatePath(path), path)
assert.deepStrictEqual(scrubVisit({ type: 'pageview', url: `${O}/research?q=someone@example.invalid#abstract` }), { type: 'pageview', url: `${O}/research` })
assert.strictEqual(scrubVisit({ type: 'pageview', url: 'not a url' }), null)
console.log('ok: visitor counts stay clear of private pages and query strings')
