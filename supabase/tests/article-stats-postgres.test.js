#!/usr/bin/env node
// Reading counts for articles (migration 0026) in a disposable local Postgres:
// fresh install, then the migration's own rollback and apply. Synthetic data
// only. Never run against a hosted Supabase project.
const assert = require('node:assert')
const crypto = require('node:crypto')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { makePsql, pgClient, lit } = require('./pg-adapter')
const { loadArticleInsights } = require('../../lib/admin/articleInsights')

const ROOT = path.join(__dirname, '../..')
const DB = 'article_stats_test'
const { psql, sqlOk, json } = makePsql(DB)
const run = (file) => execFileSync('psql', ['-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', DB, '-f', file], { stdio: ['ignore', 'ignore', 'pipe'] })

let failed = 0
async function check(name, fn) {
  try { await fn(); console.log(`ok     ${name}`) } catch (err) { console.error(`FAIL   ${name} — ${err.stack || err.message}`); failed++ }
}

const A = crypto.randomUUID()
const q = (fn, ...args) => json(`select ${fn}(${args.map((a) => (a === null ? 'null' : typeof a === 'object' ? `${lit(JSON.stringify(a))}::jsonb` : lit(a))).join(', ')})`)
const client = (name) => crypto.createHash('sha256').update(name).digest('hex')

function publishedStudy() {
  const id = crypto.randomUUID(), rid = crypto.randomUUID()
  sqlOk(`insert into researchers (id, full_name, email) values (${lit(rid)}, 'Amna Hassan', 'private@example.invalid');
    insert into papers (id, file_path, permission_to_process, publication_scope, submitted_by, extraction_status, metadata_confirmed_at,
      title, abstract, year, university, faculty, degree_type, document_type, confirmation_token_hash)
    values (${lit(id)}, ${lit(`legacy-${id}.pdf`)}, true, '{abstract_and_citation}', ${lit(rid)}, 'completed', now(),
      'Synthetic water study', 'This synthetic study surveyed 40 farms.', 2022, 'University of Khartoum', 'Faculty of Science', 'MSc', 'thesis',
      encode(sha256('secret'::bytea), 'hex'));
    insert into paper_researchers (paper_id, researcher_id, author_order) values (${lit(id)}, ${lit(rid)}, 1);`)
  assert.notStrictEqual(q('admin_set_legacy_setting', A, id, 'record_abstract', 'Old form covered this.').ok, false)
  const revision = q('admin_review_detail', A, id).revision
  assert.strictEqual(q('admin_decide', A, id, 'approved', 'ok', revision, null).ok, true)
  const pid = sqlOk(`select public_id from public_records where paper_id = ${lit(id)}`)
  const token = crypto.createHash('sha256').update('secret').digest('hex')
  const notice = q('knowledge_permission', token, 'en', null, null)
  q('knowledge_permission', token, 'en', true, notice.hash)
  return { id, pid, token, noticeHash: notice.hash }
}
function publishArticle(s) {
  const source = q('knowledge_source', s.pid)
  const draft = q('knowledge_save_draft', A, s.id, source.hash, { headline: 'Water study', headline_ar: 'دراسة المياه', body_en: 'Forty farms were surveyed.', body_ar: 'شملت الدراسة 40 مزرعة.', is_ai_generated: false })
  q('knowledge_publish', A, s.id, draft.version_id, true)
  return q('knowledge_article', s.pid).version
}
// The function returns plain text, not JSON.
const record = (pid, version, language, metric, source, who) => sqlOk(`select public_record_article_event(${[pid, version, language, metric, source, client(who)].map(lit).join(', ')})`)
const total = (metric) => Number(sqlOk(`select coalesce(sum(count), 0) from article_stats where metric = ${lit(metric)}`))

