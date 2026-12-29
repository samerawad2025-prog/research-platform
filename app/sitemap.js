// Public records only (public_sitemap() re-applies the publication rule),
// plus the home, submit, about and departments pages, and only once a
// permanent site origin is configured. Otherwise empty.
import { getSupabaseAdmin } from '../lib/supabaseAdminClient'
import { adminOrNull } from '../lib/submission/routeHelpers'
import { isPublicEnabled, siteOrigin, getSitemap } from '../lib/public/server'

export const dynamic = 'force-dynamic'

export default async function sitemap() {
  const origin = siteOrigin()
  if (!origin) return []
  // Pages that do not depend on the public catalogue, listed whenever there
  // is a site origin.
  const pages = ['/', '/submit', '/about', '/departments'].map((p) => ({ url: `${origin}${p}` }))
  if (!isPublicEnabled()) return pages
  const sb = adminOrNull(getSupabaseAdmin)
  const r = sb ? await getSitemap(sb) : { error: true }
  if (r.error || !Array.isArray(r.data)) return pages
  return [
    { url: `${origin}/research` },
    { url: `${origin}/research/data` },
    ...pages,
    ...r.data.map((e) => ({ url: `${origin}/research/${e.public_id}`, ...(e.lastmod ? { lastModified: new Date(e.lastmod) } : {}) })),
  ]
}
