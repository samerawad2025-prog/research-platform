// The site's own link preview image: what WhatsApp, Telegram, LinkedIn, X
// and Facebook show when someone shares the home page, the submission page,
// the call for research or any page without an image of its own (a
// research record has its own, /research/<id>/share.png). One bilingual
// card, Arabic on the right and English on the left, drawn once at build
// time from fixed wording (lib/i18nInvite.js); it reads no data.

import { ImageResponse } from 'next/og'
import { NAVY, GOLD, LIGHT, SOFT, loadFonts, Line } from '../../lib/public/ogDraw'
import { CONFLUENCE_PATHS } from '../../components/Confluence'
import { FLYER, SITE_CARD } from '../../lib/i18nInvite'

export const dynamic = 'force-static'

const W = 1200
const H = 630

function Half({ lang }) {
  const rtl = lang === 'ar'
  const c = SITE_CARD[lang]
  const align = rtl ? 'flex-end' : 'flex-start'
  const dir = rtl ? 'rtl' : 'ltr'
  return (
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: align, width: 528, height: H - 120 }}>
      <Line text={FLYER[lang].platform} dir={dir} style={{ fontSize: 25, fontWeight: 700, color: GOLD }} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: align }}>
        <Line text={c.line1} dir={dir} style={{ fontSize: rtl ? 48 : 50, fontWeight: 700, lineHeight: 1.25 }} />
        <Line text={c.line2} dir={dir} style={{ fontSize: rtl ? 48 : 50, fontWeight: 700, lineHeight: 1.25 }} />
      </div>
      <Line text={c.foot} dir={dir} style={{ fontSize: 23, color: SOFT, lineHeight: 1.4, textAlign: rtl ? 'right' : 'left' }} />
    </div>
  )
}

export async function GET() {
  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: 'flex', position: 'relative', background: NAVY, fontFamily: 'PlexLatin, PlexArabic', color: '#ffffff' }}>
        {/* al-Mogran streamlines, as on the home page, faint behind both halves. */}
        <svg width={W} height={H} viewBox="0 0 480 400" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', top: 0, left: 0, opacity: 0.16 }} fill="none">
          {CONFLUENCE_PATHS.map((p, i) => <path key={i} d={p.d} stroke={LIGHT} strokeWidth="2.5" strokeLinecap="round" opacity={p.opacity} />)}
        </svg>
        <div style={{ position: 'absolute', bottom: 0, left: 0, width: W, height: 10, background: GOLD, display: 'flex' }} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: W, height: H, padding: '0 60px 10px' }}>
          <Half lang="en" />
          <div style={{ display: 'flex', width: 2, height: 420, background: GOLD, opacity: 0.7 }} />
          <Half lang="ar" />
        </div>
      </div>
    ),
    { width: W, height: H, fonts: await loadFonts() },
  )
}
