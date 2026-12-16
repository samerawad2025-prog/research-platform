// lib/public/homeStats.js
//
// Launch plan day 5: the honest live counts on the home page. Counted from
// the public catalogue only (public_catalogue(), the same function and
// fields as /research), so every number is something a visitor can check
// by browsing: public studies, researchers named on them, studies whose
// full text can be read, and the span of years. (Faculties are not counted:
// a department typed by hand and the school it belongs to would count as
// two.)
// Nothing private, no visit counts, no rounding up. If the catalogue
// cannot be read quickly, the home page shows no numbers rather than
// stale or invented ones.
// Plain CommonJS so it can be tested without Next.js.

const { withDeadline } = require('./activity')
const { clean } = require('./citation')

const HOME_BUDGET_MS = 1200
const PAGE = 50 // the most public_catalogue() returns per call
const MAX_PAGES = 40

// Every public record, page by page. Any failed page fails the whole count.
async function collect(supabase) {
  const items = []
  for (let page = 1; page <= MAX_PAGES; page++) {
    let r
    try {
      r = await supabase.rpc('public_catalogue', { p: { page, limit: PAGE } })
    } catch {
      return { error: true }
    }
    const d = r?.data
    if (r?.error || !d || d.ok !== true || !Array.isArray(d.items)) return { error: true }
    items.push(...d.items)
    if (d.items.length === 0 || items.length >= (Number(d.total) || 0)) return { data: items }
  }
  // More records than the home page reads: no partial number is shown.
  return { error: true }
}

// The same person can be recorded with different spacing or capitals on
// two records; those count once. Different spellings still count twice:
// names are never merged by guessing.
const nameKey = (n) => clean(n).toLocaleLowerCase('en')

function computeStats(items) {
  const people = new Set()
  const years = []
  let fullText = 0
  for (const r of items) {
    for (const a of r.authors || []) if (clean(a?.name)) people.add(nameKey(a.name))
    if (/^\d{4}$/.test(String(r.year || ''))) years.push(Number(r.year))
    if (r.fulltext) fullText++
  }
  return {
    studies: items.length,
    researchers: people.size,
    fullText,
    yearFrom: years.length ? Math.min(...years) : null,
    yearTo: years.length ? Math.max(...years) : null,
  }
}

// { data } | { error: true }
async function loadHomeStats(supabase, budgetMs = HOME_BUDGET_MS) {
  if (!supabase) return { error: true }
  try {
    const r = await withDeadline(budgetMs, () => collect(supabase))
    if (!r || typeof r !== 'object' || r.error || !Array.isArray(r.data)) return { error: true }
    return { data: computeStats(r.data) }
  } catch {
    return { error: true }
  }
}

module.exports = { computeStats, loadHomeStats, collect, HOME_BUDGET_MS }
