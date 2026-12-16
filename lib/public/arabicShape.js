// lib/public/arabicShape.js
//
// Arabic letter joining for the share image only. The image library joins
// Arabic letters when it draws them but measures each word as if its
// letters were unjoined, so Arabic lines came out with large, uneven gaps
// between words. Giving it the joined letter shapes directly (Unicode
// Arabic Presentation Forms-B, which the bundled font has) makes what it
// measures and what it draws the same.
//
// Covers the letters of Arabic as written in Sudan (U+0621 to U+064A) and
// the four lam-alef ligatures. Vowel marks (harakat) are dropped from the
// image text: the library does not place them reliably on these shapes,
// and titles are read without them. Any other character is kept as it is.
// The page itself always shows the confirmed text, unchanged.

// [isolated, final, initial, medial]; two entries = joins only to the right.
const FORMS = {
  0x0621: [0xfe80],
  0x0622: [0xfe81, 0xfe82], 0x0623: [0xfe83, 0xfe84], 0x0624: [0xfe85, 0xfe86], 0x0625: [0xfe87, 0xfe88],
  0x0626: [0xfe89, 0xfe8a, 0xfe8b, 0xfe8c], 0x0627: [0xfe8d, 0xfe8e], 0x0628: [0xfe8f, 0xfe90, 0xfe91, 0xfe92],
  0x0629: [0xfe93, 0xfe94], 0x062a: [0xfe95, 0xfe96, 0xfe97, 0xfe98], 0x062b: [0xfe99, 0xfe9a, 0xfe9b, 0xfe9c],
  0x062c: [0xfe9d, 0xfe9e, 0xfe9f, 0xfea0], 0x062d: [0xfea1, 0xfea2, 0xfea3, 0xfea4], 0x062e: [0xfea5, 0xfea6, 0xfea7, 0xfea8],
  0x062f: [0xfea9, 0xfeaa], 0x0630: [0xfeab, 0xfeac], 0x0631: [0xfead, 0xfeae], 0x0632: [0xfeaf, 0xfeb0],
  0x0633: [0xfeb1, 0xfeb2, 0xfeb3, 0xfeb4], 0x0634: [0xfeb5, 0xfeb6, 0xfeb7, 0xfeb8], 0x0635: [0xfeb9, 0xfeba, 0xfebb, 0xfebc],
  0x0636: [0xfebd, 0xfebe, 0xfebf, 0xfec0], 0x0637: [0xfec1, 0xfec2, 0xfec3, 0xfec4], 0x0638: [0xfec5, 0xfec6, 0xfec7, 0xfec8],
  0x0639: [0xfec9, 0xfeca, 0xfecb, 0xfecc], 0x063a: [0xfecd, 0xfece, 0xfecf, 0xfed0],
  0x0641: [0xfed1, 0xfed2, 0xfed3, 0xfed4], 0x0642: [0xfed5, 0xfed6, 0xfed7, 0xfed8], 0x0643: [0xfed9, 0xfeda, 0xfedb, 0xfedc],
  0x0644: [0xfedd, 0xfede, 0xfedf, 0xfee0], 0x0645: [0xfee1, 0xfee2, 0xfee3, 0xfee4], 0x0646: [0xfee5, 0xfee6, 0xfee7, 0xfee8],
  0x0647: [0xfee9, 0xfeea, 0xfeeb, 0xfeec], 0x0648: [0xfeed, 0xfeee], 0x0649: [0xfeef, 0xfef0],
  0x064a: [0xfef1, 0xfef2, 0xfef3, 0xfef4],
}
// lam + (alef madda, alef hamza above, alef hamza below, alef): [isolated, final]
const LAM_ALEF = { 0x0622: [0xfef5, 0xfef6], 0x0623: [0xfef7, 0xfef8], 0x0625: [0xfef9, 0xfefa], 0x0627: [0xfefb, 0xfefc] }
const TATWEEL = 0x0640
const MARK = /[ؐ-ًؚ-ٰٟۖ-ۜ۟-۪ۨ-ۭ]/g

const joinsLeft = (c) => c === TATWEEL || (FORMS[c] && FORMS[c].length === 4)
const joinsRight = (c) => c === TATWEEL || (FORMS[c] && FORMS[c].length >= 2)

function shapeArabic(text) {
  const cps = Array.from(String(text).replace(MARK, ''), (ch) => ch.codePointAt(0))
  const out = []
  for (let i = 0; i < cps.length; i++) {
    const c = cps[i]
    const prev = i > 0 ? cps[i - 1] : null
    const linked = prev != null && joinsLeft(prev) // the previous letter reaches this one
    if (c === 0x0644 && LAM_ALEF[cps[i + 1]]) {
      out.push(LAM_ALEF[cps[i + 1]][linked ? 1 : 0])
      i++
      continue
    }
    const f = FORMS[c]
    if (!f) { out.push(c); continue }
    const next = i + 1 < cps.length ? cps[i + 1] : null
    const linksOn = f.length === 4 && next != null && joinsRight(next)
    const form = f.length === 1 ? f[0] : linked ? (linksOn ? f[3] : f[1]) : (linksOn ? f[2] : f[0])
    out.push(form)
  }
  return String.fromCodePoint(...out)
}

module.exports = { shapeArabic }
