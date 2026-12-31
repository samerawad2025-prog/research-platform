// Visitor counts (Vercel Web Analytics, no cookies). Confirmation links are
// private credentials and staff pages are private, so neither is ever sent.
// Query strings and fragments are dropped, so search words stay here too.
// Plain CommonJS so it can be tested without Next.js.

const PRIVATE_PATH = /^\/(confirm|admin)(\/|$)/i

const isPrivatePath = (path) => PRIVATE_PATH.test(String(path || ''))

function scrubVisit(event) {
  let url
  try { url = new URL(event.url) } catch { return null }
  if (isPrivatePath(url.pathname)) return null
  url.search = ''
  url.hash = ''
  return { ...event, url: url.toString() }
}

module.exports = { isPrivatePath, scrubVisit }
