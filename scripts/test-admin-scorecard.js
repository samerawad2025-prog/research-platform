#!/usr/bin/env node
//
// Phase 4 M2 pilot scorecard: aggregation rules and the admin route's
// authorization, with no database or network.
//
// Run: node scripts/test-admin-scorecard.js

const assert = require('node:assert')
const { buildScorecard, validSince } = require('../lib/admin/scorecard')
const { handleAdmin } = require('../lib/admin/handlers')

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

const USER = '11111111-1111-4111-8111-111111111111'
const TOKEN = 'eyJhbGciOiJIUzI1NiJ9.' + 'a'.repeat(60) + '.' + 'b'.repeat(30)
const NOW = new Date('2026-12-12T12:00:00Z')

const PAPERS = [
  // Before the cohort: excluded whenever since is 2026-12-01.
  { id: 'old', created_at: '2026-11-20T10:00:00Z', metadata_confirmed_at: '2026-11-20T11:00:00Z', extraction_status: 'completed', failure_code: null, manual_entry_source: null, document_type: 'thesis', title: 'SECRET TITLE' },
  { id: 'a', created_at: '2026-12-01T00:00:00Z', metadata_confirmed_at: '2026-12-02T09:00:00Z', extraction_status: 'completed', failure_code: null, manual_entry_source: null, document_type: 'thesis' },
  { id: 'b', created_at: '2026-12-03T08:00:00Z', metadata_confirmed_at: '2026-12-05T12:00:00Z', extraction_status: 'partial', failure_code: 'api_error', manual_entry_source: null, document_type: 'journal_article' },
  { id: 'c', created_at: '2026-12-04T08:00:00Z', metadata_confirmed_at: '2026-12-04T09:00:00Z', extraction_status: 'failed', failure_code: 'timeout', manual_entry_source: 'researcher', document_type: null },
  { id: 'd', created_at: '2026-12-06T08:00:00Z', metadata_confirmed_at: null, extraction_status: 'failed', failure_code: null, manual_entry_source: null, document_type: 'not_research' },
  { id: 'e', created_at: '2026-12-07T08:00:00Z', metadata_confirmed_at: null, extraction_status: 'pending', failure_code: null, manual_entry_source: null, document_type: null },
]
const REVIEWS = [
  { paper_id: 'old', status: 'approved' },
  { paper_id: 'a', status: 'approved' },
  { paper_id: 'b', status: 'pending' },
  // c has no review row: confirmed and never decided, so pending.
  { paper_id: 'd', status: 'declined' }, // not confirmed: not counted as a review outcome
]
const PERMISSIONS = [
  { id: 1, paper_id: 'a', granted: true },
  { id: 2, paper_id: 'a', granted: false }, // later withdrawal wins
  { id: 3, paper_id: 'b', granted: true },
  { id: 4, paper_id: 'old', granted: true },
]
const ACTIVITY = [
  { paper_id: 'a', event: 'page_view', count: 7 },
  { paper_id: 'a', event: 'citation_export', count: 2 },
  { paper_id: 'old', event: 'page_view', count: 100 },
  { paper_id: 'b', event: 'unknown_event', count: 9 },
]

function card(since = '2026-12-01') {
  return buildScorecard({ papers: PAPERS, reviews: REVIEWS, permissions: PERMISSIONS, activity: ACTIVITY, since, now: NOW })
}

function harness({ role = 'administrator', tables = {}, tableError = null } = {}) {
  const reads = []
  const lines = []
  const supabase = {
    rpc: async (name) => (name === 'admin_context' ? (role ? { data: { role }, error: null } : { data: null, error: { message: 'admin:forbidden' } }) : { data: null, error: { message: 'unexpected' } }),
    auth: { getUser: async () => ({ data: { user: { id: USER } }, error: null }) },
    from(table) {
      const filters = []
      const q = {
        select: () => q,
        gte: (col, value) => { filters.push([col, value]); return q },
        range: async () => {
          reads.push({ table, filters })
          if (tableError === table) return { data: null, error: { code: '42P01', message: 'relation "x" does not exist with private detail' } }
          let rows = tables[table] || []
          for (const [col, value] of filters) rows = rows.filter((r) => r[col] >= value)
          return { data: rows, error: null }
        },
      }
      return q
    },
  }
  const log = { log: (...a) => lines.push(a.join(' ')), warn: (...a) => lines.push(a.join(' ')), error: (...a) => lines.push(a.join(' ')) }
  const call = (query = {}) => handleAdmin({ method: 'GET', segments: ['scorecard'], query, supabase, storage: {}, env: { ADMIN_REVIEW: 'enabled' }, token: TOKEN, log })
  return { call, reads, lines }
}

const TABLES = { papers: PAPERS, paper_reviews: REVIEWS, knowledge_permissions: PERMISSIONS, activity_counts: ACTIVITY }

