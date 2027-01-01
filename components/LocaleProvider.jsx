'use client'

// Holds the interface language on the client. The server renders the
// first paint from the cookie (see app/layout.js), so this keeps the
// choice in state and applies a change in place.
//
// Switching is non-destructive: no reload and no remount. The router is
// then refreshed, so text written on the server (page titles, About, For
// departments, the data page) follows the new language. A refresh keeps
// client state, so someone halfway through the submission form keeps every
// value, checkbox and selected file.

import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { useRouter } from 'next/navigation'
import { LOCALE_COOKIE, dirFor, normalizeLocale } from '../lib/i18n'

const LocaleContext = createContext(null)

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365

export default function LocaleProvider({ initialLocale, children }) {
  const [locale, setLocaleState] = useState(() => normalizeLocale(initialLocale))
  const router = useRouter()

  const setLocale = useCallback((next) => {
    const value = normalizeLocale(next)
    // Written first, so the server renders the refreshed page in the new language.
    const secure = window.location.protocol === 'https:' ? '; secure' : ''
    document.cookie = `${LOCALE_COOKIE}=${value}; path=/; max-age=${ONE_YEAR_SECONDS}; samesite=lax${secure}`

    const apply = () => {
      setLocaleState(value)

      // <html> is rendered by the server layout, so it is updated here
      // directly rather than by re-rendering the document.
      document.documentElement.lang = value
      document.documentElement.dir = dirFor(value)
    }

    // The page mirrors when the language changes, so the two states are
    // crossfaded where the browser can. Nothing is remounted either way.
    const animate = typeof document.startViewTransition === 'function' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (animate) {
      // Tells the stylesheet this is not a page change (app/globals.css).
      const root = document.documentElement
      root.dataset.langSwitch = ''
      document.startViewTransition(() => flushSync(apply)).finished.finally(() => delete root.dataset.langSwitch)
    } else apply()
    router.refresh()
  }, [router])

  const value = useMemo(() => ({ locale, setLocale }), [locale, setLocale])

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale() {
  const context = useContext(LocaleContext)
  if (!context) throw new Error('useLocale must be used inside LocaleProvider')
  return context
}
