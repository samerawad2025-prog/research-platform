// lib/public/oai.js
//
// OAI-PMH 2.0 data provider at /oai, so open-access aggregators (BASE,
// CORE, OpenAIRE, WorldCat via OAIster) can harvest the public records and
// list them in their own search services. Metadata only, in simple Dublin
// Core (oai_dc), built from the same allowlisted public functions as the
// research pages: public_catalogue() to enumerate, public_record() for each
// record's abstract. Anything not public right now does not exist here.
//
// Protocol: https://www.openarchives.org/OAI/openarchivesprotocol.html
// - Datestamp = the date the record was approved for public access (UTC).
// - deletedRecord "no": a withdrawn record simply disappears, and the
//   repository does not report deletions.
// - No sets. Resumption tokens are stateless (offset + the request's
//   arguments) and never expire; 25 records per response.
// Plain CommonJS so it can be tested without Next.js.

const { isPublicEnabled, siteOrigin, recordUrl, getRecord, PUBLIC_ID } = require('./server')
const { collect } = require('./exportCatalogue')

const PAGE_SIZE = 25
const OAI_LIMIT = [120, 600] // requests per client per 10 minutes
const REPOSITORY_NAME = 'Sudanese Academic Research Platform'
const ADMIN_EMAIL = 'sarpcontact2026@gmail.com' // the public contact address in the site footer
const FALLBACK_EARLIEST = '2026-01-01T00:00:00Z'
const VERBS = ['Identify', 'ListMetadataFormats', 'ListSets', 'ListIdentifiers', 'ListRecords', 'GetRecord']
// Arguments each verb accepts; [required, optional, exclusive].
const ARGS = {
  Identify: [[], [], null],
  ListMetadataFormats: [[], ['identifier'], null],
  ListSets: [[], [], 'resumptionToken'],
  ListIdentifiers: [['metadataPrefix'], ['from', 'until', 'set'], 'resumptionToken'],
  ListRecords: [['metadataPrefix'], ['from', 'until', 'set'], 'resumptionToken'],
  GetRecord: [['identifier', 'metadataPrefix'], [], null],
}

// Characters XML 1.0 does not allow are dropped; the rest escaped.
function esc(v) {
  return String(v ?? '')
    .replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// The host name without a port: the oai-identifier scheme puts it between
// colons, and its schema allows only a domain name there.
function hostOf(origin) {
  try { return new URL(origin).hostname } catch { return '' }
}
const DOMAIN = /^[a-zA-Z][a-zA-Z0-9-]*(\.[a-zA-Z][a-zA-Z0-9-]*)+$/

function datestamp(iso) {
  const d = new Date(iso || '')
  return Number.isNaN(d.getTime()) ? null : d.toISOString().replace(/\.\d{3}Z$/, 'Z')
}

// "YYYY-MM-DD" or "YYYY-MM-DDThh:mm:ssZ"; returns { ms, day } or null.
function parseDate(s, endOfDay) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const d = new Date(`${s}T${endOfDay ? '23:59:59' : '00:00:00'}Z`)
    return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s ? null : { ms: d.getTime(), day: true }
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(s)) {
    const d = new Date(s)
    return Number.isNaN(d.getTime()) ? null : { ms: d.getTime(), day: false }
  }
  return null
}

function encodeToken(o) {
  return Buffer.from(JSON.stringify(o)).toString('base64url')
}
function decodeToken(t) {
  try {
    const o = JSON.parse(Buffer.from(String(t), 'base64url').toString('utf8'))
    if (!o || typeof o !== 'object' || !Number.isInteger(o.o) || o.o < 0 || o.p !== 'oai_dc') return null
    return o
  } catch { return null }
}

function identifierFor(host, publicId) {
  return `oai:${host}:${publicId}`
}
function publicIdOf(host, identifier) {
  const prefix = `oai:${host}:`
  const s = String(identifier || '')
  if (!s.startsWith(prefix)) return null
  const id = s.slice(prefix.length)
  return PUBLIC_ID.test(id) ? id : null
}

function header(host, r) {
  return `<header><identifier>${esc(identifierFor(host, r.public_id))}</identifier><datestamp>${esc(datestamp(r.approved_at) || FALLBACK_EARLIEST)}</datestamp></header>`
}

