// The share image of one public research record (launch plan day 2): the
// link preview that WhatsApp, Telegram, LinkedIn, X and Facebook show when
// someone shares /research/<id>. Laid out like a journal's article card: a
// photograph with its caption, then type, institution and year, the title,
// the authors and the platform's name. A subject without a photograph gets
// the platform's name beside the two Niles instead, then the same record
// lines. Drawn on request from the allowlisted public fields only, through
// the same public_record() read as the page, so anything not public right now
// (unknown, withdrawn, embargoed, ...) is the same neutral 404 here as on the
// page.

import { ImageResponse } from 'next/og'
import sharp from 'sharp'
import { isPublicEnabled, PUBLIC_ID } from '../../../../lib/public/server'
import { loadRecord } from '../../../../lib/public/pageData'
import { cardModel } from '../../../../lib/public/shareCard'
import { PHOTOS } from '../../../../lib/public/sharePhotos'
import { RIVER } from '../../../../lib/public/riverMark'
import { NAVY, INK, MUTED, TEAL, GOLD, LINE, loadFonts, loadPhoto, Line } from '../../../../lib/public/ogDraw'

export const dynamic = 'force-dynamic'

const W = 1200
const H = 630
const BAND = 260
// The height of the photograph files; the card shows their middle.
const PHOTO_HEIGHT = 345
// The band of a card without a photograph.
const PLAIN_BAND = 206
const RIVER_TEXT = '#1d6aa5'

const notFound = () => new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })

function Card({ m, photo }) {
  const rtl = m.dir === 'rtl'
  const align = rtl ? 'flex-end' : 'flex-start'
  const textAlign = rtl ? 'right' : 'left'
  const heading = rtl ? 'Naskh, Serif, SerifMore' : 'Serif, SerifMore, Naskh'
  const details = rtl ? 'Naskh, Sans, SansMore' : 'Sans, SansMore, Naskh'
  const caption = PHOTOS[m.photo].caption[m.lang]
  const where = [m.eyebrow, m.institution].filter(Boolean).join(' · ')
  return (
    <div style={{ width: W, height: H, display: 'flex', flexDirection: 'column', background: '#ffffff', fontFamily: details, color: INK }}>
      <div style={{ display: 'flex', position: 'relative', width: W, height: BAND, overflow: 'hidden', background: NAVY }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        {photo && <img src={photo} width={W} height={PHOTO_HEIGHT} style={{ position: 'absolute', left: 0, top: -Math.round((PHOTO_HEIGHT - BAND) / 2) }} />}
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
          <Line text={m.platform} dir={m.dir} style={{ fontSize: 26, fontWeight: 600, color: NAVY }} />
          <Line text={m.access} dir={m.dir} style={{ fontSize: 26, color: MUTED }} />
        </div>
      </div>
    </div>
  )
}

// A smaller title as it grows, so that the longest (160 characters) still
// fits. Capitals are wider, so a title written in capitals counts as longer.
function plainTitleSize(title, rtl) {
  const length = title.length + (title.match(/\p{Lu}/gu) || []).length / 4
  if (length <= 50) return rtl ? 62 : 72
  if (length <= 95) return rtl ? 50 : 58
  return rtl || length > 175 ? 40 : 46
}

// Without a photograph: the platform's name and the two Niles on a navy band,
// then the record, set from the foot of the card.
function PlainCard({ m }) {
  const rtl = m.dir === 'rtl'
  const side = rtl ? 'right' : 'left'
  const align = rtl ? 'flex-end' : 'flex-start'
  const mark = rtl ? RIVER.bandRtl : RIVER.band
  const font = rtl ? 'BrandAr, Brand, Naskh' : 'Brand, SansMore, BrandAr, Naskh'
  const where = [m.eyebrow, m.institution].filter(Boolean).join(' · ')
  return (
    <div style={{ width: W, height: H, display: 'flex', flexDirection: 'column', background: '#ffffff', fontFamily: font, color: RIVER.navy }}>
      <div style={{ display: 'flex', position: 'relative', width: W, height: PLAIN_BAND, overflow: 'hidden', background: RIVER.navy }}>
        <svg width={W} height={PLAIN_BAND} viewBox={`0 0 ${W} ${PLAIN_BAND}`} style={{ position: 'absolute', left: 0, top: 0 }}>
          <path d={mark.white} stroke={RIVER.white} strokeWidth={mark.width} fill="none" />
          <path d={mark.blue} stroke={RIVER.blue} strokeWidth={mark.width} fill="none" />
        </svg>
        <div style={{ position: 'absolute', top: 50, [side]: 56, width: rtl ? 380 : 460, display: 'flex', flexDirection: 'column', alignItems: align }}>
          <Line text={m.platform} dir={m.dir} style={{ fontSize: 44, lineHeight: 1.2, fontWeight: 700, color: '#ffffff' }} />
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: align, width: W, height: H - PLAIN_BAND, padding: '0 56px 52px' }}>
        {where && <Line text={where} dir={m.dir} style={{ fontSize: 30, fontWeight: 700, color: RIVER_TEXT }} />}
        <Line text={m.title} dir={m.dir} style={{ marginTop: 16, maxWidth: W - 112, fontSize: plainTitleSize(m.title, rtl), lineHeight: rtl ? 1.4 : 1.12, fontWeight: 700, letterSpacing: rtl ? 0 : '-0.018em', textAlign: side, textWrap: 'balance' }} />
        {m.authors && <Line text={m.authors} dir={m.dir} style={{ marginTop: 22, fontSize: m.authors.length > 60 ? 28 : 32, fontWeight: 400, color: MUTED }} />}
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
  // A subject without a photograph, or one that cannot be read, gets the
  // plain card, not a broken one.
  const photo = m.photo ? await loadPhoto(m.photo) : null
  const card = photo ? <Card m={m} photo={photo} /> : <PlainCard m={m} />
  const drawn = new ImageResponse(card, { width: W, height: H, fonts: await loadFonts() })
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
