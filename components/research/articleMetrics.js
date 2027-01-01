'use client'

// Sends the article counts (lib/public/articleStats.js). Each is sent at most
// once per page visit; the server counts it at most once per browser per day.
// A failed count never affects reading.

import { sourceBucket, ONWARD_METRICS } from '../../lib/public/articleStats'

const sent = new Set()

function arrival() {
  try {
    const via = new URLSearchParams(window.location.search).get('via')
    const first = performance.getEntriesByType?.('navigation')?.[0]?.name
    const internal = !!first && new URL(first).pathname !== window.location.pathname
    return sourceBucket({ via, referrer: document.referrer, origin: window.location.origin, internal })
  } catch {
    return 'other'
  }
}

// -> true when the server accepted the count (or intentionally skipped it).
export async function sendArticleMetric({ publicId, version, language }, metric) {
  const key = [publicId, version, language, metric].join(':')
  if (sent.has(key)) return true
  sent.add(key)
  if (ONWARD_METRICS.includes(metric) && metric !== 'onward') sendArticleMetric({ publicId, version, language }, 'onward')
  try {
    const r = await fetch(`/api/research/${publicId}/events`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
      body: JSON.stringify({ event: 'article', metric, version, language, source: arrival() }),
    })
    const data = await r.json().catch(() => null)
    if (r.ok && data?.saved === true) return true
  } catch { /* offline or blocked */ }
  sent.delete(key)
  return false
}
