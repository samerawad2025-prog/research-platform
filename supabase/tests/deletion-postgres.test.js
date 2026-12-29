#!/usr/bin/env node
//
// Migration 0023 (administrators delete a submission) against a REAL,
// disposable local Postgres (never a Supabase project), through the same
// API handler the application uses, with a storage substitute.
// Synthetic data only; no network.
//
//   node supabase/tests/deletion-postgres.test.js                 base schema + 0023 (twice)
//   DELETION_FRESH=1 node supabase/tests/deletion-postgres.test.js   schema.sql as a fresh install

const assert = require('node:assert')
const crypto = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { PDFDocument } = require('pdf-lib')

const ROOT = path.join(__dirname, '../..')
const { makePsql, lit, pgClient, fakeStorage } = require('./pg-adapter')
const { handleTerms, handleCreateIntent, handleFinalize } = require(path.join(ROOT, 'lib/submission/acceptanceHandlers'))
const { handleAdmin } = require(path.join(ROOT, 'lib/admin/handlers'))

const DB = 'deletion_test'
const BASE_REF = process.env.BASE_REF || 'origin/research-platform'
const FRESH = process.env.DELETION_FRESH === '1'
const MIGRATION = path.join(ROOT, 'supabase/migrations/0023_admin_delete_submission.sql')
const { psql, sqlOk, json } = makePsql(DB)

let failed = 0
async function check(name, fn) {
  try {
    await fn()
    console.log(`ok     ${name}`)
  } catch (err) {
    console.error(`FAIL   ${name} — ${err.stack || err.message}`)
    failed++
  }
}

const run = (file) => execFileSync('psql', ['-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', DB, '-f', file], { stdio: ['ignore', 'ignore', 'pipe'] })
const NEW_COLUMNS = ['deleted_at', 'deleted_by', 'deletion_reason', 'deleted_token_hash', 'purge_started_at']

const uid = () => crypto.randomUUID()
const A = uid() // administrator
const A2 = uid() // second administrator
const V = uid() // volunteer, assigned and acknowledged
const U = uid() // signed in, not staff
const SECRET = crypto.randomBytes(32).toString('hex')
const ENV = { ADMIN_REVIEW: 'enabled', PUBLIC_RESEARCH: 'enabled', SUBMISSION_ACCEPTANCE_FLOW: 'enabled', SUBMISSION_TOKEN_SECRET: SECRET, EXTRACTION_MODE: 'manual' }
const quiet = { log() {}, warn() {}, error() {} }

const storage = fakeStorage()
const supabase = pgClient({ psql }, { storage })
const tokens = new Map([[A, 'tok-admin'], [A2, 'tok-admin2'], [V, 'tok-volunteer'], [U, 'tok-user']].map(([id, t]) => [`${t}-${'x'.repeat(24)}`, id]))
const tokenOf = (id) => [...tokens].find(([, v]) => v === id)[0]
const getUser = async (t) => (tokens.has(t) ? { data: { user: { id: tokens.get(t) } }, error: null } : { data: null, error: { message: 'invalid' } })
const admin = (actor, method, segments, body) => handleAdmin({
  method, segments, body, token: actor ? tokenOf(actor) : undefined, supabase, storage: storage, env: ENV, getUser, root: ROOT, log: quiet,
})
const q = (fn, ...args) => json(`select coalesce(to_jsonb(${fn}(${args.map(lit).join(', ')})), 'null'::jsonb)`)

let n = 0
async function pdf() {
  const d = await PDFDocument.create()
  d.addPage().drawText(`synthetic ${++n}`, { x: 50, y: 700 })
  return Buffer.from(await d.save())
}

