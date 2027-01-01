// Shared pieces for the link preview of a research record, drawn with next/og
// (/research/<id>/share.jpg): the fonts, one line of text in either direction
// and the photograph. The home, submission and library previews are
// ready-made pictures (scripts/share-art/).

import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { withoutRequiredLigatures } from './drawFonts'
import { ltrText, rtlPieces } from './shareCard'

// The identity colours (app/globals.css).
export const NAVY = '#122c42'
export const INK = '#1b2430'
export const MUTED = '#515c69'
export const TEAL = '#1f6f78'
export const GOLD = '#b88b43'
export const LINE = '#e1e6eb'

// The type of an academic publication, all SIL Open Font License
// (assets/fonts/OFL*.txt): STIX Two (made for scientific publishing) for
// English titles, Source Sans 3 for the details, Noto Naskh Arabic for Arabic.
// A card without a photograph uses IBM Plex Sans Arabic, as the home picture does.
// The drawing library takes each glyph from the first listed font that has it.
const FONTS = [
  ['Serif', 600, 'stix-two-text-latin-600-normal.woff'],
  ['SerifMore', 600, 'stix-two-text-latin-ext-600-normal.woff'],
  ['Sans', 400, 'source-sans-3-latin-400-normal.woff'],
  ['Sans', 600, 'source-sans-3-latin-600-normal.woff'],
  ['SansMore', 400, 'source-sans-3-latin-ext-400-normal.woff'],
  ['SansMore', 600, 'source-sans-3-latin-ext-600-normal.woff'],
  ['Naskh', 600, 'noto-naskh-arabic-arabic-600-normal.woff'],
  ['Naskh', 700, 'noto-naskh-arabic-arabic-700-normal.woff'],
  ['Brand', 400, 'ibm-plex-sans-arabic-latin-400-normal.woff'],
  ['Brand', 700, 'ibm-plex-sans-arabic-latin-700-normal.woff'],
  ['BrandAr', 400, 'ibm-plex-sans-arabic-arabic-400-normal.woff'],
  ['BrandAr', 700, 'ibm-plex-sans-arabic-arabic-700-normal.woff'],
]

let fonts = null
export function loadFonts() {
  if (!fonts) {
    fonts = Promise.all(FONTS.map(async ([name, weight, file]) => {
      const data = await readFile(join(process.cwd(), 'assets/fonts', file))
      return { name, weight, style: 'normal', data: name === 'Naskh' ? withoutRequiredLigatures(data) : data }
    })).catch((e) => { fonts = null; throw e })
  }
  return fonts
}

// A preview photograph (assets/share-photos/NAME.jpg) as a data address, or
// null when it cannot be read.
export async function loadPhoto(name) {
  try {
    const data = await readFile(join(process.cwd(), 'assets/share-photos', `${name}.jpg`))
    return `data:image/jpeg;base64,${data.toString('base64')}`
  } catch {
    return null
  }
}

// One line of text in either direction. Right-to-left text is laid out word
// by word (see rtlPieces in lib/public/shareCard.js).
export function Line({ text, dir, style }) {
  if (dir !== 'rtl') return <div style={{ display: 'flex', ...style }}>{ltrText(text)}</div>
  return (
    <div style={{ display: 'flex', flexDirection: 'row-reverse', flexWrap: 'wrap', columnGap: '0.28em', ...style }}>
      {rtlPieces(text).map((w, i) => <span key={i}>{w}</span>)}
    </div>
  )
}
