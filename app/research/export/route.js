// GET/HEAD /research/export?format=csv|ris|bibtex&<catalogue filters>:
// the public catalogue (or the current search results) as one file. See
// lib/public/exportCatalogue.js for what is and is not included.
import { getSupabaseAdmin } from '../../../lib/supabaseAdminClient'
import { clientKeyOf, adminOrNull } from '../../../lib/submission/routeHelpers'
import { handleExport } from '../../../lib/public/exportCatalogue'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

async function run(request) {
  const r = await handleExport({
    method: request.method,
    query: Object.fromEntries(new URL(request.url).searchParams),
    supabase: adminOrNull(getSupabaseAdmin),
    headers: request.headers,
    clientKey: clientKeyOf(request),
  })
  return new Response(r.body ?? null, { status: r.status, headers: r.headers })
}
export const GET = run
export const HEAD = run
