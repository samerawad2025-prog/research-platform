// Link-preview tags for the public pages.
//
// Next.js replaces a page's whole openGraph object instead of merging it
// with the layout's, so a page that states its own address has to repeat the
// type, site name, language and image as well. This is the one place they
// are written.

import { messagesFor } from './i18n'
import { INVITE_MESSAGES } from './i18nInvite'

// The site's link preview (app/share.png/route.js) for every page without an
// image of its own; a research record page replaces it with its own card.
// Bump v= when the drawn wording changes, so services that cached the old
// image refetch.
const SITE_IMAGE = { url: '/share.png?v=1', width: 1200, height: 630 }

export const OG_LOCALE = { en: 'en_US', ar: 'ar_AR' }

// Needs metadataBase (set by the layout when the site has a permanent
// address), so callers use it only then.
export function siteOpenGraph(locale, url) {
  return {
    type: 'website',
    siteName: messagesFor(locale).shell.wordmark,
    locale: OG_LOCALE[locale],
    images: [{ ...SITE_IMAGE, alt: INVITE_MESSAGES[locale].imageAlt }],
    ...(url ? { url } : {}),
  }
}