// A legacy record with everything a review can attach to it: two authors
// (one shared with another paper), an AI extraction run, a note, a resolved
// issue, a reviewed-original document copy, an approval, a public address,
// counts, a reader permission and an article draft.
let tag = 0
async function richLegacyPaper({ sharedResearcher, title } = {}) {
  const id = uid()
  const t = ++tag
  const own = uid()
  const token = `legacy-token-${t}-${crypto.randomBytes(4).toString('hex')}`
  const bytes = await pdf()
  const filePath = `legacy/${id}.pdf`
  storage.objects.set(filePath, bytes)
  const sha = crypto.createHash('sha256').update(bytes).digest('hex')
  sqlOk(`insert into researchers (id, full_name, email, whatsapp_number) values (${lit(own)}, ${lit(`Only Author ${t}`)}, ${lit(`only${t}@example.invalid`)}, '+24990000000${t}');
    insert into papers (id, file_path, permission_to_process, publication_scope, submitted_by, extraction_status, metadata_confirmed_at,
                        title, abstract, year, university, faculty, degree_type, supervisor_name, document_type, confirmation_token_hash, file_sha256, file_size)
    values (${lit(id)}, ${lit(filePath)}, true, '{abstract_and_citation}', ${lit(own)}, 'completed', now(),
            ${lit(title || `Synthetic Deletion Study ${t}`)}, ${lit(`A private abstract number ${t}.`)}, 2024, 'University of Khartoum', 'Faculty of Science', 'MSc', 'Dr Private Supervisor', 'thesis',
            encode(sha256(${lit(token)}::bytea), 'hex'), ${lit(sha)}, ${bytes.length});
    insert into paper_researchers (paper_id, researcher_id, author_order) values (${lit(id)}, ${lit(own)}, 1);
    ${sharedResearcher ? `insert into paper_researchers (paper_id, researcher_id, author_order) values (${lit(id)}, ${lit(sharedResearcher)}, 2);` : ''}
    insert into ai_generations (paper_id, generation_type, provider, model_used, status, result_data, notes)
      values (${lit(id)}, 'metadata_extraction', 'gemini', 'synthetic', 'success', '{"title":"x"}', 'synthetic');
    update papers set last_applied_generation_id = (select id from ai_generations where paper_id = ${lit(id)}) where id = ${lit(id)};`)

  const ok = (r) => { assert.ok(r.status < 300, JSON.stringify(r)); return r.body }
  ok(await admin(A, 'POST', ['reviews', id, 'legacy-setting'], { setting: 'record_abstract', note: 'Old form covered this.' }))
  ok(await admin(A, 'POST', ['reviews', id, 'notes'], { body: `Private note about study ${t}` }))
  const issue = ok(await admin(A, 'POST', ['reviews', id, 'issues'], { kind: 'metadata', description: 'Synthetic issue', blocking: false }))
  ok(await admin(A, 'POST', ['reviews', id, 'issues', issue.id, 'resolve'], { resolution: 'Fixed.' }))
  ok(await admin(A, 'POST', ['reviews', id, 'documents'], { origin: 'original_reviewed' }))
  const d = ok(await admin(A, 'GET', ['reviews', id]))
  ok(await admin(A, 'POST', ['reviews', id, 'decision'], { decision: 'approved', reason: 'ok', expectedRevision: d.revision }))
  ok(await admin(A, 'POST', ['reviews', id, 'assignments'], { volunteerId: V }))
  const publicId = sqlOk(`select public_id from public_records where paper_id = ${lit(id)}`)
  assert.ok(publicId)
  assert.strictEqual(q('public_record_event', publicId, 'page_view', 'a'.repeat(64)), 'counted')
  const hash = crypto.createHash('sha256').update(token).digest('hex')
  const notice = q('knowledge_permission', hash, 'en', null, null)
  assert.strictEqual(q('knowledge_permission', hash, 'en', true, notice.hash).granted, true)
  const source = q('knowledge_source', publicId)
  assert.ok(source?.hash)
  const draft = q('knowledge_save_draft', A, id, source.hash, { headline: 'Synthetic headline', headline_ar: 'عنوان', body_en: 'Body.', body_ar: 'نص.', is_ai_generated: true })
  assert.ok(draft.version_id)
  return { id, token, hash, publicId, own, filePath, title: title || `Synthetic Deletion Study ${t}` }
}

