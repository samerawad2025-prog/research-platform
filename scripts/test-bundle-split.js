// The admin review text (about 68 KB, both languages) belongs to /admin only.
// Every public page loads lib/i18n, so importing it there ships it to every visitor.
const assert = require('node:assert')
const fs = require('node:fs')
const path = require('node:path')

const src = fs.readFileSync(path.join(__dirname, '..', 'lib', 'i18n.jsx'), 'utf8')
assert.ok(!/i18nAdmin/.test(src), 'lib/i18n must not import the admin dictionary')
console.log('ok     admin text stays out of the public pages')
