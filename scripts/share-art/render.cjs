// Draws the link preview pictures, public/share/{home,submit,library}.jpg:
// what WhatsApp, Telegram, LinkedIn, X and Facebook show when the home page,
// the submission page or the library is shared. A browser draws them, so
// Arabic is shaped properly, and they are committed as JPEG because WhatsApp
// ignores a preview image over 600 KB.
//
// Each is laid out like a figure in a journal: a photograph with its caption,
// then the title in Arabic and English, then one small line. The words come
// from SHARE_CARDS in lib/i18nInvite.js and the photographs from
// lib/public/sharePhotos.js. After changing either, run this and put the
// printed version in SHARE_VERSION (lib/seo.js) so services fetch the new
// picture:
//   NODE_PATH=/path/to/node_modules node scripts/share-art/render.cjs
// (needs Playwright with Chromium, like the browser checks).

const { chromium } = require('playwright')
const { createHash } = require('node:crypto')
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const { SHARE_CARDS } = require('../../lib/i18nInvite')
const { PHOTOS, PAGE_PHOTO } = require('../../lib/public/sharePhotos')
const { OFFICIAL_NAMES } = require('../../lib/public/shareCard')

const ROOT = join(__dirname, '..', '..')
const W = 1200
const H = 630
const PHOTO = 345

const b64 = (p) => readFileSync(join(ROOT, p)).toString('base64')
const face = (family, weight, file) =>
  `@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff;base64,${b64(`assets/fonts/${file}`)}) format('woff')}`
const FONTS = [
  face('Serif', 600, 'stix-two-text-latin-600-normal.woff'),
  face('Sans', 400, 'source-sans-3-latin-400-normal.woff'),
  face('Sans', 600, 'source-sans-3-latin-600-normal.woff'),
  face('Naskh', 600, 'noto-naskh-arabic-arabic-600-normal.woff'),
  face('Naskh', 700, 'noto-naskh-arabic-arabic-700-normal.woff'),
].join('')

// The identity colours (app/globals.css).
const NAVY = '#122c42'
const INK = '#1b2430'
const MUTED = '#515c69'
const GOLD = '#b88b43'
const LINE = '#e1e6eb'

function page(key) {
  const card = SHARE_CARDS[key]
  const photo = PAGE_PHOTO[key]
  const foot = card.foot || OFFICIAL_NAMES
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${FONTS}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:#fff;-webkit-font-smoothing:antialiased}
.photo{position:relative;width:${W}px;height:${PHOTO}px;overflow:hidden}
.photo img{display:block;width:${W}px;height:${PHOTO}px}
.caption{position:absolute;right:0;bottom:0;background:rgba(18,44,66,.9);color:#fff;font:400 21px/1 Sans,Naskh;padding:9px 14px 10px;white-space:nowrap}
.plate{width:${W}px;height:${H - PHOTO}px;border-top:5px solid ${GOLD};padding:8px 56px 20px;display:flex;flex-direction:column;justify-content:center}
.ar{font:700 60px/1.5 Naskh,Serif;color:${NAVY};direction:rtl;text-align:right;white-space:nowrap}
.en{font:600 41px/1.25 Serif,Naskh;color:${INK};white-space:nowrap}
.foot{display:flex;justify-content:space-between;align-items:center;gap:40px;margin-top:18px;border-top:1px solid ${LINE};padding-top:12px;color:${MUTED};white-space:nowrap}
.foot .fen{font:600 29px/1.3 Sans,Naskh}
.foot .far{font:600 28px/1.4 Naskh,Sans;direction:rtl}
</style></head><body>
<div class="photo"><img src="data:image/jpeg;base64,${b64(`assets/share-photos/${photo}.jpg`)}" alt=""><div class="caption" dir="ltr">${PHOTOS[photo].caption.en}</div></div>
<div class="plate">
  <div class="ar" lang="ar">${card.ar}</div>
  <div class="en" dir="ltr" lang="en">${card.en}</div>
  <div class="foot"><span class="fen" dir="ltr" lang="en">${foot.en}</span><span class="far" lang="ar">${foot.ar}</span></div>
</div></body></html>`
}

async function main() {
  const out = join(ROOT, 'public', 'share')
  mkdirSync(out, { recursive: true })
  const browser = await chromium.launch()
  const hash = createHash('sha256')
  try {
    const tab = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })
    for (const key of Object.keys(SHARE_CARDS)) {
      await tab.setContent(page(key))
      await tab.evaluate(() => document.fonts.ready)
      // Every line must fit on the picture: a clipped word would ship silently.
      const clipped = await tab.evaluate(([w, h]) => [...document.querySelectorAll('.ar,.en,.foot span,.caption')]
        .filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > w || r.bottom > h - 8 }).map((e) => e.textContent), [W, H])
      if (clipped.length) throw new Error(`${key}: does not fit: ${clipped.join(' | ')}`)
      const jpg = await tab.screenshot({ type: 'jpeg', quality: 88 })
      writeFileSync(join(out, `${key}.jpg`), jpg)
      hash.update(jpg)
      console.log(`${key}.jpg ${Math.round(jpg.length / 1024)} KB`)
    }
  } finally {
    await browser.close()
  }
  console.log(`SHARE_VERSION = '${hash.digest('hex').slice(0, 10)}'`)
}

main().catch((e) => { console.error(e.message); process.exit(1) })