async function newPathPaper() {
  const bytes = await pdf()
  const terms = await handleTerms({ env: ENV, supabase, clientKey: `k${++n}` })
  const r = await handleCreateIntent({
    body: {
      offerToken: terms.body.offer.token, agreementId: 'submission-terms-2026-09-25-en', accepted: true,
      publicationSetting: 'record_abstract', claimedRole: 'author', processingChoice: 'manual',
      fullName: 'Acceptance Person', email: 'acceptance.person@example.invalid',
      file: { name: 'a.pdf', size: bytes.length, type: 'application/pdf' },
    },
    env: ENV, supabase, storage, clientKey: `k${++n}`, log: quiet,
  })
  assert.strictEqual(r.status, 201, JSON.stringify(r.body))
  storage.uploadWithToken(r.body.upload.path, r.body.upload.token, bytes)
  const f = await handleFinalize({ body: { intentId: r.body.intentId, intentToken: r.body.intentToken }, env: ENV, supabase, storage, clientKey: `k${++n}`, log: quiet })
  assert.strictEqual(f.status, 200, JSON.stringify(f.body))
  const id = sqlOk(`select id from papers where submission_acceptance_id = ${lit(r.body.intentId)}`)
  return { id, intentId: r.body.intentId, path: r.body.upload.path, token: f.body.confirmationToken }
}

// Every row in every table that points at papers, found from the catalog,
// so a table added later is covered without editing this test.
function rowsReferencing(paperId) {
  const fks = json(`select coalesce(json_agg(json_build_object('t', c.conrelid::regclass::text, 'col', a.attname)), '[]')
    from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    where c.contype = 'f' and c.confrelid = 'public.papers'::regclass`)
  const out = {}
  for (const { t, col } of fks) {
    const count = Number(sqlOk(`select count(*) from ${t} where ${col} = ${lit(paperId)}`))
    if (count) out[`${t}.${col}`] = count
  }
  const articles = Number(sqlOk(`select count(*) from article_versions v left join articles a on a.id = v.article_id where a.id is null`))
  if (articles) out.orphan_article_versions = articles
  return out
}

function setup() {
  execFileSync('dropdb', ['--if-exists', DB])
  execFileSync('createdb', [DB])
  run(path.join(__dirname, 'supabase-stubs.sql'))
  if (FRESH) {
    run(path.join(ROOT, 'supabase/schema.sql'))
    return null
  }
  const tmp = path.join(os.tmpdir(), 'deletion-base-schema.sql')
  fs.writeFileSync(tmp, execFileSync('git', ['show', `${BASE_REF}:supabase/schema.sql`], { cwd: ROOT, encoding: 'utf8' }))
  run(tmp)
  // An existing record, to prove that applying the migration changes it in no way.
  const pre = uid()
  const res = uid()
  sqlOk(`insert into researchers (id, full_name, email) values (${lit(res)}, 'Pre Existing', 'pre@example.invalid');
    insert into papers (id, file_path, permission_to_process, publication_scope, submitted_by, extraction_status, title, confirmation_token_hash)
    values (${lit(pre)}, 'pre.pdf', true, '{abstract_and_citation}', ${lit(res)}, 'pending', 'Pre-existing', encode(sha256('pre-token'::bytea), 'hex'));
    insert into paper_researchers values (${lit(pre)}, ${lit(res)}, 1);`)
  const before = sqlOk(`select to_jsonb(p)::text from papers p where id = ${lit(pre)}`)
  run(MIGRATION)
  run(MIGRATION) // idempotent
  return { pre, before }
}

