// Draws the site's link preview pictures, public/share/{home,submit,library}.jpg:
// what WhatsApp, Telegram, LinkedIn, X and Facebook show when the home page,
// the submission page or the library is shared. A browser draws them, so
// Arabic is shaped properly, and they are committed as JPEG because WhatsApp
// ignores a preview image over 600 KB.
//
// The words come from SHARE_CARDS in lib/i18nInvite.js. After changing words
// or art, run this and then put the printed version in SHARE_VERSION
// (lib/seo.js) so services fetch the new picture:
//   NODE_PATH=/path/to/node_modules node scripts/share-art/render.cjs
// (needs Playwright with Chromium, like the browser checks).

const { chromium } = require('playwright')
const { createHash } = require('node:crypto')
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const { SHARE_CARDS } = require('../../lib/i18nInvite')
const { OFFICIAL_NAMES } = require('../../lib/public/shareCard')

const ROOT = join(__dirname, '..', '..')
const W = 1200
const H = 630
const BAND = 352

const b64 = (p) => readFileSync(join(ROOT, p)).toString('base64')
const face = (family, weight, file) =>
  `@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff;base64,${b64(`assets/fonts/${file}`)}) format('woff')}`
const FONTS = [
  face('PlexLatin', 400, 'ibm-plex-sans-arabic-latin-400-normal.woff'),
  face('PlexLatin', 700, 'ibm-plex-sans-arabic-latin-700-normal.woff'),
  face('PlexArabic', 400, 'ibm-plex-sans-arabic-arabic-400-normal.woff'),
  face('PlexArabic', 700, 'ibm-plex-sans-arabic-arabic-700-normal.woff'),
].join('')

const NAVY = '#122c42'
const TEAL = '#175a62'
const TEAL_2 = '#2b7c86'
const GOLD = '#d4a75c'
const GOLD_DEEP = '#b88b43'
const MIST = '#bfd6df'
const SAND = '#f5ead3'
const CREAM = '#fbf4e2'

// The two streams that close every picture on the site (CardArt.jsx): the
// White and Blue Nile running side by side without mixing.
const STREAMS = `<svg class="streams" viewBox="0 0 360 24" preserveAspectRatio="none">
  <path fill="${NAVY}" d="M0 17C60 9 120 25 180 18S300 9 360 15V24H0z"/>
  <path fill="none" stroke="${GOLD}" stroke-width="3.5" vector-effect="non-scaling-stroke" d="M0 14C60 6 120 22 180 15S300 6 360 12"/>
  <path fill="none" stroke="${MIST}" stroke-width="2" vector-effect="non-scaling-stroke" d="M0 9C60 2 120 16 180 10S300 2 360 7"/>
</svg>`

// Home: Khartoum seen from the Nile (licence and source in docs/card-art.md).
const photo = () => `<img src="data:image/webp;base64,${b64('public/research-art/khartoum-nile-1200.webp')}" alt="">`