// The info:eu-repo vocabulary that OpenAIRE and many national aggregators
// read from dc:type and dc:rights. A thesis level is named only when the
// degree says it plainly; otherwise the plain "Thesis" type stands alone.
function thesisLevel(degree) {
  const d = String(degree || '')
  if (/\b(ph\.?\s?d|doctor|doctoral|doctorate|d\.?phil)\b/i.test(d) || /دكتوراه|دكتوراة/.test(d)) return 'doctoralThesis'
  if (/\b(master|m\.?\s?sc|m\.?\s?a|mba|m\.?\s?phil)\b/i.test(d) || /ماجستير/.test(d)) return 'masterThesis'
  if (/\b(bachelor|b\.?\s?sc|b\.?\s?a|bba)\b/i.test(d) || /bachelor|بكالوريوس/i.test(d)) return 'bachelorThesis'
  return ''
}
const FORMATS = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
}

function dc(r, env) {
  const el = (name, value, lang) => (value ? `<dc:${name}${lang ? ` xml:lang="${lang}"` : ''}>${esc(value)}</dc:${name}>` : '')
  const lines = [
    el('title', r.title, 'en'),
    el('title', r.title_ar, 'ar'),
    ...(r.authors || []).map((a) => el('creator', a?.name)),
    el('description', r.abstract, 'en'),
    el('description', r.abstract_ar && r.abstract_ar !== r.abstract ? r.abstract_ar : '', 'ar'),
    el('publisher', r.institution?.name_en, 'en'),
    el('publisher', r.institution?.name_ar, 'ar'),
    el('date', /^\d{4}$/.test(String(r.year || '')) ? r.year : ''),
    el('type', 'Text'),
    el('type', r.document_type === 'thesis' ? 'Thesis' : r.document_type === 'article' ? 'Article' : ''),
    el('type', r.document_type === 'article' ? 'info:eu-repo/semantics/article'
      : r.document_type === 'thesis' && thesisLevel(r.degree_type) ? `info:eu-repo/semantics/${thesisLevel(r.degree_type)}` : ''),
    el('format', FORMATS[r.fulltext?.format] || ''),
    el('identifier', recordUrl(r.public_id, env)),
    el('language', r.abstract ? 'en' : ''),
    el('language', r.abstract_ar ? 'ar' : ''),
    el('rights', r.fulltext ? 'info:eu-repo/semantics/openAccess' : 'info:eu-repo/semantics/metadataOnlyAccess'),
    el('rights', 'Copyright remains with the authors. Shown with their permission on the Sudanese Academic Research Platform.'),
  ].filter(Boolean)
  return '<oai_dc:dc xmlns:oai_dc="http://www.openarchives.org/OAI/2.0/oai_dc/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.openarchives.org/OAI/2.0/oai_dc/ http://www.openarchives.org/OAI/2.0/oai_dc.xsd">'
    + lines.join('') + '</oai_dc:dc>'
}

function envelope({ now, baseUrl, request, inner }) {
  const attrs = Object.entries(request || {}).map(([k, v]) => ` ${k}="${esc(v)}"`).join('')
  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<OAI-PMH xmlns="http://www.openarchives.org/OAI/2.0/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.openarchives.org/OAI/2.0/ http://www.openarchives.org/OAI/2.0/OAI-PMH.xsd">'
    + `<responseDate>${now.toISOString().replace(/\.\d{3}Z$/, 'Z')}</responseDate>`
    + `<request${attrs}>${esc(baseUrl)}</request>`
    + inner + '</OAI-PMH>\n'
}

function oaiError(code, message) {
  return `<error code="${code}">${esc(message)}</error>`
}

// Validates the arguments against the verb. Returns an error string or null.
function checkArgs(verb, q) {
  const [required, optional, exclusive] = ARGS[verb]
  const keys = Object.keys(q).filter((k) => k !== 'verb')
  if (exclusive && keys.includes(exclusive)) {
    return keys.length === 1 ? null : oaiError('badArgument', `${exclusive} is an exclusive argument.`)
  }
  for (const k of keys) {
    if (![...required, ...optional].includes(k)) return oaiError('badArgument', `Illegal argument: ${k}.`)
  }
  for (const k of required) {
    if (!q[k]) return oaiError('badArgument', `Missing required argument: ${k}.`)
  }
  return null
}