async function main() {
  const preState = setup()
  sqlOk(`update agreement_versions set active = true`)
  for (const [id, email] of [[A, 'admin@example.invalid'], [A2, 'admin2@example.invalid'], [V, 'vol@example.invalid'], [U, 'user@example.invalid']]) {
    sqlOk(`insert into auth.users (id, email, email_confirmed_at) values (${lit(id)}, ${lit(email)}, now())`)
  }
  sqlOk(`select bootstrap_first_administrator(${lit(A)});
    insert into staff_members (user_id, role, active, created_by) values (${lit(A2)}, 'administrator', true, ${lit(A)}), (${lit(V)}, 'volunteer', true, ${lit(A)});
    update confidentiality_versions set active = true where id = 'volunteer-confidentiality-2026-09-29';
    insert into confidentiality_acknowledgements (user_id, version_id, language, text_sha256)
      select ${lit(V)}, id, 'en', sha256_en from confidentiality_versions where active;`)
  const uofk = sqlOk(`select id from institutions where slug = 'university-of-khartoum'`)
  assert.ok(uofk)

  if (preState) {
    await check('applying 0023 (twice) changes no existing record; the new columns start empty', () => {
      const after = json(`select to_jsonb(p) from papers p where id = ${lit(preState.pre)}`)
      // The base branch's schema.sql carries 0023 once it is merged, so the
      // row may already have the columns before the migration runs.
      const before = JSON.parse(preState.before)
      for (const c of NEW_COLUMNS) { assert.strictEqual(after[c], null, c); assert.ok(before[c] == null, c); delete after[c]; delete before[c] }
      assert.deepStrictEqual(after, before)
    })
  }

  const shared = uid()
  sqlOk(`insert into researchers (id, full_name, email) values (${lit(shared)}, 'Shared Coauthor', 'shared@example.invalid')`)
  const P = await richLegacyPaper({ sharedResearcher: shared, title: 'Groundwater Recharge in the Gezira Scheme' })
  const SIB = await richLegacyPaper({ sharedResearcher: shared, title: 'Groundwater Recharge in the Gezira Scheme' })
  const NP = await newPathPaper()

  await check('grants: every 0023 function is for the server only; browser roles cannot call them or read the new columns through RLS', () => {
    for (const role of ['anon', 'authenticated']) {
      for (const sql of [
        `select admin_delete_paper(${lit(A)}, ${lit(P.id)}, 'other')`, `select admin_restore_paper(${lit(A)}, ${lit(P.id)})`,
        `select admin_purge_prepare(${lit(A)}, ${lit(P.id)}, true)`, `select admin_purge_paper(${lit(A)}, ${lit(P.id)}, 0)`,
        `select admin_deleted_list(${lit(A)})`, `select admin_deletion_preview(${lit(A)}, ${lit(P.id)})`, `select admin_purge_due(${lit(A)}, 3)`,
        'select stamp_submission_extraction_policy()',
      ]) assert.ok(psql(`set role ${role}; ${sql}`).error, `${role}: ${sql}`)
    }
    assert.strictEqual(sqlOk(`select has_function_privilege('anon', 'stamp_submission_extraction_policy()', 'execute') or has_function_privilege('authenticated', 'stamp_submission_extraction_policy()', 'execute')`), 'f')
    assert.strictEqual(sqlOk(`select count(*) from pg_proc where proname like 'admin_%' and prosecdef and not (proconfig::text like '%search_path%')`), '0')
  })

  await check('nobody but an administrator can preview, delete, restore, purge or list: volunteer, non-staff and anonymous are refused, and nothing changes', async () => {
    const snapshot = sqlOk(`select to_jsonb(p)::text from papers p where id = ${lit(P.id)}`)
    for (const [actor, status] of [[V, 403], [U, 403], [null, 401]]) {
      for (const [m, seg, body] of [
        ['GET', ['reviews', P.id, 'deletion']], ['POST', ['reviews', P.id, 'delete'], { reason: 'other' }],
        ['POST', ['reviews', P.id, 'restore'], {}], ['POST', ['reviews', P.id, 'purge'], { confirm: true }], ['GET', ['deleted']],
      ]) {
        const r = await admin(actor, m, seg, body)
        assert.strictEqual(r.status, status, `${actor} ${m} ${seg.join('/')}: ${JSON.stringify(r)}`)
      }
    }
    assert.strictEqual(sqlOk(`select to_jsonb(p)::text from papers p where id = ${lit(P.id)}`), snapshot)
    assert.strictEqual(sqlOk(`select count(*) from admin_audit_events where action like 'paper_%'`), '0')
  })

  await check('the confirmation step names the research and counts what would go, without contacts, paths or note text', async () => {
    const r = await admin(A, 'GET', ['reviews', P.id, 'deletion'])
    assert.strictEqual(r.status, 200, JSON.stringify(r))
    const b = r.body
    assert.strictEqual(b.title, P.title)
    assert.strictEqual(b.record_public, true)
    assert.strictEqual(b.public_site_enabled, true)
    assert.strictEqual(b.retention_days, 30)
    assert.deepStrictEqual(b.removes, { files: 2, authors: 2, extraction_runs: 1, notes: 1, issues: 1, approvals: 1, article_versions: 1, reader_permission: true, public_address: true })
    const text = JSON.stringify(b)
    for (const secret of ['@example.invalid', '+2499', P.filePath, 'Private note', 'Dr Private']) assert.ok(!text.includes(secret), secret)
  })

  await check('delete: a reason from the fixed list is required; anything else is refused before the database', async () => {
    for (const body of [{}, { reason: 'because' }, { reason: 'other', note: 'free text' }, { reason: 'other', extra: 1 }]) {
      const r = await admin(A, 'POST', ['reviews', P.id, 'delete'], body)
      assert.strictEqual(r.status, 400, JSON.stringify(body))
    }
    assert.strictEqual(sqlOk(`select deleted_at is null from papers where id = ${lit(P.id)}`), 't')
  })

  let purgeAfter
  await check('delete: hidden at once from the queue, staff pages, duplicates, every public path, the reader and the private link; files kept', async () => {
    const r = await admin(A, 'POST', ['reviews', P.id, 'delete'], { reason: 'test_or_duplicate' })
    assert.strictEqual(r.status, 200, JSON.stringify(r))
    purgeAfter = r.body.purge_after
    assert.ok(Math.abs(new Date(purgeAfter) - Date.now() - 30 * 864e5) < 60e3)
    const queue = (await admin(A, 'GET', ['queue'])).body
    assert.ok(!queue.items.some((x) => x.paper_id === P.id))
    assert.strictEqual(queue.items.find((x) => x.paper_id === SIB.id).exact_duplicates, 0)
    assert.strictEqual((await admin(A, 'GET', ['reviews', P.id])).status, 404)
    assert.strictEqual((await admin(A2, 'GET', ['reviews', P.id])).status, 404)
    assert.strictEqual((await admin(V, 'GET', ['reviews', P.id])).status, 403)
    assert.strictEqual((await admin(A, 'POST', ['reviews', P.id, 'files', 'access'], {})).status, 404)
    assert.strictEqual((await admin(A, 'POST', ['reviews', P.id, 'notes'], { body: 'x' })).status, 404)
    assert.strictEqual((await admin(A, 'GET', ['reviews', P.id, 'deletion'])).status, 404)
    const sib = (await admin(A, 'GET', ['reviews', SIB.id])).body
    assert.ok(!sib.duplicates.items.some((x) => x.paper_id === P.id))
    const e = q('publication_eligibility', P.id)
    assert.strictEqual(e.record_public, false)
    assert.ok(e.reasons.includes('deleted'))
    assert.strictEqual(q('public_record', P.publicId), null)
    assert.strictEqual(q('public_document', P.publicId), null)
    assert.ok(!JSON.stringify(q('public_catalogue', {})).includes(P.publicId))
    assert.ok(!JSON.stringify(q('public_sitemap')).includes(P.publicId))
    assert.strictEqual(q('public_record_event', P.publicId, 'page_view', 'b'.repeat(64)), 'not_eligible')
    assert.strictEqual(q('public_activity', P.publicId), null)
    assert.strictEqual(q('knowledge_source', P.publicId), null)
    assert.strictEqual(q('knowledge_article', P.publicId), null)
    assert.ok(psql(`select get_paper_for_confirmation(${lit(P.token)})`).error || q('get_paper_for_confirmation', P.token) === null)
    assert.ok(psql(`select knowledge_permission(${lit(P.hash)}, 'en')`).error)
    // The sibling is untouched and still public.
    assert.ok(q('public_record', SIB.publicId))
    assert.ok(storage.objects.has(P.filePath))
    const ev = json(`select detail from admin_audit_events where paper_id = ${lit(P.id)} and action = 'paper_deleted'`)
    assert.strictEqual(ev.reason, 'test_or_duplicate')
    assert.strictEqual(ev.was_public, true)
    assert.ok(!JSON.stringify(ev).includes('Groundwater'))
  })

  await check('deleting twice is a clear conflict; the deleted list is for administrators and shows the removal date', async () => {
    const again = await admin(A2, 'POST', ['reviews', P.id, 'delete'], { reason: 'other' })
    assert.deepStrictEqual([again.status, again.body.reason], [409, 'already_deleted'])
    const list = await admin(A2, 'GET', ['deleted'])
    assert.strictEqual(list.status, 200)
    assert.deepStrictEqual(list.body.map((x) => [x.paper_id, x.reason, x.deleted_by_email, x.purge_started]), [[P.id, 'test_or_duplicate', 'admin@example.invalid', false]])
    assert.strictEqual(new Date(list.body[0].purge_after).toISOString(), new Date(purgeAfter).toISOString())
  })

  await check('restore: everything returns exactly as it was, including the public page, reader and private link', async () => {
    const r = await admin(A2, 'POST', ['reviews', P.id, 'restore'], {})
    assert.strictEqual(r.status, 200, JSON.stringify(r))
    assert.ok(q('public_record', P.publicId))
    assert.ok(q('knowledge_source', P.publicId))
    assert.strictEqual(q('get_paper_for_confirmation', P.token).paper_id, P.id)
    assert.strictEqual((await admin(V, 'GET', ['reviews', P.id])).status, 200, 'the volunteer assignment survives')
    assert.ok((await admin(A, 'GET', ['queue'])).body.items.some((x) => x.paper_id === P.id))
    assert.deepStrictEqual((await admin(A, 'GET', ['deleted'])).body, [])
    assert.strictEqual(sqlOk(`select count(*) from papers where id = ${lit(P.id)} and (deleted_by is not null or deletion_reason is not null or deleted_token_hash is not null)`), '0')
    const again = await admin(A, 'POST', ['reviews', P.id, 'restore'], {})
    assert.deepStrictEqual([again.status, again.body.reason], [409, 'not_deleted'])
  })

  await check('append-only stays append-only: notes, approvals, reader permissions and the audit log refuse deletion outside a purge', () => {
    for (const t of ['review_notes', 'review_approvals', 'knowledge_permissions', 'admin_audit_events']) {
      assert.ok(psql(`delete from ${t} where paper_id = ${lit(P.id)}`).error, t)
      // Even with the purge marker set by hand, while the paper is not being removed.
      assert.ok(psql(`select set_config('sarp.purging_paper', ${lit(P.id)}, false); delete from ${t} where paper_id = ${lit(P.id)}`).error, `${t} with marker`)
    }
    assert.ok(psql('truncate admin_audit_events').error)
  })

  await check('removal for good waits 30 days: early purge needs the explicit request; due papers are removed when an administrator opens the queue', async () => {
    assert.strictEqual((await admin(A, 'POST', ['reviews', P.id, 'delete'], { reason: 'not_research' })).status, 200)
    assert.deepStrictEqual(q('admin_purge_due', A, 3), [])
    assert.deepStrictEqual(q('admin_purge_prepare', A, P.id, false), { ok: false, error: 'retention_not_over' })
    assert.strictEqual((await admin(A, 'POST', ['reviews', P.id, 'purge'], { confirm: false })).status, 400)
    assert.strictEqual((await admin(A, 'POST', ['reviews', P.id, 'purge'], {})).status, 400)
    assert.strictEqual(sqlOk(`select purge_started_at is null from papers where id = ${lit(P.id)}`), 't')
    // The window passes.
    sqlOk(`update papers set deleted_at = now() - interval '31 days' where id = ${lit(P.id)}`)
    assert.deepStrictEqual(q('admin_purge_due', A, 3), [P.id])
  })

  await check('a volunteer opening the queue never triggers removal', async () => {
    assert.ok(psql(`select admin_purge_due(${lit(V)}, 3)`).error)
    const r = await admin(V, 'GET', ['queue'])
    assert.strictEqual(r.status, 200)
    assert.strictEqual(sqlOk(`select count(*) from papers where id = ${lit(P.id)}`), '1')
  })

  await check('removal for good: files, the paper and every row that points to it are gone; a shared co-author stays; the audit log keeps who, when and why without content', async () => {
    const r = await admin(A2, 'GET', ['queue'])
    assert.strictEqual(r.status, 200)
    assert.strictEqual(sqlOk(`select count(*) from papers where id = ${lit(P.id)}`), '0')
    assert.deepStrictEqual(rowsReferencing(P.id), {})
    assert.ok(![...storage.objects.keys()].some((k) => k.includes(P.id)), 'no stored object left for the paper')
    assert.strictEqual(sqlOk(`select count(*) from researchers where id = ${lit(P.own)}`), '0', 'the author only this paper had is removed')
    assert.strictEqual(sqlOk(`select count(*) from researchers where id = ${lit(shared)}`), '1', 'a co-author of another paper stays')
    assert.strictEqual(sqlOk(`select count(*) from paper_researchers where researcher_id = ${lit(shared)}`), '1')
    assert.strictEqual(sqlOk(`select count(*) from public_records where public_id = ${lit(P.publicId)}`), '0')
    // The sibling is complete and still public.
    assert.ok(q('public_record', SIB.publicId))
    assert.strictEqual(sqlOk(`select count(*) from review_notes where paper_id = ${lit(SIB.id)}`), '1')
    const purged = json(`select detail from admin_audit_events where paper_id = ${lit(P.id)} and action = 'paper_purged'`)
    assert.strictEqual(purged.reason, 'not_research')
    assert.strictEqual(purged.deleted_by, A)
    assert.strictEqual(purged.objects_removed, 2)
    assert.strictEqual(purged.researchers_removed, 1)
    assert.strictEqual(purged.acceptance, null)
    assert.ok(/^[0-9a-f]{64}$/.test(purged.file_sha256))
    // Nothing in the whole audit trail of this paper carries its content or contacts.
    const all = sqlOk(`select coalesce(json_agg(e), '[]')::text from admin_audit_events e where paper_id = ${lit(P.id)}`)
    for (const s of ['Groundwater', 'Gezira', 'Only Author', '@example.invalid', 'Private note', 'private abstract', P.filePath]) assert.ok(!all.includes(s), s)
    assert.ok(Number(sqlOk(`select count(*) from admin_audit_events where paper_id = ${lit(P.id)}`)) > 5, 'earlier audit events are kept')
    assert.deepStrictEqual((await admin(A, 'GET', ['deleted'])).body, [])
  })

  await check('a new-path submission removed early on explicit request: the acceptance record, the uploaded file and the submitter go; the audit keeps only non-personal acceptance facts', async () => {
    assert.ok(storage.objects.has(NP.path))
    assert.strictEqual((await admin(A, 'POST', ['reviews', NP.id, 'delete'], { reason: 'submitter_request' })).status, 200)
    const r = await admin(A, 'POST', ['reviews', NP.id, 'purge'], { confirm: true })
    assert.strictEqual(r.status, 200, JSON.stringify(r))
    assert.deepStrictEqual(rowsReferencing(NP.id), {})
    assert.strictEqual(sqlOk(`select count(*) from submission_acceptances where id = ${lit(NP.intentId)}`), '0')
    assert.ok(!storage.objects.has(NP.path))
    assert.strictEqual(sqlOk(`select count(*) from researchers where email = 'acceptance.person@example.invalid'`), '0')
    const purged = json(`select detail from admin_audit_events where paper_id = ${lit(NP.id)} and action = 'paper_purged'`)
    assert.strictEqual(purged.acceptance.agreement_version_id, 'submission-terms-2026-09-25-en')
    assert.strictEqual(purged.acceptance.claimed_role, 'author')
    const all = sqlOk(`select coalesce(json_agg(e), '[]')::text from admin_audit_events e where paper_id = ${lit(NP.id)}`)
    for (const s of ['Acceptance Person', 'acceptance.person', NP.path]) assert.ok(!all.includes(s), s)
    assert.ok(psql(`select get_paper_for_confirmation(${lit(NP.token)})`).error || q('get_paper_for_confirmation', NP.token) === null)
  })

  await check('a storage failure removes nothing else and blocks restore; retrying completes the removal', async () => {
    const X = await richLegacyPaper({})
    assert.strictEqual((await admin(A, 'POST', ['reviews', X.id, 'delete'], { reason: 'other' })).status, 200)
    const realRemove = storage.remove
    storage.remove = async () => ({ data: null, error: { message: 'synthetic outage' } })
    const r = await admin(A, 'POST', ['reviews', X.id, 'purge'], { confirm: true })
    storage.remove = realRemove
    assert.deepStrictEqual([r.status, r.body.reason], [503, 'storage_unavailable'])
    assert.strictEqual(sqlOk(`select count(*) from papers where id = ${lit(X.id)} and purge_started_at is not null`), '1')
    assert.strictEqual(sqlOk(`select count(*) from review_notes where paper_id = ${lit(X.id)}`), '1')
    const restore = await admin(A, 'POST', ['reviews', X.id, 'restore'], {})
    assert.deepStrictEqual([restore.status, restore.body.reason], [409, 'purge_in_progress'])
    assert.strictEqual((await admin(A, 'GET', ['deleted'])).body.find((x) => x.paper_id === X.id).purge_started, true)
    assert.strictEqual((await admin(A, 'POST', ['reviews', X.id, 'purge'], { confirm: true })).status, 200)
    assert.deepStrictEqual(rowsReferencing(X.id), {})
  })

  await check('an extraction still running holds back removal for good', async () => {
    const X = await richLegacyPaper({})
    assert.strictEqual((await admin(A, 'POST', ['reviews', X.id, 'delete'], { reason: 'other' })).status, 200)
    sqlOk(`update papers set extraction_status = 'processing', extraction_started_at = now() where id = ${lit(X.id)}`)
    const r = await admin(A, 'POST', ['reviews', X.id, 'purge'], { confirm: true })
    assert.deepStrictEqual([r.status, r.body.reason], [409, 'extraction_running'])
    assert.strictEqual(sqlOk(`select purge_started_at is null from papers where id = ${lit(X.id)}`), 't')
    sqlOk(`update papers set extraction_started_at = now() - interval '11 minutes' where id = ${lit(X.id)}`)
    assert.strictEqual((await admin(A, 'POST', ['reviews', X.id, 'purge'], { confirm: true })).status, 200)
  })

  await check('the purge path cannot be used on a paper that is not deleted', async () => {
    assert.deepStrictEqual(q('admin_purge_prepare', A, SIB.id, true), { ok: false, error: 'not_deleted' })
    assert.deepStrictEqual(q('admin_purge_paper', A, SIB.id, 0), { ok: false, error: 'not_prepared' })
    assert.strictEqual((await admin(A, 'POST', ['reviews', SIB.id, 'purge'], { confirm: true })).status, 409)
    assert.ok(q('public_record', SIB.publicId))
  })

  execFileSync('dropdb', ['--if-exists', DB])
  if (failed) {
    console.error(`\n${failed} check(s) failed.`)
    process.exit(1)
  }
  console.log('\nAll checks passed.')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
