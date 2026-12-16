// lib/public/exportCatalogue.js
//
// Launch plan day 4: the whole public catalogue, or the current search
// results, as one file for a spreadsheet, a statistics package or a
// reference manager: GET /research/export?format=csv|ris|bibtex&<filters>.
//
// Built from public_catalogue(), the same database function and the same
// filters as the /research page, so it lists exactly the records that page
// lists: public records only, allowlisted fields only. That function leaves
// out abstracts and supervisor names, and so does every export: abstracts
// stay under their authors' copyright and are read on each record page.
// Any failed page of results fails the whole export: a partial file is
// never presented as the catalogue.
// Plain CommonJS so it can be tested without Next.js.

const { isPublicEnabled, recordUrl, parseFilters } = require('./server')
const { clean, authorsOf, ris, bibtex } = require('./citation')

const PAGE = 50 // the most public_catalogue() returns per call
const MAX_RECORDS = 5000
const EXPORT_LIMIT = [30, 600] // exports per client per 10 minutes

const FORMATS = {
  csv: { type: 'text/csv; charset=utf-8', ext: 'csv' },
  ris: { type: 'application/x-research-info-systems; charset=utf-8', ext: 'ris' },
  bibtex: { type: 'application/x-bibtex; charset=utf-8', ext: 'bib' },
}

async function rpc(supabase, name, args) {
  try {
    const { data, error } = await supabase.rpc(name, args)
    return error ? { error: true } : { data }
  } catch {
    return { error: true }
  }
}

// Every matching record, page by page, in the catalogue's own order.
async function collect(supabase, filters) {
  const items = []
  const f = { ...filters }
  delete f.page
  for (let page = 1; items.length < MAX_RECORDS; page++) {
    const r = await rpc(supabase, 'public_catalogue', { p: { ...f, page, limit: PAGE } })
    if (r.error || !r.data || r.data.ok !== true || !Array.isArray(r.data.items)) return { error: true }
    items.push(...r.data.items)
    const total = Number(r.data.total) || 0
    if (r.data.items.length === 0 || items.length >= total) return { data: items.slice(0, MAX_RECORDS), total }
  }
  return { data: items, total: items.length }
}

// A cell a spreadsheet would read as a formula (=, +, -, @, tab, CR) is
// prefixed with an apostrophe, so opening the file never runs anything.
function csvCell(v) {
  let s = v == null ? '' : String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

const CSV_COLUMNS = ['public_id', 'url', 'title', 'title_ar', 'authors', 'year', 'document_type', 'degree', 'faculty_or_department', 'institution', 'institution_ar', 'full_text_public', 'approved_at']

function unitOf(r) {
  const u = r.unit
  return u ? clean(u.text || u.name_en || u.name_ar) : ''
}

function csv(items, urlFor) {
  const rows = items.map((r) => {
    return [
      r.public_id,
      urlFor(r.public_id) || '',
      clean(r.title),
      clean(r.title_ar),
      authorsOf(r).join('; '),
      /^\d{4}$/.test(String(r.year || '')) ? r.year : '',
      r.document_type || '',
      clean(r.degree_type),
      unitOf(r),
      clean(r.institution?.name_en),
      clean(r.institution?.name_ar),
      r.fulltext ? 'yes' : 'no',
      r.approved_at ? String(r.approved_at).slice(0, 10) : '',
    ]
  })
  // A byte-order mark so Excel opens Arabic text as UTF-8.
  return `﻿${[CSV_COLUMNS, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')}\r\n`
}

function build(format, items, urlFor) {
  if (format === 'csv') return csv(items, urlFor)
  if (format === 'ris') return items.map((r) => ris(r, urlFor(r.public_id))).join('\r\n')
  return items.map((r) => bibtex(r, urlFor(r.public_id))).join('\n')
}

async function handleExport({ method = 'GET', query = {}, supabase, headers, clientKey, env = process.env }) {
  const base = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }
  if (!isPublicEnabled(env)) return { status: 404, headers: base, body: 'Not found.' }
  const format = String(query.format || '')
  const f = FORMATS[format]
  if (!f) return { status: 400, headers: base, body: 'Unknown format. Use csv, ris or bibtex.' }
  if (!supabase) return { status: 503, headers: base, body: 'Temporarily unavailable.' }

  // Proportionate limit, keyed like the document route: a keyed hash of the
  // client for the current UTC day, never the address itself.
  const { clientHash } = require('./activity')
  const key = `public_export:${clientHash(env, clientKey, headers).slice(0, 32)}`
  const lim = await rpc(supabase, 'consume_submission_rate_limit', { p_key: key, p_limit: EXPORT_LIMIT[0], p_window_seconds: EXPORT_LIMIT[1] })
  if (lim.error) return { status: 503, headers: base, body: 'Temporarily unavailable.' }
  if (lim.data !== true) return { status: 429, headers: { ...base, 'Retry-After': '600' }, body: 'Too many requests. Please try again later.' }

  const r = await collect(supabase, parseFilters(query))
  if (r.error) return { status: 503, headers: base, body: 'Temporarily unavailable.' }
  const day = new Date().toISOString().slice(0, 10)
  const out = {
    ...base,
    'Content-Type': f.type,
    'Content-Disposition': `attachment; filename="sarp-catalogue-${day}.${f.ext}"`,
    'X-Record-Count': String(r.data.length),
  }
  if (method === 'HEAD') return { status: 200, headers: out, body: null }
  return { status: 200, headers: out, body: build(format, r.data, (id) => recordUrl(id, env)) }
}

module.exports = { handleExport, collect, csv, csvCell, build, CSV_COLUMNS, FORMATS, EXPORT_LIMIT, MAX_RECORDS }
