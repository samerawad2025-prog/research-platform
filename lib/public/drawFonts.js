// lib/public/drawFonts.js
//
// The image library behind the study cards cannot apply one kind of
// substitution that Noto Naskh Arabic's required ligatures use, and stops on
// any Arabic-block character that reaches them (the comma "،" is enough).
// The Arabic text is already joined before it is drawn, lam-alef included
// (lib/public/arabicShape.js), so the library's in-memory copy of the font
// has that one feature switched off. The font file itself is not changed.
// Server only (node:zlib). Plain CommonJS so it can be tested without Next.js.

const { inflateSync } = require('node:zlib')

// `woff` is a WOFF 1 file: a 44-byte header, then one 20-byte entry per table.
function withoutRequiredLigatures(woff) {
  if (woff.toString('latin1', 0, 4) !== 'wOFF') throw new Error('expected a WOFF font')
  const tables = woff.readUInt16BE(12)
  for (let i = 0; i < tables; i++) {
    const entry = 44 + i * 20
    if (woff.toString('latin1', entry, entry + 4) !== 'GSUB') continue
    const offset = woff.readUInt32BE(entry + 4)
    const packed = woff.readUInt32BE(entry + 8)
    const length = woff.readUInt32BE(entry + 12)
    const data = woff.subarray(offset, offset + packed)
    const gsub = Buffer.from(packed < length ? inflateSync(data) : data)
    const features = gsub.readUInt16BE(6)
    for (let k = 0; k < gsub.readUInt16BE(features); k++) {
      const at = features + 2 + k * 6
      if (gsub.toString('latin1', at, at + 4) === 'rlig') gsub.write('xlig', at, 'latin1')
    }
    // The edited table goes unpacked at the end; the entry points at it.
    const start = Math.ceil(woff.length / 4) * 4
    const out = Buffer.alloc(start + gsub.length)
    woff.copy(out)
    gsub.copy(out, start)
    out.writeUInt32BE(out.length, 8)
    out.writeUInt32BE(start, entry + 4)
    out.writeUInt32BE(gsub.length, entry + 8)
    return out
  }
  return woff
}

module.exports = { withoutRequiredLigatures }
