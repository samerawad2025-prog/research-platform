// What the article pages count, shared by the browser, the events route and
// the database check (migration 0026 lists the same values). Every count is a
// total per article version, language and kind of arrival. No reader is
// identified and no text a reader typed is kept. Plain CommonJS.

const READ_METRICS = ['seen', 'half', 'completed', 'abstract', 'quote']
const ONWARD_METRICS = ['onward', 'to_study', 'share', 'submit', 'next']
const CLARITY_METRICS = ['clear_yes', 'clear_mostly', 'clear_no']
const REASON_METRICS = ['why_words', 'why_long', 'why_finding', 'why_detail']
const METRICS = [...READ_METRICS, ...ONWARD_METRICS, ...CLARITY_METRICS, ...REASON_METRICS]
const SOURCES = ['whatsapp', 'linkedin', 'social', 'link', 'invitation', 'search', 'internal', 'direct', 'other']

// Where a reader came from, as one of the fixed kinds above. The link's
// ?via= tag wins; without one the referring site is used, and only its kind
// is kept.
function sourceBucket({ via, referrer, origin, internal } = {}) {
  const tag = String(via || '').toLowerCase()
  if (/^[a-z0-9-]{1,32}$/.test(tag)) {
    if (tag === 'wa') return 'whatsapp'
    if (tag === 'li' || tag.startsWith('li-')) return 'linkedin'
    if (['tg', 'fb', 'x'].includes(tag)) return 'social'
    if (['copy', 'share', 'mail'].includes(tag)) return 'link'
    if (tag === 'qr' || tag.startsWith('dept-')) return 'invitation'
    return 'other'
  }
  if (internal) return 'internal'
  if (!referrer) return 'direct'
  let host
  try { host = new URL(referrer).hostname.toLowerCase() } catch { return 'other' }
  try { if (origin && host === new URL(origin).hostname.toLowerCase()) return 'internal' } catch { /* no origin */ }
  if (/(^|\.)(google|bing|duckduckgo|yahoo|yandex|ecosia|scholar)\./.test(host)) return 'search'
  if (/(^|\.)(whatsapp\.com|wa\.me)$/.test(host)) return 'whatsapp'
  if (/(^|\.)(linkedin\.com|lnkd\.in)$/.test(host)) return 'linkedin'
  if (/(^|\.)(facebook\.com|t\.me|telegram\.org|t\.co|x\.com|twitter\.com|instagram\.com)$/.test(host)) return 'social'
  return 'other'
}

module.exports = { METRICS, READ_METRICS, ONWARD_METRICS, CLARITY_METRICS, REASON_METRICS, SOURCES, sourceBucket }
