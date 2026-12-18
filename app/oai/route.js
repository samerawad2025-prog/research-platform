// OAI-PMH 2.0 data provider for open-access aggregators. GET and POST
// (application/x-www-form-urlencoded), as the protocol requires. See
// lib/public/oai.js for what is harvested.
import { getSupabaseAdmin } from '../../lib/supabaseAdminClient'
import { clientKeyOf, adminOrNull } from '../../lib/submission/routeHelpers'
import { handleOai } from '../../lib/public/oai'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

// Repeated arguments stay visible (as arrays) so they can be refused.
function argsOf(params) {
  const q = {}
  for (const [k, v] of params) q[k] = k in q ? [].concat(q[k], v) : v
  return q
}

async function run(request, params) {
  const r = await handleOai({
    query: argsOf(params),
    supabase: adminOrNull(getSupabaseAdmin),
    headers: request.headers,
    clientKey: clientKeyOf(request),
  })
  return new Response(r.body, { status: r.status, headers: r.headers })
}

export async function GET(request) {
  return run(request, new URL(request.url).searchParams)
}

export async function POST(request) {
  const type = request.headers.get('content-type') || ''
  if (!type.startsWith('application/x-www-form-urlencoded')) {
    return new Response('Use application/x-www-form-urlencoded.', { status: 415, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  }
  const text = (await request.text()).slice(0, 4096)
  return run(request, new URLSearchParams(text))
}
