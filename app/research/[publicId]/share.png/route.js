// The share image of one public research record (launch plan day 2): the
// link preview that WhatsApp, Telegram, LinkedIn, X and Facebook show when
// someone shares /research/<id>. Drawn on request from the allowlisted
// public fields only, through the same public_record() read as the page,
// so anything not public right now (unknown, withdrawn, embargoed, ...) is
// the same neutral 404 here as on the page.

import { ImageResponse } from 'next/og'
import { isPublicEnabled, PUBLIC_ID } from '../../../../lib/public/server'
import { loadRecord } from '../../../../lib/public/pageData'
import { cardModel } from '../../../../lib/public/shareCard'
import { NAVY, GOLD, LIGHT, SOFT, loadFonts, Line } from '../../../../lib/public/ogDraw'
import { CONFLUENCE_PATHS } from '../../../../components/Confluence'

export const dynamic = 'force-dynamic'

const W = 1200
const H = 630

const notFound = () => new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })

function Card({ m }) {
  const rtl = m.dir === 'rtl'
  const align = rtl ? 'flex-end' : 'flex-start'
  const other = rtl ? 'ltr' : 'rtl'
  return (
    <div style={{ width: W, height: H, display: 'flex', position: 'relative', background: NAVY, fontFamily: 'PlexLatin, PlexArabic', color: '#ffffff' }}>
      {/* al-Mogran streamlines, the same picture as the home page, kept to the far side of the text. */}
      <svg width="560" height="630" viewBox="0 0 480 400" preserveAspectRatio="xMaxYMid slice" style={{ position: 'absolute', top: 0, [rtl ? 'left' : 'right']: 0, opacity: 0.3 }} fill="none">
        {CONFLUENCE_PATHS.map((p, i) => <path key={i} d={p.d} stroke={LIGHT} strokeWidth="2.5" strokeLinecap="round" opacity={p.opacity} />)}
      </svg>
      <div style={{ position: 'absolute', bottom: 0, left: 0, width: W, height: 10, background: GOLD, display: 'flex' }} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: align, justifyContent: 'space-between', width: W, height: H, padding: '62px 72px 52px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: align, maxWidth: 1000 }}>
          <Line text={m.platform} dir={m.dir} style={{ fontSize: 26, fontWeight: 700, color: GOLD }} />
          {m.eyebrow && <Line text={m.eyebrow} dir={m.dir} style={{ fontSize: 26, color: SOFT, marginTop: 30 }} />}
          <Line text={m.title} dir={m.dir} style={{ fontSize: m.titleSize, fontWeight: 700, lineHeight: 1.18, marginTop: 12, textAlign: rtl ? 'right' : 'left' }} />
          {m.authors && <Line text={m.authors} dir={m.dir} style={{ fontSize: 28, color: '#ffffff', marginTop: 24 }} />}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: align, maxWidth: 1000 }}>
          {m.unit && <Line text={m.unit} dir={m.dir} style={{ fontSize: 24, color: SOFT }} />}
          <div style={{ display: 'flex', flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'baseline', columnGap: 18, marginTop: 6 }}>
            {m.institution && <Line text={m.institution} dir={m.dir} style={{ fontSize: 30, fontWeight: 700 }} />}
            {m.institutionOther && <Line text={m.institutionOther} dir={other} style={{ fontSize: 30, color: SOFT }} />}
          </div>
        </div>
      </div>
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
  return new ImageResponse(<Card m={m} />, {
    width: W,
    height: H,
    fonts: await loadFonts(),
    // Short, so a withdrawn record's image stops being served soon after;
    // services that already fetched it keep their own copy.
    headers: { 'Cache-Control': 'public, max-age=600, s-maxage=600' },
  })
}
