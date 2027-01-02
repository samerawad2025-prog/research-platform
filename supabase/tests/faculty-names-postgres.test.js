#!/usr/bin/env node
//
// Migration 0028 (Arabic names for the University of Khartoum units) against a
// REAL, disposable local Postgres (never a Supabase project).
//
//   node supabase/tests/faculty-names-postgres.test.js

const assert = require('node:assert')
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { makePsql } = require('./pg-adapter')

const ROOT = path.join(__dirname, '../..')
const BASE_REF = process.env.BASE_REF || 'origin/research-platform'
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')
const pipe = (db, sql) => execFileSync('psql', ['-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', db], { input: sql, stdio: ['pipe', 'ignore', 'pipe'] })
function create(db, schema) {
  execFileSync('dropdb', ['--if-exists', db], { stdio: 'ignore' })
  execFileSync('createdb', [db])
  pipe(db, read('supabase/tests/supabase-stubs.sql'))
  pipe(db, schema)
  return makePsql(db)
}
const units = ({ json }) => json(`select json_agg(json_build_array(u.name_en, u.name_ar) order by u.name_en) from academic_units u
  join institutions i on i.id = u.institution_id where i.slug = 'university-of-khartoum'`)

const upgraded = create('faculty_names_test', execFileSync('git', ['-C', ROOT, 'show', `${BASE_REF}:supabase/schema.sql`], { encoding: 'utf8', maxBuffer: 1 << 24 }))
// Back to the state before 0028, whatever the base schema already carries.
upgraded.sqlOk(`update academic_units set name_ar = null,
  source_note = replace(source_note, ' Arabic name confirmed by the founder on 2027-01-02.', '')`)
// A name someone already entered is kept.
upgraded.sqlOk(`update academic_units set name_ar = 'اسم أدخله مراجع' where name_en = 'Faculty of Law'`)
pipe('faculty_names_test', read('supabase/migrations/0028_uofk_arabic_faculty_names.sql'))
pipe('faculty_names_test', read('supabase/migrations/0028_uofk_arabic_faculty_names.sql'))
const after = units(upgraded)
const fresh = units(create('faculty_names_fresh_test', read('supabase/schema.sql')))

assert.strictEqual(after.length, 21)
assert.ok(after.every(([, ar]) => ar), 'every unit has an Arabic name')
assert.strictEqual(new Set(after.map(([, ar]) => ar)).size, 21, 'no name used twice')
assert.strictEqual(Object.fromEntries(after)['Faculty of Law'], 'اسم أدخله مراجع')
assert.strictEqual(Object.fromEntries(fresh)['Faculty of Law'], 'كلية القانون')
assert.deepStrictEqual(fresh.filter(([en]) => en !== 'Faculty of Law'), after.filter(([en]) => en !== 'Faculty of Law'))
assert.strictEqual(upgraded.sqlOk(`select count(*) from academic_units where source_note like '%confirmed by the founder%'`), '20', 'noted once')
assert.strictEqual(upgraded.sqlOk(`select count(*) from academic_units where source_note like '%2027-01-02.%2027-01-02.%'`), '0')
console.log('ok     21 units carry confirmed Arabic names; a name already entered is kept')
