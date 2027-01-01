#!/usr/bin/env node
//
// Migration 0027 (research files up to 50 MB) against a REAL, disposable local
// Postgres (never a Supabase project). Applies it twice over the base schema,
// then compares the result with a fresh install from schema.sql.
//
//   node supabase/tests/larger-files-postgres.test.js

const assert = require('node:assert')
const crypto = require('node:crypto')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { makePsql, lit } = require('./pg-adapter')

const ROOT = path.join(__dirname, '../..')
const BASE_REF = process.env.BASE_REF || 'origin/research-platform'
const MIGRATION = path.join(ROOT, 'supabase/migrations/0027_larger_files.sql')
const LIMIT = 50 * 1024 * 1024
const SIZE_CHECKS = ['document_versions_declared_size_check', 'submission_acceptances_declared_size_check']

const pipe = (db, sql) => execFileSync('psql', ['-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', db], { input: sql, stdio: ['pipe', 'ignore', 'pipe'] })
function create(db, schema) {
  execFileSync('dropdb', ['--if-exists', db], { stdio: 'ignore' })
  execFileSync('createdb', [db])
  pipe(db, require('node:fs').readFileSync(path.join(ROOT, 'supabase/tests/supabase-stubs.sql'), 'utf8'))
  pipe(db, schema)
  return makePsql(db)
}

// Everything the migration is allowed to change, plus the grants it must not.
const snapshot = ({ json }) => json(`select jsonb_build_object(
  'bucket', (select file_size_limit from storage.buckets where id = 'papers'),
  'checks', (select jsonb_object_agg(conname, pg_get_constraintdef(oid)) from pg_constraint
             where conname in (${SIZE_CHECKS.map(lit).join(', ')})),
  'body', (select prosrc from pg_proc where proname = 'admin_prepare_document'),
  'acl', (select proacl::text from pg_proc where proname = 'admin_prepare_document'))`)

let failed = 0
function check(name, fn) {
  try {
    fn()
    console.log(`ok     ${name}`)
  } catch (err) {
    console.error(`FAIL   ${name} — ${err.stack || err.message}`)
    failed++
  }
}

const base = execFileSync('git', ['-C', ROOT, 'show', `${BASE_REF}:supabase/schema.sql`], { encoding: 'utf8', maxBuffer: 1 << 24 })
const upgraded = create('larger_files_test', base)
const before = snapshot(upgraded)
const migration = require('node:fs').readFileSync(MIGRATION, 'utf8')
pipe('larger_files_test', migration)
pipe('larger_files_test', migration)
const after = snapshot(upgraded)
const fresh = snapshot(create('larger_files_fresh_test', require('node:fs').readFileSync(path.join(ROOT, 'supabase/schema.sql'), 'utf8')))

check('the bucket, both checks and the function carry the 50 MB limit', () => {
  assert.strictEqual(after.bucket, LIMIT)
  for (const name of SIZE_CHECKS) assert.ok(after.checks[name].includes(String(LIMIT)), name)
  assert.ok(after.body.includes(`p_declared_size > ${LIMIT}`))
})
check('grants on the replaced function are unchanged', () => assert.strictEqual(after.acl, before.acl))
check('a fresh install matches an upgraded database', () => {
  assert.deepStrictEqual(fresh.checks, after.checks)
  assert.strictEqual(fresh.bucket, after.bucket)
  assert.strictEqual(fresh.body.replace(/\r/g, ''), after.body.replace(/\r/g, ''))
})

check('a redacted copy is accepted at the limit and refused one byte over', () => {
  const { sqlOk, psql } = upgraded
  const actor = crypto.randomUUID()
  const who = crypto.randomUUID()
  const paper = crypto.randomUUID()
  sqlOk(`insert into auth.users (id, email, email_confirmed_at) values (${lit(actor)}, 'admin@example.invalid', now())`)
  sqlOk(`select bootstrap_first_administrator(${lit(actor)})`)
  sqlOk(`insert into researchers (id, full_name, email) values (${lit(who)}, 'Synthetic', 's@example.invalid')`)
  sqlOk(`insert into papers (id, file_path, permission_to_process, publication_scope, submitted_by)
         values (${lit(paper)}, 'a.pdf', true, '{abstract_and_citation}', ${lit(who)})`)
  sqlOk(`select admin_register_original(${lit(actor)}, ${lit(paper)}, ${lit('a'.repeat(64))}, ${LIMIT})`)
  const prepare = (size) => psql(`select admin_prepare_document(${lit(actor)}, ${lit(paper)}, 'redacted_copy', 'pdf', ${size}, null, 'Signature page removed')`)
  assert.strictEqual(prepare(LIMIT).error, null)
  assert.match(prepare(LIMIT + 1).error.message, /admin:invalid_input/)
  assert.match(psql(`update document_versions set declared_size = ${LIMIT + 1} where paper_id = ${lit(paper)} and kind = 'dissemination'`).error.message, /declared_size_check/)
})

process.exit(failed ? 1 : 0)