// Submit: a shelf of bound theses with one taken off the shelf into the light.
function shelf() {
  const floor = 292
  // [x, width, height, colour, lean in degrees]
  const books = [
    [44, 46, 196, NAVY], [94, 34, 172, TEAL_2], [132, 58, 224, TEAL], [194, 40, 188, GOLD_DEEP], [238, 50, 210, NAVY],
    [292, 30, 160, MIST], [326, 44, 200, TEAL], [374, 62, 232, NAVY], [440, 36, 178, TEAL_2, 9],
    [742, 52, 214, TEAL], [798, 38, 182, NAVY], [840, 60, 236, TEAL_2], [904, 34, 168, GOLD_DEEP],
    [942, 48, 208, NAVY], [994, 42, 190, MIST], [1040, 56, 226, TEAL], [1100, 36, 176, NAVY, -8],
  ]
  const spine = ([x, w, h, c, lean]) => {
    const y = floor - h
    const band = c === MIST ? NAVY : GOLD
    const g = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${c}"/>
      <path d="M${x + 6} ${y + 20}h${w - 12}M${x + 6} ${y + 30}h${w - 12}M${x + 6} ${floor - 26}h${w - 12}" stroke="${band}" stroke-width="3"/>
      <rect x="${x + w / 2 - 4}" y="${y + 52}" width="8" height="${h * 0.38}" rx="4" fill="${band}" opacity="0.55"/>`
    if (!lean) return g
    return `<g transform="rotate(${lean} ${lean > 0 ? x : x + w} ${floor})">${g}</g>`
  }
  return `<svg viewBox="0 0 ${W} ${BAND}" width="${W}" height="${BAND}">
    <defs>
      <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8eedb"/><stop offset="1" stop-color="#ecd7ab"/></linearGradient>
      <radialGradient id="light" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fffdf6" stop-opacity="1"/><stop offset="0.55" stop-color="#fff6dd" stop-opacity="0.75"/><stop offset="1" stop-color="#fff2cf" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${W}" height="${BAND}" fill="url(#wall)"/>
    <ellipse cx="600" cy="150" rx="250" ry="200" fill="url(#light)"/>
    ${books.map(spine).join('')}
    <rect x="0" y="${floor}" width="${W}" height="14" fill="#8e6a32"/>
    <rect x="0" y="${floor + 14}" width="${W}" height="${BAND - floor - 14}" fill="${NAVY}"/>
    <ellipse cx="604" cy="${floor - 2}" rx="96" ry="9" fill="#6f5128" opacity="0.28"/>
    <g transform="rotate(-7 600 170)">
      <rect x="520" y="28" width="164" height="226" rx="10" fill="${GOLD_DEEP}"/>
      <rect x="532" y="28" width="152" height="226" rx="8" fill="${GOLD}"/>
      <path d="M548 40v202" stroke="${GOLD_DEEP}" stroke-width="3"/>
      <rect x="566" y="56" width="98" height="62" rx="6" fill="${CREAM}"/>
      <path d="M578 74h74M578 90h74M592 106h46" stroke="${NAVY}" stroke-width="6" stroke-linecap="round"/>
      <path d="M572 210h86M588 226h54" stroke="${NAVY}" stroke-width="4" stroke-linecap="round" opacity="0.65"/>
    </g>
    <g stroke="${GOLD_DEEP}" stroke-width="5" stroke-linecap="round" opacity="0.85">
      <path d="M492 36l-22-16M482 92l-30-4M712 52l22-18M720 112l30-2"/>
    </g>
  </svg>`
}

// Library: study records under a magnifying glass, one of them quoted.
function records() {
  const page = (x, y, rot, lines) => `<g transform="translate(${x} ${y}) rotate(${rot})">
    <rect x="-132" y="-118" width="264" height="300" rx="16" fill="#0d3a43" opacity="0.35" transform="translate(8 10)"/>
    <rect x="-132" y="-118" width="264" height="300" rx="16" fill="#fffdf8"/>
    <path d="M-104 -80h92" stroke="${GOLD_DEEP}" stroke-width="12" stroke-linecap="round"/>
    <path d="M-104 -46h208M-104 -20h172" stroke="${NAVY}" stroke-width="11" stroke-linecap="round"/>
    ${lines ? `<path d="M-104 20h200M-104 46h188M-104 72h208M-104 98h140" stroke="${MIST}" stroke-width="9" stroke-linecap="round"/>` : ''}
  </g>`
  return `<svg viewBox="0 0 ${W} ${BAND}" width="${W}" height="${BAND}">
    <rect width="${W}" height="${BAND}" fill="${TEAL}"/>
    <circle cx="600" cy="190" r="330" fill="#1f6b74"/>
    <circle cx="600" cy="190" r="220" fill="#247781"/>
    ${page(392, 176, -10, true)}${page(808, 176, 10, true)}
    ${page(600, 156, 0, false)}
    <text x="494" y="318" font-family="PlexLatin" font-size="190" font-weight="700" fill="${GOLD}">“</text>
    <path d="M584 196h50M584 222h36" stroke="${MIST}" stroke-width="10" stroke-linecap="round"/>
    <circle cx="716" cy="214" r="70" fill="#dbe9ee" opacity="0.35"/>
    <circle cx="716" cy="214" r="70" fill="none" stroke="${GOLD}" stroke-width="16"/>
    <path d="M766 264l66 62" stroke="${SAND}" stroke-width="22" stroke-linecap="round"/>
    <path d="M680 196a44 44 0 0 1 30-26" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
  </svg>`
}

const PICTURES = { home: photo, submit: shelf, library: records }
// Where the photograph is cropped so the building and the river both show.
const FOCUS = { home: '50% 0%' }

function page(key) {
  const card = SHARE_CARDS[key]
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${FONTS}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden}
.card{position:relative;width:${W}px;height:${H}px;background:${NAVY};color:#fff}
.band{position:absolute;inset:0 0 auto 0;height:${BAND}px;overflow:hidden}
.band>img{width:100%;height:100%;object-fit:cover;object-position:${FOCUS[key] || '50% 50%'}}
.band>svg:not(.streams){display:block}
.streams{position:absolute;left:-2px;bottom:-1px;width:${W + 4}px;height:70px}
.words{position:absolute;left:0;right:0;top:${BAND}px;bottom:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;
  background:radial-gradient(720px 190px at 50% 52%,rgba(31,111,120,.55),transparent 75%),linear-gradient(180deg,${NAVY},#0e2333)}
.ar{font-family:PlexArabic,PlexLatin;font-weight:700;font-size:${card.sizeAr || 74}px;line-height:1.34;white-space:nowrap}
.en{font-family:PlexLatin,PlexArabic;font-weight:400;font-size:42px;line-height:1.25;color:#e4edf2;white-space:nowrap}
.brand{display:flex;align-items:center;gap:16px;margin-top:22px;font-weight:700;font-size:27px;color:${GOLD};white-space:nowrap}
.brand span:first-child{font-family:PlexArabic,PlexLatin}
.brand span:last-child{font-family:PlexLatin}
.brand i{width:8px;height:8px;border-radius:50%;background:${GOLD}}
.chip{position:absolute;right:40px;top:30px;display:flex;align-items:center;gap:14px;padding:12px 30px;border-radius:999px;
  background:${NAVY};border:2px solid ${GOLD};box-shadow:0 10px 30px rgba(9,24,38,.35);font-weight:700;font-size:31px;white-space:nowrap}
.chip span:first-child{font-family:PlexArabic,PlexLatin}
.chip span:last-child{font-family:PlexLatin;color:${GOLD}}
.chip i{width:9px;height:9px;border-radius:50%;background:${GOLD}}
.rule{position:absolute;left:0;right:0;bottom:0;height:10px;background:${GOLD_DEEP}}
</style></head><body>
<div class="card">
  <div class="band">${PICTURES[key]()}${STREAMS}</div>
  ${card.chip ? `<div class="chip" dir="rtl"><span dir="rtl">${card.chip.ar}</span><i></i><span dir="ltr">${card.chip.en}</span></div>` : ''}
  <div class="words">
    <div class="ar" dir="rtl" lang="ar">${card.ar}</div>
    <div class="en" dir="ltr" lang="en">${card.en}</div>
    <div class="brand" dir="rtl"><span dir="rtl">${OFFICIAL_NAMES.ar}</span><i></i><span dir="ltr">${OFFICIAL_NAMES.en}</span></div>
  </div>
  <div class="rule"></div>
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
      // Every line must fit on the card: a clipped word would ship silently.
      const clipped = await tab.evaluate((w) => [...document.querySelectorAll('.ar,.en,.brand,.chip')]
        .filter((e) => { const r = e.getBoundingClientRect(); return r.left < 24 || r.right > w - 24 }).map((e) => e.textContent), W)
      if (clipped.length) throw new Error(`${key}: too wide: ${clipped.join(' | ')}`)
      const jpg = await tab.screenshot({ type: 'jpeg', quality: 86 })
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
