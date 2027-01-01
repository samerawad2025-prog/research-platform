import { Suspense } from 'react'
import RelatedDirectionsSection from '../../../components/research/RelatedDirectionsSection'
import RelatedStudiesSection from '../../../components/research/RelatedStudiesSection'
import { notFound } from 'next/navigation'
import RecordView from '../../../components/research/RecordView'
import { isPublicEnabled, siteOrigin, recordUrl } from '../../../lib/public/server'
import { citationText } from '../../../lib/public/citation'
import { scholarTags, jsonLd, jsonLdText } from '../../../lib/public/scholarMeta'
import { getActivity } from '../../../lib/public/activity'
import { publicClient } from '../../../lib/public/pageData'
import { loadRecord, loadReaderAvailable, pageLocale } from '../../../lib/public/pageData'
import { messagesFor } from '../../../lib/i18n'
import { createHash } from 'node:crypto'
import { cardFingerprint, shorten } from '../../../lib/public/shareCard'
import { OG_LOCALE } from '../../../lib/seo'

export const dynamic = 'force-dynamic'

// Anything not public right now (unknown, private, pending, withdrawn,
// suspended, embargoed, changed since approval, ineligible institution) is
// the same neutral not-found, with no reason given.
export async function generateMetadata({ params }) {
  if (!isPublicEnabled()) return {}
  const { publicId } = await params
  const r = await loadRecord(publicId)
  const t = messagesFor(await pageLocale())
  if (r.error || !r.data) return { title: t.research.record.unavailableTitle, robots: { index: false, follow: false } }
  const rec = r.data
  const locale = await pageLocale()
  const ar = locale === 'ar'
  const title = (ar ? rec.title_ar || rec.title : rec.title || rec.title_ar) || t.research.record.unavailableTitle
  const abs = (ar ? rec.abstract_ar || rec.abstract : rec.abstract || rec.abstract_ar) || ''
  const description = abs.length > 200 ? `${abs.slice(0, 197).trimEnd()}…` : abs
  // Search results take the longer text; a link preview shows a line or two.
  const teaser = shorten(abs, 90)
  const origin = siteOrigin()
  const url = origin ? `${origin}/research/${rec.public_id}` : undefined
  // The share image needs an absolute address, so it is announced only when
  // the site has its permanent origin. The version changes with its text.
  const v = createHash('sha256').update(cardFingerprint(rec)).digest('hex').slice(0, 10)
  const images = origin ? [{ url: `${origin}/research/${rec.public_id}/share.jpg?v=${v}`, width: 1200, height: 630, alt: title }] : undefined
  return {
    title,
    description,
    robots: origin ? { index: true, follow: true } : { index: false, follow: false },
    ...(url ? { alternates: { canonical: url } } : {}),
    openGraph: { type: 'article', title, description: teaser, ...(url ? { url } : {}), siteName: t.shell?.wordmark, locale: OG_LOCALE[locale], ...(images ? { images } : {}) },
    twitter: images ? { card: 'summary_large_image', title, description: teaser, images } : { card: 'summary', title, description: teaser },
    // Google Scholar reads these; the same values in every interface language.
    other: scholarTags(rec),
  }
}

export default async function Page({ params }) {
  if (!isPublicEnabled()) notFound()
  const { publicId } = await params
  const r = await loadRecord(publicId)
  if (r.error) throw new Error('public record unavailable')
  if (!r.data) notFound()
  const url = recordUrl(r.data.public_id)
  // Counts are read, never written, while rendering. If they cannot be read
  // the page still renders, saying so.
  const sb = publicClient()
  // Both reads at once: the page opens as soon as the slower one returns.
  const [act, canAsk] = await Promise.all([
    sb ? getActivity(sb, r.data.public_id) : { error: true },
    loadReaderAvailable(r.data.public_id),
  ])
  const ld = jsonLdText(jsonLd(r.data, url))
  return <>
    {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld }} />}
    <RecordView canAsk={canAsk} record={r.data} citation={citationText(r.data, url)} hasUrl={!!url} shareUrl={url} activity={act.error ? null : act.data} activityError={!!act.error}
      directions={<Suspense fallback={null}><RelatedDirectionsSection publicId={r.data.public_id} /></Suspense>}
      related={<Suspense fallback={null}><RelatedStudiesSection record={r.data} /></Suspense>} />
  </>
}
