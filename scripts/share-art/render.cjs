// Draws the link preview picture, public/share/home.jpg: what WhatsApp,
// Telegram, LinkedIn, X and Facebook show when the home page, the submission
// page, the library or any page without a picture of its own is shared. (A
// study has its own, drawn on request.) It is committed as JPEG because
// WhatsApp ignores a preview image over 600 KB.
//
// It is the two Niles meeting, drawn large, with the platform's name small at
// the lower left. Only one language: the services that fetch a preview get the
// English page. A small square preview keeps the middle of the picture, so the
// name stays wholly outside it, never cut, and the rivers meet inside it. No
// frame: WhatsApp trims a few pixels from the edges.
//
// The name is OFFICIAL_NAMES in lib/public/shareCard.js and the rivers are in
// lib/public/riverMark.js. After changing either, run this and put the printed
// version in SHARE_VERSION (lib/seo.js) so services fetch the new picture:
//   NODE_PATH=/path/to/node_modules node scripts/share-art/render.cjs
// (needs Playwright with Chromium, like the browser checks).

const { chromium } = require('playwright')
const { createHash } = require('node:crypto')
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const { OFFICIAL_NAMES } = require('../../lib/public/shareCard')
const { RIVER } = require('../../lib/public/riverMark')

const ROOT = join(__dirname, '..', '..')
const W = 1200
const H = 630
// The middle square starts here; the name sits to its left, this far from the edges.
const SQUARE_LEFT = (W - H) / 2
const EDGE = 36

function page() {
  const font = readFileSync(join(ROOT, 'assets', 'fonts', 'ibm-plex-sans-arabic-latin-700-normal.woff')).toString('base64')
  const { home } = RIVER
  const river = (d, colour) => `<path d="${d}" stroke="${colour}" stroke-width="${home.width}" fill="none"/>`
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Plex;font-weight:700;src:url(data:font/woff;base64,${font}) format('woff')}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:${RIVER.navy};-webkit-font-smoothing:antialiased}
svg{position:absolute;left:0;top:0}
.name{position:absolute;left:56px;bottom:54px;font:700 48px/1.14 Plex;color:#fff}
.name span{display:block;white-space:nowrap}
</style></head><body>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${river(home.white, RIVER.white)}${river(home.blue, RIVER.blue)}</svg>
<div class="name" lang="en" dir="ltr">${OFFICIAL_NAMES.en.split(' ').map((word) => `<span>${word}</span>`).join('')}</div>
</body></html>`
}

async function main() {
  const out = join(ROOT, 'public', 'share')
  mkdirSync(out, { recursive: true })
  const browser = await chromium.launch()
  try {
    const tab = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })
    await tab.setContent(page())
    await tab.evaluate(() => document.fonts.ready)
    // A clipped name would ship silently, so fail instead: every line stays
    // clear of the edges and left of the middle square.
    const bad = await tab.evaluate(([h, square, edge]) => [...document.querySelectorAll('.name span')]
      .filter((e) => {
        const range = document.createRange()
        range.selectNodeContents(e)
        const r = range.getBoundingClientRect()
        return r.left < edge || r.right > square || r.top < edge || r.bottom > h - edge
      }).map((e) => e.textContent), [H, SQUARE_LEFT, EDGE])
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
