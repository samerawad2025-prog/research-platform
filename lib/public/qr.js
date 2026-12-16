// lib/public/qr.js
//
// A QR code for a public research link, as one SVG path (one 1x1 square per
// dark module), drawn on the server. Error correction level M, so a
// printed copy still scans with some wear. Only ever given a public record
// address, never a private confirmation link.
// Plain CommonJS so it can be tested without Next.js.

const qrcode = require('qrcode-generator')

const QUIET = 4 // modules of blank margin required around the code

function qrPath(text) {
  const qr = qrcode(0, 'M')
  qr.addData(String(text), 'Byte')
  qr.make()
  const n = qr.getModuleCount()
  let d = ''
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) d += `M${c + QUIET} ${r + QUIET}h1v1h-1z`
    }
  }
  return { size: n + QUIET * 2, d }
}

module.exports = { qrPath }
