// Shared pieces for the link-preview images drawn with next/og: the fonts
// and one line of text in either direction. Used by the share image of a
// research record (/research/<id>/share.png) and the site's own preview
// image (/share.png).

import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { rtlPieces } from './shareCard'

// The founder-approved identity surface (app/globals.css, 2026-10-21):
// navy ground, gold rule, light streamlines, as on the home page hero.
export const NAVY = '#122c42'
export const GOLD = '#b88b43'
export const LIGHT = '#bfd6df'
export const SOFT = '#e4edf2'

// IBM Plex Sans Arabic (SIL Open Font License, assets/fonts/OFL.txt). Its
// Arabic and Latin subsets; the drawing library takes each glyph from the
// first listed font that has it.
let fonts = null
export function loadFonts() {
  if (!fonts) {
    const f = (name) => readFile(join(process.cwd(), 'assets/fonts', name))
    fonts = Promise.all([
      f('ibm-plex-sans-arabic-latin-400-normal.woff'), f('ibm-plex-sans-arabic-latin-700-normal.woff'),
      f('ibm-plex-sans-arabic-arabic-400-normal.woff'), f('ibm-plex-sans-arabic-arabic-700-normal.woff'),
    ]).then(([l4, l7, a4, a7]) => [
      { name: 'PlexLatin', data: l4, weight: 400, style: 'normal' },
      { name: 'PlexLatin', data: l7, weight: 700, style: 'normal' },
      { name: 'PlexArabic', data: a4, weight: 400, style: 'normal' },
      { name: 'PlexArabic', data: a7, weight: 700, style: 'normal' },
    ]).catch((e) => { fonts = null; throw e })
  }
  return fonts
}

// One line of text in either direction. Right-to-left text is laid out word
// by word (see rtlPieces in lib/public/shareCard.js).
export function Line({ text, dir, style }) {
  if (dir !== 'rtl') return <div style={{ display: 'flex', ...style }}>{text}</div>
  return (
    <div style={{ display: 'flex', flexDirection: 'row-reverse', flexWrap: 'wrap', columnGap: '0.28em', ...style }}>
      {rtlPieces(text).map((w, i) => <span key={i}>{w}</span>)}
    </div>
  )
}
