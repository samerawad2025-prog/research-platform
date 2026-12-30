// The share image of one public research record (launch plan day 2): the
// link preview that WhatsApp, Telegram, LinkedIn, X and Facebook show when
// someone shares /research/<id>. The study's own picture from the site (its
// photograph or subject drawing) over its title and authors. Drawn on request
// from the allowlisted public fields only, through the same public_record()
// read as the page, so anything not public right now (unknown, withdrawn,
// embargoed, ...) is the same neutral 404 here as on the page.

import { ImageResponse } from 'next/og'
import { isPublicEnabled, PUBLIC_ID } from '../../../../lib/public/server'
import { loadRecord } from '../../../../lib/public/pageData'
import { cardModel } from '../../../../lib/public/shareCard'
import { NAVY, GOLD, SOFT, LIGHT, loadFonts, loadPhoto, Line, Picture, Streams } from '../../../../lib/public/ogDraw'

export const dynamic = 'force-dynamic'

const W = 1200
const H = 630
const BAND = 270
const GOLD_BRIGHT = '#d4a75c'

const notFound = () => new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })

function Card({ m, photo }) {
  const rtl = m.dir === 'rtl'
  const align = rtl ? 'flex-end' : 'flex-start'
  const textAlign = rtl ? 'right' : 'left'
  const meta = [m.eyebrow, m.institution].filter(Boolean).join(' · ')
  return (
    <div style={{ width: W, height: H, display: 'flex', position: 'relative', background: NAVY, fontFamily: 'PlexLatin, PlexArabic', color: '#ffffff' }}>
      <Picture photo={photo} focus={m.photo?.focus} topic={m.topic} width={W} height={BAND} />
      <Streams width={W} top={BAND - 58} height={60} />
      <div style={{ position: 'absolute', top: 24, [rtl ? 'left' : 'right']: 32, display: 'flex', alignItems: 'center', padding: '10px 28px', borderRadius: 999, background: NAVY, border: `2px solid ${GOLD_BRIGHT}`, boxShadow: '0 8px 24px rgba(9,24,38,0.35)' }}>
        <Line text={m.action} dir={m.dir} style={{ fontSize: 28, fontWeight: 700 }} />
      </div>
      <div style={{ position: 'absolute', top: BAND, left: 0, width: W, height: H - BAND - 10, display: 'flex', flexDirection: 'column', alignItems: align, padding: '12px 64px 22px', background: `linear-gradient(180deg, ${NAVY}, #0e2333)` }}>
        {meta && <Line text={meta} dir={m.dir} style={{ fontSize: 28, fontWeight: 700, color: GOLD_BRIGHT }} />}
        <Line text={m.title} dir={m.dir} style={{ fontSize: m.titleSize, fontWeight: 700, lineHeight: rtl ? 1.32 : 1.2, marginTop: 8, textAlign, maxWidth: W - 128 }} />
        {m.authors && <Line text={m.authors} dir={m.dir} style={{ fontSize: 30, color: SOFT, marginTop: 14 }} />}
        <div style={{ display: 'flex', flexGrow: 1 }} />
        {m.platform && <Line text={m.platform} dir={m.dir} style={{ fontSize: 24, fontWeight: 700, color: LIGHT }} />}
      </div>
      <div style={{ position: 'absolute', bottom: 0, left: 0, width: W, height: 10, background: GOLD, display: 'flex' }} />
    </div>
  )
}

export async function GET(_req, { params }) {
  if (!isPublicEnabled()) return notFound()
  const { publicId } = await params
  if (!PUBLIC_ID.test(publicId)) return notFound()
  const r = await loadRecord(publicId)
  if (r.error) return new Response('Unavailable', { status: 503, headers: { 'Cache-Control': 'no-store' } })
  if (!r.data) return notFound()
  const m = cardModel(r.data)
  // A photograph that cannot be read leaves the subject drawing, not a broken card.
  const photo = m.photo ? await loadPhoto(m.photo.file) : null
  return new ImageResponse(<Card m={m} photo={photo} />, {
    width: W,
    height: H,
    fonts: await loadFonts(),
    // Short, so a withdrawn record's image stops being served soon after;
    // services that already fetched it keep their own copy.
    headers: { 'Cache-Control': 'public, max-age=600, s-maxage=600' },
  })
}
