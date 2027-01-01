// POST /api/research/[publicId]/events — the two events only a browser can
// observe: the page stayed visible (page_view) and the citation text was
// copied successfully (citation_copy, counted as a citation export). The
// body names the event and nothing else; the server decides whether and
// what to count. A third kind, 'article', names one reading count of the
// published article (lib/public/articleStats.js) with its version, language
// and kind of arrival, all from fixed lists. -> { status, body }
const { isPublicEnabled, PUBLIC_ID } = require('./server')
const { recordEvent, recordArticleEvent } = require('./activity')
const { METRICS, SOURCES } = require('./articleStats')

const ARTICLE_KEYS = ['event', 'metric', 'version', 'language', 'source']
const validArticle = (b) => Object.keys(b).every((k) => ARTICLE_KEYS.includes(k)) && METRICS.includes(b.metric) &&
  Number.isInteger(b.version) && b.version > 0 && b.version < 100000 && ['en', 'ar'].includes(b.language) && SOURCES.includes(b.source)

const EVENTS = { page_view: 'page_view', citation_copy: 'citation_export' }

async function handleEvent({ publicId, body, headers, supabase, clientKey, env = process.env, log = console }) {
  if (!isPublicEnabled(env) || !PUBLIC_ID.test(String(publicId || ''))) return { status: 404, body: { recorded: false } }
  const site = headers?.get?.('sec-fetch-site')
  if (site && site !== 'same-origin') return { status: 403, body: { recorded: false } }
  if (body && typeof body === 'object' && !Array.isArray(body) && body.event === 'article') {
    if (!validArticle(body)) return { status: 400, body: { saved: false } }
    const result = await recordArticleEvent({ supabase, publicId, version: body.version, language: body.language, metric: body.metric, source: body.source, headers, clientKey, env, log })
    if (result === 'not_eligible') return { status: 404, body: { saved: false } }
    // "saved" also covers a repeat and traffic we deliberately leave out.
    return { status: 202, body: { saved: result !== 'not_recorded' } }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some((k) => k !== 'event') || !EVENTS[body.event]) {
    return { status: 400, body: { recorded: false } }
  }
  const result = await recordEvent({ supabase, publicId, event: EVENTS[body.event], headers, clientKey, env, log })
  if (result === 'not_eligible') return { status: 404, body: { recorded: false } }
  // "recorded" is true only when this request added one to a count.
  return { status: 202, body: { recorded: result === 'counted' } }
}

module.exports = { handleEvent, EVENTS }