async function rateLimited(supabase, env, clientKey, headers) {
  const { clientHash } = require('./activity')
  const key = `public_oai:${clientHash(env, clientKey, headers).slice(0, 32)}`
  try {
    const { data, error } = await supabase.rpc('consume_submission_rate_limit', { p_key: key, p_limit: OAI_LIMIT[0], p_window_seconds: OAI_LIMIT[1] })
    if (error) return 'error'
    return data === true ? null : 'limited'
  } catch { return 'error' }
}

// The public records in harvest order (approval time, then id), each with
// its datestamp, optionally limited to [from, until].
async function harvestable(supabase, from, until) {
  const r = await collect(supabase, {})
  if (r.error) return { error: true }
  const items = r.data
    .filter((x) => PUBLIC_ID.test(String(x?.public_id || '')))
    .map((x) => ({ ...x, _ms: new Date(datestamp(x.approved_at) || FALLBACK_EARLIEST).getTime() }))
    .filter((x) => (from == null || x._ms >= from) && (until == null || x._ms <= until))
    .sort((a, b) => a._ms - b._ms || a.public_id.localeCompare(b.public_id))
  return { data: items, total: r.data.length }
}

async function handleOai({ query = {}, supabase, env = process.env, clientKey, headers, now = new Date() }) {
  const plain = { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
  const origin = siteOrigin(env)
  // Identifiers name the site's host, so the endpoint needs a fixed origin.
  if (!isPublicEnabled(env) || !origin) return { status: 404, headers: plain, body: 'Not found.' }
  const host = hostOf(origin)
  const baseUrl = `${origin}/oai`
  const xmlHeaders = { 'Content-Type': 'text/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300', 'X-Robots-Tag': 'noindex' }
  const reply = (request, inner) => ({ status: 200, headers: xmlHeaders, body: envelope({ now, baseUrl, request, inner }) })

  const q = {}
  for (const [k, v] of Object.entries(query)) {
    // A repeated argument is a badArgument (the route passes arrays through).
    if (Array.isArray(v)) return reply(null, oaiError('badArgument', `Repeated argument: ${k}.`))
    q[k] = String(v)
  }
  const verb = q.verb
  if (!VERBS.includes(verb)) return reply(null, oaiError('badVerb', verb ? 'Illegal verb.' : 'Missing verb.'))
  const argError = checkArgs(verb, q)
  if (argError) return reply(null, argError)
  const request = { ...q }

  if (!supabase) return { status: 503, headers: { ...plain, 'Retry-After': '600' }, body: 'Temporarily unavailable.' }
  const limit = await rateLimited(supabase, env, clientKey, headers)
  if (limit === 'error') return { status: 503, headers: { ...plain, 'Retry-After': '600' }, body: 'Temporarily unavailable.' }
  if (limit === 'limited') return { status: 503, headers: { ...plain, 'Retry-After': '600' }, body: 'Too many requests. Please try again later.' }
  const unavailable = { status: 503, headers: { ...plain, 'Retry-After': '600' }, body: 'Temporarily unavailable.' }

  if (verb === 'Identify') {
    const all = await harvestable(supabase)
    if (all.error) return unavailable
    const earliest = all.data.length ? datestamp(new Date(all.data[0]._ms).toISOString()) : FALLBACK_EARLIEST
    return reply(request, '<Identify>'
      + `<repositoryName>${esc(REPOSITORY_NAME)}</repositoryName><baseURL>${esc(baseUrl)}</baseURL>`
      + '<protocolVersion>2.0</protocolVersion>'
      + `<adminEmail>${esc(ADMIN_EMAIL)}</adminEmail>`
      + `<earliestDatestamp>${earliest}</earliestDatestamp>`
      + '<deletedRecord>no</deletedRecord><granularity>YYYY-MM-DDThh:mm:ssZ</granularity>'
      + (DOMAIN.test(host) ? '<description><oai-identifier xmlns="http://www.openarchives.org/OAI/2.0/oai-identifier" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.openarchives.org/OAI/2.0/oai-identifier http://www.openarchives.org/OAI/2.0/oai-identifier.xsd">'
      + `<scheme>oai</scheme><repositoryIdentifier>${esc(host)}</repositoryIdentifier><delimiter>:</delimiter><sampleIdentifier>${esc(identifierFor(host, 'abcdefghjkmn'))}</sampleIdentifier>`
      + '</oai-identifier></description>' : '') + '</Identify>')
  }

  if (verb === 'ListSets') {
    return reply(request, oaiError('noSetHierarchy', 'This repository does not support sets.'))
  }

  if (verb === 'ListMetadataFormats') {
    if (q.identifier) {
      const id = publicIdOf(host, q.identifier)
      if (!id) return reply(request, oaiError('idDoesNotExist', 'No such record.'))
      const r = await getRecord(supabase, id)
      if (r.error) return unavailable
      if (!r.data) return reply(request, oaiError('idDoesNotExist', 'No such record.'))
    }
    return reply(request, '<ListMetadataFormats><metadataFormat><metadataPrefix>oai_dc</metadataPrefix>'
      + '<schema>http://www.openarchives.org/OAI/2.0/oai_dc.xsd</schema>'
      + '<metadataNamespace>http://www.openarchives.org/OAI/2.0/oai_dc/</metadataNamespace></metadataFormat></ListMetadataFormats>')
  }

  if (verb === 'GetRecord') {
    if (q.metadataPrefix !== 'oai_dc') return reply(request, oaiError('cannotDisseminateFormat', 'Only oai_dc is available.'))
    const id = publicIdOf(host, q.identifier)
    if (!id) return reply(request, oaiError('idDoesNotExist', 'No such record.'))
    const r = await getRecord(supabase, id)
    if (r.error) return unavailable
    if (!r.data) return reply(request, oaiError('idDoesNotExist', 'No such record.'))
    return reply(request, `<GetRecord><record>${header(host, r.data)}<metadata>${dc(r.data, env)}</metadata></record></GetRecord>`)
  }

  // ListIdentifiers / ListRecords
  let state
  if (q.resumptionToken) {
    state = decodeToken(q.resumptionToken)
    if (!state) return reply(request, oaiError('badResumptionToken', 'The resumption token is invalid.'))
  } else {
    if (q.metadataPrefix !== 'oai_dc') return reply(request, oaiError('cannotDisseminateFormat', 'Only oai_dc is available.'))
    if (q.set) return reply(request, oaiError('noSetHierarchy', 'This repository does not support sets.'))
    const f = q.from ? parseDate(q.from, false) : null
    const u = q.until ? parseDate(q.until, true) : null
    // badArgument responses echo no arguments (protocol section 3.2.1).
    if ((q.from && !f) || (q.until && !u)) return reply(null, oaiError('badArgument', 'Dates must be YYYY-MM-DD or YYYY-MM-DDThh:mm:ssZ.'))
    if (f && u && f.day !== u.day) return reply(null, oaiError('badArgument', 'from and until must have the same granularity.'))
    if (f && u && f.ms > u.ms) return reply(null, oaiError('badArgument', 'from is later than until.'))
    state = { o: 0, p: 'oai_dc', f: f ? f.ms : null, u: u ? u.ms : null }
  }

  const all = await harvestable(supabase, state.f, state.u)
  if (all.error) return unavailable
  if (state.o > 0 && state.o >= all.data.length) return reply(request, oaiError('badResumptionToken', 'The resumption token is out of range.'))
  if (!all.data.length) return reply(request, oaiError('noRecordsMatch', 'No records match the request.'))
  const page = all.data.slice(state.o, state.o + PAGE_SIZE)
  const next = state.o + PAGE_SIZE < all.data.length ? encodeToken({ ...state, o: state.o + PAGE_SIZE }) : ''
  const paged = state.o > 0 || next
  const token = paged ? `<resumptionToken completeListSize="${all.data.length}" cursor="${state.o}">${next}</resumptionToken>` : ''

  if (verb === 'ListIdentifiers') {
    return reply(request, `<ListIdentifiers>${page.map((r) => header(host, r)).join('')}${token}</ListIdentifiers>`)
  }
  // Abstracts come from each record's own public page data.
  const records = await Promise.all(page.map((r) => getRecord(supabase, r.public_id)))
  if (records.some((r) => r.error)) return unavailable
  const body = records.map((r, i) => (r.data
    ? `<record>${header(host, { ...r.data, approved_at: r.data.approved_at || page[i].approved_at })}<metadata>${dc(r.data, env)}</metadata></record>`
    : '')).join('') // withdrawn between listing and reading: left out
  if (!body && !token) return reply(request, oaiError('noRecordsMatch', 'No records match the request.'))
  return reply(request, `<ListRecords>${body}${token}</ListRecords>`)
}

module.exports = { handleOai, dc, esc, thesisLevel, parseDate, encodeToken, decodeToken, identifierFor, publicIdOf, PAGE_SIZE, OAI_LIMIT }
