// The article's headline faces: the same two serifs the link pictures use
// (assets/fonts), so a shared link and the page it opens read as one thing.
// Not preloaded: only pages with an article download them.
import localFont from 'next/font/local'

export const latinSerif = localFont({
  src: '../../assets/fonts/stix-two-text-latin-600-normal.woff',
  weight: '600', variable: '--font-article-latin', display: 'swap', preload: false,
})
export const arabicSerif = localFont({
  src: '../../assets/fonts/noto-naskh-arabic-arabic-700-normal.woff',
  weight: '700', variable: '--font-article-arabic', display: 'swap', preload: false, adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF' }],
})
export const articleFonts = `${latinSerif.variable} ${arabicSerif.variable}`
