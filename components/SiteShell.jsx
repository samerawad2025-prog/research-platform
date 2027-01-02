'use client'

// Skip link, header, the single <main> landmark and the contact footer.
// A client component so the shell's language changes in place when the
// toggle is used, without reloading the page underneath it.

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import LinkPending from './ui/LinkPending'
import { useLocale } from './LocaleProvider'
import { CONTACT_EMAIL, CONTACT_PHONE, messagesFor } from '../lib/i18n'
import { DEPARTMENTS_MESSAGES } from '../lib/i18nDepartments'
import { ABOUT_MESSAGES } from '../lib/i18nAbout'
import styles from './SiteShell.module.css'

export default function SiteShell({ children, showResearch = false }) {
  const { locale, setLocale } = useLocale()
  const t = messagesFor(locale).shell
  const pathname = usePathname() || ''
  // Which section of the site is open, for the highlighted navigation pill.
  const section = pathname.startsWith('/research') ? 'research' : pathname.startsWith('/submit') ? 'submit' : null
  const current = (name) => (section === name ? (pathname === `/${name}` ? 'page' : 'true') : undefined)
  // The confirmation form (not its preview): on a phone the header must not
  // float over what is being checked.
  const task = /^\/confirm\/[^/]+\/?$/.test(pathname)
  // Marks that the visitor has moved within the site, so the stylesheet leaves
  // page entrances to the view transition from then on (app/globals.css).
  const firstPath = useRef(pathname)
  useLayoutEffect(() => {
    if (pathname !== firstPath.current) document.documentElement.dataset.navigated = ''
  }, [pathname])
  // The header gains its edge and shadow only once content runs under it.
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 4)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  return (
    <>
      <a href="#main-content" className={styles.skipLink}>
        {t.skipLink}
      </a>

      {/* Named inline: CSS modules would rename it, and the transition rules
          in app/globals.css would never match. */}
      <header className={styles.header} style={{ viewTransitionName: 'site-header' }} data-scrolled={scrolled || undefined} data-task={task || undefined}>
        <div className={styles.headerInner}>
          <Link href="/" className={styles.wordmark}>
            {t.wordmark}
          </Link>
          <nav className={styles.nav}>
            {showResearch && (
              <Link href="/research" className={styles.navLink} aria-current={current('research')}>
                {messagesFor(locale).research.nav}
                <LinkPending />
              </Link>
            )}
            <Link href="/submit" className={styles.navLink} aria-current={current('submit')}>
              {t.navSubmit}
              <LinkPending />
            </Link>
          </nav>
          {/* Offers the other language, written in that language, so the
              whole control — visible word and accessible name — carries
              the target language's lang attribute. */}
          <button
            type="button"
            className={styles.langToggle}
            lang={t.switchTo}
            aria-label={t.switchAriaLabel}
            onClick={() => setLocale(t.switchTo)}
          >
            {t.switchLabel}
          </button>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className={styles.main}>
        {children}
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          {/* The official name as a quiet sign-off, in the current
              language only. Plain text, not a second link home. */}
          <p className={styles.footerName}>{t.wordmark}</p>
          <p className={styles.footerLead}>{t.footerLead}</p>
          {/* Label and value share one <span> so they flow as a single line
              of text inside the inline-flex link; as two flex items the
              space between them collapsed and the address broke mid-way. */}
          <ul className={styles.contactList}>
            <li>
              <a href={`mailto:${CONTACT_EMAIL}`} className={styles.contactLink}>
                <span>
                  {t.emailLabel} <bdi dir="ltr">{CONTACT_EMAIL}</bdi>
                </span>
              </a>
            </li>
            <li>
              <a href={`https://wa.me/${CONTACT_PHONE.slice(1)}`} className={styles.contactLink}>
                <span>
                  {t.whatsappLabel} <bdi dir="ltr">{CONTACT_PHONE}</bdi>
                </span>
              </a>
            </li>
          </ul>
          <p className={styles.footerLinks}>
            <Link href="/about" className={styles.contactLink}>{ABOUT_MESSAGES[locale].footerLink}</Link>
            <Link href="/departments" className={styles.contactLink}>{DEPARTMENTS_MESSAGES[locale].footerLink}</Link>
          </p>
        </div>
      </footer>
    </>
  )
}
