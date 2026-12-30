import { notFound } from 'next/navigation'
import Catalogue from '../../components/research/Catalogue'
import { isPublicEnabled, siteOrigin, parseFilters } from '../../lib/public/server'
import { loadCatalogue, loadReaderAvailable, pageLocale } from '../../lib/public/pageData'
import { messagesFor } from '../../lib/i18n'
import { sharePreview } from '../../lib/seo'

// Rendered per request from the database: a withdrawn record disappears
// from the next page load, with no page cache in between.
export const dynamic = 'force-dynamic'

export async function generateMetadata({ searchParams }) {
  if (!isPublicEnabled()) return {}
  const locale = await pageLocale()
  const t = messagesFor(locale).research.catalogue
  const origin = siteOrigin()
  const { page = 1, ...filters } = parseFilters(await searchParams)
  // Indexed only once a permanent origin is configured, and only the
  // unfiltered catalogue: search result pages are not. Each later page of
  // the catalogue is its own address.
  const url = origin && Object.keys(filters).length === 0
    ? `${origin}/research${page > 1 ? `?page=${page}` : ''}`
    : null
  return {
    title: t.metaTitle,
    description: t.metaDescription,
    robots: url ? { index: true, follow: true } : { index: false, follow: !!origin },
    ...(url ? { alternates: { canonical: url }, ...sharePreview(locale, url, 'library') } : {}),
  }
}

export default async function Page({ searchParams }) {
  if (!isPublicEnabled()) notFound()
  const filters = parseFilters(await searchParams)
  const r = await loadCatalogue(filters)
  // Only studies that pass the same permission check as the ask route are offered.
  const items = r.error ? [] : r.data.items
  const askable = (await Promise.all(items.map(async (i) => (await loadReaderAvailable(i.public_id)) ? i.public_id : null))).filter(Boolean)
  return <Catalogue data={r.error ? null : r.data} filters={filters} error={!!r.error} askable={askable} />
}
