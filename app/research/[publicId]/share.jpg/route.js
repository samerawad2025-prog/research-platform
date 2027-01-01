// The share image of one public research record (launch plan day 2): the
// link preview that WhatsApp, Telegram, LinkedIn, X and Facebook show when
// someone shares /research/<id>. Laid out like a journal's article card: a
// photograph with its caption (or, for a subject without one, the two Niles),
// then type, institution and year, the title, the authors and the platform's
// name. Drawn on request from the allowlisted
// public fields only, through the same public_record() read as the page, so
// anything not public right now (unknown, withdrawn, embargoed, ...) is the
// same neutral 404 here as on the page.

import { ImageResponse } from 'next/og'
import sharp from 'sharp'
import { isPublicEnabled, PUBLIC_ID } from '../../../../lib/public/server'
import { loadRecord } from '../../../../lib/public/pageData'
import { cardModel, OFFICIAL_NAMES } from '../../../../lib/public/shareCard'
import { PHOTOS } from '../../../../lib/public/sharePhotos'
import { CONFLUENCE_PATHS } from '../../../../components/Confluence'
import { NAVY, INK, MUTED, TEAL, GOLD, LINE, loadFonts, loadPhoto, Line } from '../../../../lib/public/ogDraw'

export const dynamic = 'force-dynamic'

const W = 1200
const H = 630
const BAND = 260
// The height of the photograph files; the card shows their middle.
const PHOTO_HEIGHT = 345

const notFound = () => new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })

// The two Niles of the home page's hero, placed in the photograph's band.
function Rivers() {
  return (
    <svg width={W} height={BAND} viewBox={`0 0 ${W} ${BAND}`} style={{ position: 'absolute', left: 0, top: 0 }}>
      <g transform="translate(490 -175) scale(1.3)" fill="none" stroke="#bfd6df" strokeLinecap="round" strokeWidth={2.4 / 1.3} opacity="0.8">
        {CONFLUENCE_PATHS.map((p) => <path key={p.d} d={p.d} opacity={p.opacity} />)}
      </g>
    </svg>
  )
}

// Where there is no photograph, the platform's name stands in the band as on
// the home picture: the Arabic name over the English one, set large.
function PlatformName() {
  return (
    <div style={{ position: 'absolute', left: 56, top: 0, width: 640, height: BAND, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start', fontWeight: 700 }}>
      <Line text={OFFICIAL_NAMES.ar} dir="rtl" style={{ fontFamily: 'BrandAr', fontSize: 30, color: GOLD }} />
      <div style={{ display: 'flex', maxWidth: 520, marginTop: 10, fontFamily: 'Brand', fontSize: 48, lineHeight: 1.2, color: '#ffffff', textWrap: 'balance' }}>{OFFICIAL_NAMES.en}</div>
    </div>
  )
}

function Card({ m, photo }) {
  const rtl = m.dir === 'rtl'
  const align = rtl ? 'flex-end' : 'flex-start'
  const textAlign = rtl ? 'right' : 'left'
  const heading = rtl ? 'Naskh, Serif, SerifMore' : 'Serif, SerifMore, Naskh'
  const details = rtl ? 'Naskh, Sans, SansMore' : 'Sans, SansMore, Naskh'
  const caption = m.photo ? PHOTOS[m.photo].caption[m.lang] : null
  const where = [m.eyebrow, m.institution].filter(Boolean).join(' · ')
  return (
    <div style={{ width: W, height: H, display: 'flex', flexDirection: 'column', background: '#ffffff', fontFamily: details, color: INK }}>
      <div style={{ display: 'flex', position: 'relative', width: W, height: BAND, overflow: 'hidden', background: NAVY }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        {photo ? <img src={photo} width={W} height={PHOTO_HEIGHT} style={{ position: 'absolute', left: 0, top: -Math.round((PHOTO_HEIGHT - BAND) / 2) }} /> : <Rivers />}
        {!photo && <PlatformName />}
        {photo && (
          <div style={{ position: 'absolute', bottom: 0, [rtl ? 'left' : 'right']: 0, display: 'flex', padding: '8px 14px 9px', background: 'rgba(18,44,66,0.9)' }}>
            <Line text={caption} dir={m.dir} style={{ fontSize: 21, color: '#ffffff', flexWrap: 'nowrap', whiteSpace: 'nowrap' }} />
          </div>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: align, width: W, height: H - BAND, borderTop: `5px solid ${GOLD}`, padding: '24px 56px 24px' }}>
        {where && <Line text={where} dir={m.dir} style={{ fontSize: 26, fontWeight: 600, color: TEAL }} />}
        <Line text={m.title} dir={m.dir} style={{ fontFamily: heading, fontWeight: rtl ? 700 : 600, fontSize: m.titleSize, lineHeight: rtl ? 1.45 : 1.2, marginTop: rtl ? 2 : 14, textAlign, maxWidth: W - 112, textWrap: 'balance' }} />
        {m.authors && <Line text={m.authors} dir={m.dir} style={{ fontSize: 27, color: MUTED, marginTop: rtl ? 6 : 14 }} />}
        <div style={{ display: 'flex', flexGrow: 1 }} />
        <div style={{ display: 'flex', flexDirection: rtl ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', width: W - 112, borderTop: `1px solid ${LINE}`, paddingTop: 12 }}>
          {/* Without a photograph the name is already in the band. */}
          {photo ? <Line text={m.platform} dir={m.dir} style={{ fontSize: 26, fontWeight: 600, color: NAVY }} /> : <div style={{ display: 'flex' }} />}
          <Line text={m.access} dir={m.dir} style={{ fontSize: 26, color: MUTED }} />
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
  // A photograph that cannot be read leaves the drawing, not a broken card.
  const photo = m.photo ? await loadPhoto(m.photo) : null
  const drawn = new ImageResponse(<Card m={m} photo={photo} />, { width: W, height: H, fonts: await loadFonts() })
  // The drawing library writes PNG, and a photograph in PNG passes
  // WhatsApp's 600 KB limit for a preview picture. So it is sent as JPEG.
  const jpg = await sharp(Buffer.from(await drawn.arrayBuffer())).jpeg({ quality: 88, mozjpeg: true }).toBuffer()
  return new Response(jpg, {
    headers: {
      'Content-Type': 'image/jpeg',
      // Short, so a withdrawn record's image stops being served soon after;
      // services that already fetched it keep their own copy.
      'Cache-Control': 'public, max-age=600, s-maxage=600',
    },
  })
}