async function main() {
  execFileSync('dropdb', ['--if-exists', DB])
  execFileSync('createdb', [DB])
  run(path.join(__dirname, 'supabase-stubs.sql'))
  run(path.join(ROOT, 'supabase/schema.sql'))
  // The migration must also work on a database that does not have it yet.
  sqlOk('drop function public_record_article_event(text, int, text, text, text, text); drop table article_stats;')
  run(path.join(ROOT, 'supabase/migrations/0026_article_reading_counts.sql'))
  sqlOk(`insert into auth.users(id,email,email_confirmed_at) values (${lit(A)}, 'admin@example.invalid', now());
    select bootstrap_first_administrator(${lit(A)});`)
  const s = publishedStudy()

  await check('nothing is counted before an article is published', () => {
    assert.strictEqual(record(s.pid, 1, 'en', 'seen', 'whatsapp', 'r1'), 'not_eligible')
    assert.strictEqual(sqlOk('select count(*) from article_stats'), '0')
  })
  const version = publishArticle(s)
  await check('a published version is counted once per reader and day', () => {
    assert.strictEqual(record(s.pid, version, 'en', 'seen', 'whatsapp', 'r1'), 'counted')
    assert.strictEqual(record(s.pid, version, 'en', 'seen', 'direct', 'r1'), 'duplicate')
    assert.strictEqual(record(s.pid, version, 'ar', 'seen', 'direct', 'r1'), 'counted')
    assert.strictEqual(record(s.pid, version, 'en', 'seen', 'search', 'r2'), 'counted')
    assert.strictEqual(record(s.pid, version + 1, 'en', 'seen', 'search', 'r3'), 'not_eligible')
    assert.strictEqual(total('seen'), 3)
  })
  await check('one clarity answer per reader, whatever the answer', () => {
    assert.strictEqual(record(s.pid, version, 'en', 'clear_mostly', 'link', 'r1'), 'counted')
    assert.strictEqual(record(s.pid, version, 'en', 'clear_yes', 'link', 'r1'), 'duplicate')
    assert.strictEqual(record(s.pid, version, 'en', 'why_words', 'link', 'r1'), 'counted')
    assert.strictEqual(total('clear_yes') + total('clear_mostly') + total('clear_no'), 1)
  })
  await check('bad names are refused, and browsers reach nothing', () => {
    for (const bad of [['en', 'read_all', 'direct'], ['fr', 'seen', 'direct'], ['en', 'seen', 'someone@example.invalid']]) {
      assert.ok(psql(`select public_record_article_event(${lit(s.pid)}, ${version}, ${lit(bad[0])}, ${lit(bad[1])}, ${lit(bad[2])}, ${lit(client('r9'))})`).error, bad.join())
    }
    assert.ok(psql(`select public_record_article_event(${lit(s.pid)}, ${version}, 'en', 'seen', 'direct', '10.0.0.1')`).error)
    for (const role of ['anon', 'authenticated']) {
      assert.ok(psql(`set role ${role}; select * from article_stats;`).error, role)
      assert.ok(psql(`set role ${role}; select public_record_article_event(${lit(s.pid)}, ${version}, 'en', 'half', 'direct', ${lit(client('r1'))});`).error, role)
    }
    assert.strictEqual(sqlOk(`select relrowsecurity from pg_class where relname = 'article_stats'`), 't')
  })
  await check('the admin totals read through the application client', async () => {
    const insights = await loadArticleInsights(pgClient({ psql, sqlOk, json }))
    const [a] = insights.articles
    assert.strictEqual(a.public_id, s.pid)
    assert.strictEqual(a.headline, 'Water study')
    assert.strictEqual(a.seen, 3)
    assert.strictEqual(a.steps.half.status, 'collecting')
  })
  await check('unpublishing or withdrawing permission stops the count', () => {
    q('knowledge_publish', A, s.id, null, false)
    assert.strictEqual(record(s.pid, version, 'en', 'half', 'direct', 'r4'), 'not_eligible')
    const again = publishArticle(s)
    assert.strictEqual(record(s.pid, again, 'en', 'half', 'direct', 'r4'), 'counted')
    q('knowledge_permission', s.token, 'en', false, s.noticeHash)
    assert.strictEqual(record(s.pid, again, 'en', 'completed', 'direct', 'r4'), 'not_eligible')
  })
  await check('deleting a study removes its counts', () => {
    assert.notStrictEqual(q('admin_delete_paper', A, s.id, 'test_or_duplicate').ok, false)
    sqlOk(`update papers set deleted_at = now() - interval '31 days' where id = ${lit(s.id)}`)
    assert.notStrictEqual(q('admin_purge_prepare', A, s.id, false).ok, false)
    assert.strictEqual(q('admin_purge_paper', A, s.id, 0).ok, true)
    assert.strictEqual(sqlOk('select count(*) from article_stats'), '0')
  })
  console.log(failed ? `\n${failed} check(s) failed` : '\nPASS article reading counts')
  process.exit(failed ? 1 : 0)
}
main().catch((err) => { console.error(err); process.exit(1) })
