'use client'

import { ViewTransition } from 'react'
import Link from 'next/link'
import LinkPending from './ui/LinkPending'
import Confluence from './Confluence'
import WhyShowcase from './WhyShowcase'
import CardArt from './research/CardArt'
import { studyPhotoFor } from '../lib/public/studyPhotos'
import { useLocale } from './LocaleProvider'
import { dirFor, messagesFor } from '../lib/i18n'
import { LANDING_MESSAGES } from '../lib/i18nLanding'
import { authorsLine } from '../lib/public/shareCard'
import { titles, named } from './research/format'
import styles from './Landing.module.css'

export default function Landing({ publicEnabled = false, stats = null, siteUrl = null, year, whyPlayed = false }) {
  const { locale } = useLocale()
  const t = messagesFor(locale).landing
  const w = LANDING_MESSAGES[locale]
  const num = (n) => new Intl.NumberFormat(locale === 'ar' ? 'ar-SD-u-nu-latn' : 'en-GB').format(n)
  // Live counts are shown only when the public site is on and they could
  // be read; never a placeholder or an old number.
  const facts = publicEnabled && stats && stats.studies > 0 ? [
    [num(stats.studies), w.stats.studies(stats.studies)],
    stats.researchers > 0 && [num(stats.researchers), w.stats.researchers(stats.researchers)],
    stats.fullText > 0 && [num(stats.fullText), w.stats.fullText(stats.fullText)],
    stats.yearFrom && [stats.yearFrom === stats.yearTo ? String(stats.yearFrom) : <bdi dir="ltr" className={styles.range}>{`${stats.yearFrom}–${stats.yearTo}`}</bdi>, w.stats.years(stats.yearFrom === stats.yearTo)],
  ].filter(Boolean) : []
  const latest = facts.length > 0 && Array.isArray(stats.latest) ? stats.latest : []
  const pub = messagesFor(locale).research.catalogue
  const photos = latest.map(studyPhotoFor).filter(Boolean)

  // Sets its own lang/dir to opt out of the temporary English/LTR
  // boundary in SiteShell — this page is fully translated.
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
    <div className={styles.page} lang={locale} dir={dirFor(locale)} data-vt-page="">
      <section className={styles.hero}>
        <Confluence className={styles.confluence} flow />
        <div className={styles.heroContent}>
        <h1 className={styles.title}>{t.title}</h1>
        <p className={styles.lead}>{publicEnabled ? w.leadPublic : t.lead}</p>
        <div className={styles.heroActions}>
        {publicEnabled && <Link href="/research" className={styles.heroCta}>{messagesFor(locale).research.nav}<LinkPending /></Link>}
        <Link href="/submit" className={styles.secondary}>
          {t.cta}
          <LinkPending />
        </Link>
        </div>
        </div>
      </section>

      {facts.length > 0 && (
        <section className={styles.statsBand} aria-labelledby="home-stats">
          <h2 id="home-stats" className={styles.statsHeading}>{w.statsHeading}</h2>
          <dl className={styles.stats}>
            {facts.map(([value, label]) => (
              <div key={label} className={styles.stat}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
          <p className={styles.statsNote}>{w.statsNote}</p>
        </section>
      )}

      {latest.length > 0 && (
        <section className={styles.latestBand} aria-labelledby="home-latest">
          <h2 id="home-latest" className={styles.sectionHeading}>{w.latestHeading}</h2>
          <ul className={styles.latest}>
            {latest.map((r) => {
              const { main } = titles(r, locale)
              const meta = [r.document_type && pub.types[r.document_type], r.year].filter(Boolean).join(' · ')
              const where = named(r.unit, locale) || named(r.institution, locale)
              return (
                <li key={r.public_id} className={styles.latestItem}>
                  <CardArt study={r} className={styles.latestArt} />
                  {meta && <p className={styles.latestMeta}>{meta}</p>}
                  {/* Only three: fetched once on screen, so a tap opens at once. */}
                  <h3 className={styles.latestTitle} lang={main?.lang} dir="auto"><Link href={`/research/${r.public_id}`} prefetch={true}>{main?.text}<LinkPending /></Link></h3>
                  {r.authors.length > 0 && <p className={styles.latestAuthors} dir={dirFor(locale)}>{authorsLine(r.authors, locale)}</p>}
                  {where && <p className={styles.latestWhere} dir="auto"><bdi>{where}</bdi></p>}
                  <p className={styles.latestBadge}>{r.fulltext ? pub.fullText : pub.recordOnly}</p>
                </li>
              )
            })}
          </ul>
          <p className={styles.latestMore}><Link href="/research" className={styles.textLink}>{w.latestAll(stats.studies)}</Link></p>
          {photos.length > 0 && (
            <p className={styles.latestCredits}>
              {w.pictureNote}
              {photos.map((p, i) => (
                <span key={p.file}>
                  {i > 0 ? ' · ' : ' '}
                  <a href={p.source} rel="noopener noreferrer"><bdi>{p.credit[locale]}</bdi></a>
                </span>
              ))}
            </p>
          )}
        </section>
      )}

      <section className={styles.section} aria-labelledby="home-why">
        <h2 id="home-why" className={styles.sectionHeading}>{w.whyHeading}</h2>
        <p className={styles.sectionText}>{w.whyLead}</p>
        <WhyShowcase locale={locale} label={w.whyHeading} reasons={w.reasons} words={w.demo} siteUrl={siteUrl} year={year} played={whyPlayed} />
        <div className={styles.whyActions}>
          <Link href="/submit" className={styles.cta}>{w.submit}</Link>
          {publicEnabled && <Link href="/research" className={styles.textLink}>{w.browse}</Link>}
        </div>
        <p className={styles.note}>{w.whoCan}</p>
        <details className={styles.permission}>
          <summary>{w.permission}</summary>
          <p>{w.permissionMore}</p>
        </details>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionHeading}>{t.howHeading}</h2>
        <ol className={styles.steps} role="list">
          {[...t.steps, ...(publicEnabled ? w.afterConfirm : [])].map((step) => (
            <li key={step.heading} className={styles.step}>
              <h3 className={styles.stepHeading}>{step.heading}</h3>
              <p className={styles.stepText}>{step.text}</p>
            </li>
          ))}
        </ol>
        <p className={styles.departments}>
          {w.departmentsLead} <Link href="/departments" className={styles.textLink}>{w.departmentsLink}</Link>
        </p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionHeading}>{t.whatHeading}</h2>
        <p className={styles.sectionText}>{t.whatText}</p>
        <dl className={styles.facts}>
          <div className={styles.fact}>
            <dt>{t.formatsLabel}</dt>
            <dd>{t.formatsValue}</dd>
          </div>
          <div className={styles.fact}>
            <dt>{t.sizeLabel}</dt>
            <dd>{t.sizeValue}</dd>
          </div>
        </dl>
      </section>
    </div>
    </ViewTransition>
  )
}
