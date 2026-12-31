'use client'

// Browser side of the review area. Its OWN Supabase client (separate
// storage key) so a staff session never mixes with anything else. The
// session only proves who someone is; what they may do is decided by the
// server and database on every request (docs/admin-review.md).

import { createClient } from '@supabase/supabase-js'

let client = null

export function authClient() {
  if (client) return client
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return null
  client = createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'sarp-admin-auth' },
  })
  return client
}

async function token() {
  const c = authClient()
  if (!c) return null
  const { data } = await c.auth.getSession()
  return data?.session?.access_token || null
}

// A request that never answers must not leave a button spinning for good.
const TIMEOUT_MS = 45000

let sessionEnded = null
// The review area says so once when the server stops accepting the session,
// instead of failing each press with the same message.
export function onSessionEnded(handler) {
  sessionEnded = handler
  return () => { if (sessionEnded === handler) sessionEnded = null }
}

// -> { ok, status, data } ; never throws. data.reason carries the code.
// status 0 means no answer arrived: the change may or may not have happened.
export async function api(method, path, body) {
  const t = await token()
  if (!t) { sessionEnded?.(); return { ok: false, status: 401, data: { reason: 'unauthenticated' } } }
  try {
    const res = await fetch(`/api/admin/${path}`, {
      method,
      headers: { Authorization: `Bearer ${t}`, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout?.(TIMEOUT_MS),
    })
    let data = null
    try { data = await res.json() } catch { data = {} }
    if (res.status === 401) sessionEnded?.()
    return { ok: res.ok, status: res.status, data: data || {} }
  } catch {
    return { ok: false, status: 0, data: { reason: 'network' } }
  }
}
