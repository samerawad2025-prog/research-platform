// lib/admin/scorecard.js
//
// Phase 4 M2: the counts in docs/pilot-kit.md "Weekly scorecard" that the
// platform can answer by itself, for one cohort (submissions started on or
// after a date). Administrators only; aggregates only, never a title, name,
// contact or token. Measures the database does not hold (participation,
// usability, review minutes, abandoned forms) are not estimated here: the
// page names them as recorded by hand.
//
// Read with the service-role client after the route has confirmed an
// active administrator through admin_context, the same pattern as the staff
// lookup. No migration, write or new permission.

const MAX_ROWS = 5000
const REVIEW_STATUSES = ['pending', 'needs_changes', 'reviewed', 'approved', 'declined', 'withdrawn']
const EXTRACTION_STATUSES = ['pending', 'processing', 'completed', 'partial', 'failed']
const ACTIVITY_EVENTS = ['page_view', 'document_open', 'document_download', 'citation_export']
const DAY = 86400000

function validSince(value) {
  if (value === undefined || value === null || value === '') return { ok: true, since: null }
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return { ok: false }
  const d = new Date(value + 'T00:00:00Z')
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) return { ok: false }
  return { ok: true, since: value }
}

function zeroes(keys) {
  return Object.fromEntries(keys.map((k) => [k, 0]))
}

// Pure: rows in, aggregates out. `now` is injectable for tests.
function buildScorecard({ papers = [], reviews = [], permissions = [], activity = [], since = null, now = new Date(), truncated = false }) {
  const start = since ? Date.parse(since + 'T00:00:00Z') : null
  // A deleted submission (migration 0023) is out of the queue and every
  // staff page, so it is out of the scorecard too, from the moment it is
  // deleted rather than only after the purge.
  const cohort = papers.filter((p) => !p.deleted_at && (start === null || Date.parse(p.created_at) >= start))
  const ids = new Set(cohort.map((p) => p.id))
  const reviewOf = new Map(reviews.filter((r) => ids.has(r.paper_id)).map((r) => [r.paper_id, r]))

  // Latest permission row per paper decides (rows are append-only).
  const latestPermission = new Map()
  for (const k of permissions) {
    if (!ids.has(k.paper_id)) continue
    const prev = latestPermission.get(k.paper_id)
    if (!prev || Number(k.id) > Number(prev.id)) latestPermission.set(k.paper_id, k)
  }

  const confirmed = cohort.filter((p) => p.metadata_confirmed_at)
  const extraction = zeroes(EXTRACTION_STATUSES)
  const failureCodes = {}
  let manualEntries = 0
  let notResearch = 0
  for (const p of cohort) {
    if (p.extraction_status in extraction) extraction[p.extraction_status]++
    if (p.extraction_status === 'failed' || p.extraction_status === 'partial') {
      const code = p.failure_code || (p.document_type === 'not_research' ? 'not_research' : 'unrecorded')
      failureCodes[code] = (failureCodes[code] || 0) + 1
    }
    if (p.manual_entry_source) manualEntries++
    if (p.document_type === 'not_research') notResearch++
  }

  // Review outcome is counted for confirmed submissions only; a confirmed
  // paper with no review row has never been decided, so it is pending.
  const review = zeroes(REVIEW_STATUSES)
  let oldestWaiting = null
  for (const p of confirmed) {
    const status = reviewOf.get(p.id)?.status || 'pending'
    if (status in review) review[status]++
    if (status === 'pending') {
      const at = Date.parse(p.metadata_confirmed_at)
      if (oldestWaiting === null || at < oldestWaiting) oldestWaiting = at
    }
  }

  const activityTotals = zeroes(ACTIVITY_EVENTS)
  for (const a of activity) {
    if (ids.has(a.paper_id) && a.event in activityTotals) activityTotals[a.event] += Number(a.count) || 0
  }

  let permitted = 0
  let declined = 0
  for (const k of latestPermission.values()) k.granted ? permitted++ : declined++

  return {
    snapshot_at: now.toISOString(),
    since,
    truncated,
    submissions: { started: cohort.length, confirmed: confirmed.length, not_confirmed: cohort.length - confirmed.length },
    processing: { extraction, failure_codes: failureCodes, manual_entries: manualEntries, not_research: notResearch },
    review,
    backlog: {
      awaiting_decision: review.pending,
      oldest_waiting_days: oldestWaiting === null ? null : Math.max(0, Math.floor((now.getTime() - oldestWaiting) / DAY)),
      needs_changes: review.needs_changes,
    },
    reader_permission: { granted: permitted, not_granted: declined, no_choice: cohort.length - permitted - declined },
    activity: activityTotals,
  }
}

async function readAll(supabase, table, columns, filter) {
  let q = supabase.from(table).select(columns)
  if (filter) q = filter(q)
  const { data, error } = await q.range(0, MAX_ROWS - 1)
  if (error) throw Object.assign(new Error('scorecard_read_failed'), { table, pgCode: error.code ?? null })
  return { rows: data || [], full: (data || []).length >= MAX_ROWS }
}

async function loadScorecard(supabase, { since = null, now = new Date() } = {}) {
  const papers = await readAll(supabase, 'papers', 'id, created_at, metadata_confirmed_at, extraction_status, failure_code, manual_entry_source, document_type, deleted_at',
    since ? (q) => q.gte('created_at', since + 'T00:00:00Z') : null)
  const reviews = await readAll(supabase, 'paper_reviews', 'paper_id, status')
  const permissions = await readAll(supabase, 'knowledge_permissions', 'id, paper_id, granted')
  const activity = await readAll(supabase, 'activity_counts', 'paper_id, event, count')
  const truncated = [papers, reviews, permissions, activity].some((r) => r.full)
  return buildScorecard({ papers: papers.rows, reviews: reviews.rows, permissions: permissions.rows, activity: activity.rows, since, now, truncated })
}

module.exports = { buildScorecard, loadScorecard, validSince, REVIEW_STATUSES, EXTRACTION_STATUSES, ACTIVITY_EVENTS, MAX_ROWS }
