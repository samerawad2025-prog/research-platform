// lib/public/abstractPreview.js
//
// The abstract on a browse-page card: what shows before "Read more", and how
// the rest is fetched when a reader asks. CommonJS so
// scripts/test-abstract-preview.js can load it without Next.js.

// public_catalogue sends left(abstract, 280) (supabase/schema.sql). A snippet
// that long was cut short; anything shorter is the whole abstract.
const SNIPPET_LENGTH = 280
const TIMEOUT_MS = 15000

// { text, cut }. A cut snippet loses its broken last word and ends in "…".
function previewOf(snippet) {
  const text = String(snippet || '')
  // Code points, as the database counts them.
  if ([...text].length < SNIPPET_LENGTH) return { text, cut: false }
  const whole = text.replace(/\s+\S*$/, '').replace(/[\s.,;:،؛…-]+$/, '')
  return { text: `${whole || text}…`, cut: true }
}

// The direction of the first letter, as dir="auto" would decide it.
function directionOf(text) {
  const first = String(text || '').match(/\p{L}/u)?.[0]
  return first && /[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(first) ? 'rtl' : 'ltr'
}

// The full abstract from the public record, which re-checks that the study
// is still public. { status: 'ok', text } | { status: 'gone' } |
// { status: 'error' }. Never hangs: it gives up after timeoutMs.
async function loadAbstract(publicId, lang, { fetchImpl = fetch, timeoutMs = TIMEOUT_MS } = {}) {
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), timeoutMs)
  try {
    const res = await fetchImpl(`/api/research/${encodeURIComponent(publicId)}`, { signal: stop.signal, cache: 'no-store' })
    if (res.status === 404) return { status: 'gone' }
    if (!res.ok) return { status: 'error' }
    const record = await res.json()
    const text = lang === 'ar' ? record?.abstract_ar : record?.abstract
    return typeof text === 'string' && text.trim() ? { status: 'ok', text } : { status: 'error' }
  } catch {
    return { status: 'error' }
  } finally {
    clearTimeout(timer)
  }
}

module.exports = { SNIPPET_LENGTH, previewOf, directionOf, loadAbstract }
