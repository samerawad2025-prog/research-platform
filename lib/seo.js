// Link-preview tags for the public pages.
//
// Next.js replaces a page's whole openGraph object instead of merging it
// with the layout's, so a page that states its own address has to repeat the
// type, site name, language and picture as well. This is the one place they
// are written.

import { messagesFor } from './i18n'
import { SHARE_CARDS, SHARE_META } from './i18nInvite'

// The ready-made preview pictures in public/share/, drawn by
// scripts/share-art/render.cjs. SHARE_VERSION is the value that script
// prints: a redrawn picture gets a new address, so services fetch it again.
export const SHARE_VERSION = 'a044ca1ae6'

export const OG_LOCALE = { en: 'en_US', ar: 'ar_AR' }

// The preview of a page. `card` is 'home', 'submit' or 'library': those
// pages show their own picture, title and line of text. Every other page
// shows the home picture and keeps its own title. Needs metadataBase (set by
// the layout when the site has a permanent address), so callers use it only
// then. Twitter is stated too: a page inherits the layout's block otherwise.
export function sharePreview(locale, url, card) {
  const picture = card || 'home'
  const siteName = messagesFor(locale).shell.wordmark
  const words = SHARE_CARDS[picture]
  const images = [{ url: `/share/${picture}.jpg?v=${SHARE_VERSION}`, width: 1200, height: 630, type: 'image/jpeg', alt: `${(words.foot || words)[locale]} · ${siteName}` }]
  const own = card ? SHARE_META[locale][card] : {}
  return {
    openGraph: { type: 'website', siteName, locale: OG_LOCALE[locale], images, ...own, ...(url ? { url } : {}) },
    twitter: { card: 'summary_large_image', images, ...own },
  }
}
