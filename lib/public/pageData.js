// Server-only glue between the public pages and lib/public/server.js.
// React's cache() lets generateMetadata and the page share one read per
// request; nothing is cached across requests.

import { cache } from 'react'
import { cookies } from 'next/headers'
import { getSupabaseAdmin } from '../supabaseAdminClient'
import { adminOrNull } from '../submission/routeHelpers'
import { normalizeLocale, LOCALE_COOKIE } from '../i18n'
import { getRecord, getCatalogue } from './server'
import { loadRelated } from './relatedStudies'

export function publicClient() {
  return adminOrNull(getSupabaseAdmin)
}

// { data } | { data: null } | { error: true }
export const loadRecord = cache(async (publicId) => {
  const sb = publicClient()
  if (!sb) return { error: true }
  return getRecord(sb, publicId)
})

// One related-studies search per request, shared by the page's sections.
export const loadRelatedFor = cache((record) => loadRelated(publicClient(), record))

// Whether this study can answer questions right now, by the same permission
// check the ask route makes. null means "could not tell": the browser asks.
export async function loadReaderAvailable(publicId) {
  if (process.env.RESEARCH_KNOWLEDGE !== 'enabled') return false
  const sb = publicClient()
  if (!sb) return null
  try {
    const { data, error } = await sb.rpc('knowledge_source', { p_public_id: publicId })
    return error ? null : !!data
  } catch { return null }
}

// The published plain-language article: an object, null when there is none,
// undefined when it could not be read (the browser then asks for it).
export const loadArticle = cache(async (publicId) => {
  if (process.env.RESEARCH_KNOWLEDGE !== 'enabled') return null
  const sb = publicClient()
  if (!sb) return undefined
  try {
    const { data, error } = await sb.rpc('knowledge_article', { p_public_id: publicId })
    return error ? undefined : data || null
  } catch { return undefined }
})

// Reading counts need migration 0026; without it the page asks for nothing
// it cannot keep.
export async function loadArticleCounting() {
  const sb = publicClient()
  if (!sb) return false
  try {
    const { error } = await sb.from('article_stats').select('metric').limit(1)
    return !error
  } catch { return false }
}

export async function loadCatalogue(filters) {
  const sb = publicClient()
  if (!sb) return { error: true }
  return getCatalogue(sb, filters)
}

export async function pageLocale() {
  return normalizeLocale((await cookies()).get(LOCALE_COOKIE)?.value)
}