async function main() {
  await check('cohort: only submissions started on or after the date are counted', () => {
    const c = card()
    assert.deepStrictEqual(c.submissions, { started: 5, confirmed: 3, not_confirmed: 2 })
    assert.strictEqual(card(null).submissions.started, 6, 'no date means every submission')
  })

  await check('processing: statuses, failure reasons (legacy not-research rows without a code included), manual entry', () => {
    const c = card()
    assert.deepStrictEqual(c.processing.extraction, { pending: 1, processing: 0, completed: 1, partial: 1, failed: 2 })
    assert.deepStrictEqual(c.processing.failure_codes, { api_error: 1, timeout: 1, not_research: 1 })
    assert.strictEqual(c.processing.manual_entries, 1)
    assert.strictEqual(c.processing.not_research, 1)
    const legacy = buildScorecard({ papers: [{ id: 'x', created_at: '2026-12-01T00:00:00Z', extraction_status: 'failed', failure_code: null, document_type: null }], now: NOW })
    assert.deepStrictEqual(legacy.processing.failure_codes, { unrecorded: 1 }, 'a missing code is labelled, never guessed')
  })

  await check('review outcomes count confirmed submissions only; no review row is pending', () => {
    const c = card()
    assert.deepStrictEqual(c.review, { pending: 2, needs_changes: 0, reviewed: 0, approved: 1, declined: 0, withdrawn: 0 })
  })

  await check('backlog: awaiting a decision and the age of the oldest, from confirmation time', () => {
    const c = card()
    assert.strictEqual(c.backlog.awaiting_decision, 2)
    assert.strictEqual(c.backlog.oldest_waiting_days, 8, 'paper c confirmed 4 December, snapshot 12 December')
    const none = buildScorecard({ papers: [], now: NOW })
    assert.strictEqual(none.backlog.oldest_waiting_days, null)
  })

  await check('reader permission: the latest choice per paper decides; no row is no choice', () => {
    assert.deepStrictEqual(card().reader_permission, { granted: 1, not_granted: 1, no_choice: 3 })
  })

  await check('activity: cohort papers and known events only', () => {
    assert.deepStrictEqual(card().activity, { page_view: 7, document_open: 0, document_download: 0, citation_export: 2 })
  })

  await check('the scorecard carries aggregates only: no title, id or other row content', () => {
    const text = JSON.stringify(card(null))
    assert.ok(!text.includes('SECRET TITLE'))
    for (const id of ['"old"', '"a"', '"b"']) assert.ok(!text.includes(id), id)
  })

  await check('since: a real YYYY-MM-DD date or nothing', () => {
    assert.deepStrictEqual(validSince(undefined), { ok: true, since: null })
    assert.deepStrictEqual(validSince(''), { ok: true, since: null })
    assert.deepStrictEqual(validSince('2026-12-01'), { ok: true, since: '2026-12-01' })
    for (const bad of ['2026-02-30', '2026-12-1', '12/01/2026', '2026-12-01T00:00:00Z', "2026-12-01' or 1=1", ['2026-12-01']]) {
      assert.strictEqual(validSince(bad).ok, false, String(bad))
    }
  })

  await check('route: administrators get the scorecard, filtered in the database by date', async () => {
    const h = harness({ tables: TABLES })
    const r = await h.call({ since: '2026-12-01' })
    assert.strictEqual(r.status, 200)
    assert.strictEqual(r.body.submissions.started, 5)
    assert.deepStrictEqual(h.reads.find((x) => x.table === 'papers').filters, [['created_at', '2026-12-01T00:00:00Z']])
  })

  await check('route: a volunteer or a non-staff account is refused before any table is read', async () => {
    for (const role of ['volunteer', null]) {
      const h = harness({ role, tables: TABLES })
      const r = await h.call()
      assert.strictEqual(r.status, 403, String(role))
      assert.strictEqual(h.reads.length, 0)
    }
  })

  await check('route: an invalid date is 400 and reads nothing', async () => {
    const h = harness({ tables: TABLES })
    const r = await h.call({ since: 'yesterday' })
    assert.strictEqual(r.status, 400)
    assert.strictEqual(r.body.field, 'since')
    assert.strictEqual(h.reads.length, 0)
  })

  await check('route: a read failure is 503 and the log names the table, not the database message', async () => {
    const h = harness({ tables: TABLES, tableError: 'knowledge_permissions' })
    const r = await h.call()
    assert.strictEqual(r.status, 503)
    assert.strictEqual(r.body.reason, 'database_not_ready')
    const log = h.lines.join('\n')
    assert.ok(log.includes('admin_scorecard_failed') && log.includes('knowledge_permissions'))
    assert.ok(!log.includes('private detail') && !JSON.stringify(r.body).includes('private detail'))
  })

  await check('deleted submissions (migration 0023) leave the scorecard at once, with their review and permission rows', () => {
    const deleted = { id: 'x', created_at: '2026-12-08T08:00:00Z', metadata_confirmed_at: '2026-12-08T09:00:00Z', extraction_status: 'completed', failure_code: null, manual_entry_source: null, document_type: 'thesis', deleted_at: '2026-12-09T00:00:00Z' }
    const withDeleted = buildScorecard({ papers: [...PAPERS, deleted], reviews: [...REVIEWS, { paper_id: 'x', status: 'pending' }], permissions: [...PERMISSIONS, { id: 9, paper_id: 'x', granted: true }], activity: ACTIVITY, since: '2026-12-01', now: NOW })
    assert.deepStrictEqual(withDeleted, card(), 'identical to the scorecard without the deleted submission')
  })

  if (failed) {
    console.error(`\n${failed} check(s) failed.`)
    process.exit(1)
  }
  console.log('\nAll checks passed.')
}

main()
