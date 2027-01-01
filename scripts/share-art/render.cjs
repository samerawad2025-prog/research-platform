// Draws the link preview picture, public/share/home.jpg: what WhatsApp,
// Telegram, LinkedIn, X and Facebook show when the home page, the submission
// page, the library or any page without a picture of its own is shared. (A
// study has its own, drawn on request.) A browser draws it, so Arabic is shaped
// properly, and it is committed as JPEG because WhatsApp ignores a preview
// image over 600 KB.
//
// It is the site's navy identity card: the platform's English name large, the
// Arabic name above it and the Arabic line below, over the two Niles of the
// home page's hero. No photograph and no slogan. Everything that is read sits
// in the middle square, which is all a small preview keeps, with no frame,
// because WhatsApp also trims a few pixels from the edges.
//
// The words come from SITE_CARD in lib/i18nInvite.js and the river lines from
// components/Confluence.jsx. After changing either, run this and put the
// printed version in SHARE_VERSION (lib/seo.js) so services fetch the new
// picture:
//   NODE_PATH=/path/to/node_modules node scripts/share-art/render.cjs
// (needs Playwright with Chromium, like the browser checks).

const { chromium } = require('playwright')
const { createHash } = require('node:crypto')
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const { SITE_CARD } = require('../../lib/i18nInvite')

const ROOT = join(__dirname, '..', '..')
const W = 1200
const H = 630
// Text stays in the middle square (what a square thumbnail keeps), and this far
// from the top and bottom.
const SAFE_X = (W - H) / 2
const SAFE_Y = 36

const b64 = (p) => readFileSync(join(ROOT, p)).toString('base64')
const face = (family, weight, file) =>
  `@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff;base64,${b64(`assets/fonts/${file}`)}) format('woff')}`
// The site's own Arabic typeface, with its matching Latin.
const FONTS = [
  face('PlexArabic', 400, 'ibm-plex-sans-arabic-arabic-400-normal.woff'),
  face('PlexArabic', 700, 'ibm-plex-sans-arabic-arabic-700-normal.woff'),
  face('PlexLatin', 400, 'ibm-plex-sans-arabic-latin-400-normal.woff'),
  face('PlexLatin', 700, 'ibm-plex-sans-arabic-latin-700-normal.woff'),
].join('')

// The identity colours (app/globals.css).
const NAVY = '#122c42'
const GOLD = '#b88b43'
const LIGHT = '#bfd6df'
const SOFT = '#e4edf2'

// The river lines of the home page's hero, read from the component so the two
// cannot drift apart (Node cannot require JSX). The White Nile is the paler.
function confluence() {
  const jsx = readFileSync(join(ROOT, 'components', 'Confluence.jsx'), 'utf8')
  const lines = (name) => JSON.parse(`[${jsx.match(new RegExp(`const ${name} = \\[([\\s\\S]*?)\\n\\]`))[1].replace(/,\s*$/, '')}]`)
  const strength = [1, 0.72, 0.5, 0.32]
  const paths = [
    ...lines('WHITE_NILE').map((d, i) => [d, strength[i] * 0.7]),
    ...lines('BLUE_NILE').map((d, i) => [d, strength[i]]),
  ]
  if (paths.length !== 8) throw new Error('components/Confluence.jsx: the river lines were not found')
  return paths
}

function page() {
  const rivers = confluence().map(([d, opacity]) => `<path d="${d}" opacity="${opacity}"/>`).join('')
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${FONTS}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:${NAVY};-webkit-font-smoothing:antialiased}
svg{position:absolute;inset:0;opacity:.16}
.band{position:absolute;left:0;bottom:0;width:${W}px;height:20px;background:${GOLD}}
main{position:relative;height:${H}px;display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center;padding:54px 0 58px;font-family:PlexLatin,PlexArabic}
.ar{font:700 36px/1.6 PlexArabic,PlexLatin;color:${GOLD};white-space:nowrap}
.name{max-width:660px;font:700 64px/1.2 PlexLatin,PlexArabic;color:#fff;text-wrap:balance}
.rule{width:120px;height:3px;background:${GOLD};margin:30px auto 0}
.foot{font:400 30px/1.6 PlexArabic,PlexLatin;color:${SOFT};white-space:nowrap}
</style></head><body>
<svg width="${W}" height="${H}" viewBox="0 0 480 400" preserveAspectRatio="xMidYMid slice" fill="none" stroke="${LIGHT}" stroke-width="2.5" stroke-linecap="round">${rivers}</svg>
<div class="band"></div>
<main>
  <div class="ar" lang="ar" dir="rtl">${SITE_CARD.ar.name}</div>
  <div><div class="name" lang="en" dir="ltr">${SITE_CARD.en.name}</div><div class="rule"></div></div>
  <div class="foot" lang="ar" dir="rtl">${SITE_CARD.ar.foot}</div>
</main></body></html>`
}

async function main() {
  const out = join(ROOT, 'public', 'share')
  mkdirSync(out, { recursive: true })
  const browser = await chromium.launch()
  try {
    const tab = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })
    await tab.setContent(page())
    await tab.evaluate(() => document.fonts.ready)
    // A clipped or crowded line would ship silently, so fail instead: every
    // line stays clear of the edges and the name takes at most two lines.
    const bad = await tab.evaluate(([w, h, sx, sy]) => [...document.querySelectorAll('.ar,.name,.foot')]
      .filter((e) => {
        const range = document.createRange()
        range.selectNodeContents(e)
        const r = range.getBoundingClientRect()
        const lines = Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight))
        return r.left < sx || r.right > w - sx || r.top < sy || r.bottom > h - sy || lines > 2
      }).map((e) => e.textContent), [W, H, SAFE_X, SAFE_Y])
    if (bad.length) throw new Error(`does not fit: ${bad.join(' | ')}`)
    const jpg = await tab.screenshot({ type: 'jpeg', quality: 92 })
    writeFileSync(join(out, 'home.jpg'), jpg)
    console.log(`home.jpg ${Math.round(jpg.length / 1024)} KB`)
    console.log(`SHARE_VERSION = '${createHash('sha256').update(jpg).digest('hex').slice(0, 10)}'`)
  } finally {
    await browser.close()
  }
}

main().catch((e) => { console.error(e.message); process.exit(1) })
