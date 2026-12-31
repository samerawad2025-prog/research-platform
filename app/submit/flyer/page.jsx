// The printable call for research: one A4 sheet, Arabic and English side
// by side, with a QR code of the submission page. For notice boards,
// department offices and WhatsApp groups (print, or "Save as PDF" and
// send). Static text (lib/i18nInvite.js); no database read, so it works
// whether or not public research pages are enabled. The QR code only ever
// encodes the public submission address, never a private link.

import { siteOrigin } from '../../../lib/public/server'
import { pageLocale } from '../../../lib/public/pageData'
import { sharePreview } from '../../../lib/seo'
import { qrPath } from '../../../lib/public/qr'
import { CONTACT_EMAIL, CONTACT_PHONE } from '../../../lib/i18n'
import { FLYER, INVITE_MESSAGES } from '../../../lib/i18nInvite'
import PrintButton from '../../../components/research/PrintButton'
import ShareCall from '../../../components/ShareCall'
import s from './flyer.module.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata() {
  const locale = await pageLocale()
  const t = INVITE_MESSAGES[locale]
  // A print copy of the invitation; /submit and /about are the pages to index.
  // Shared, it shows the submission picture under its own title.
  const share = siteOrigin() ? sharePreview(locale, `${siteOrigin()}/submit/flyer`, 'submit') : null
  return {
    title: t.pageTitle, description: t.intro, robots: { index: false, follow: true },
    ...(share ? { openGraph: { ...share.openGraph, title: t.pageTitle }, twitter: { ...share.twitter, title: t.pageTitle } } : {}),
  }
}

function Column({ lang }) {
  const f = FLYER[lang]
  const dir = lang === 'ar' ? 'rtl' : 'ltr'
  return (
    <section className={s.col} lang={lang} dir={dir} aria-labelledby={`flyer-${lang}`}>
      <p className={s.kicker}>{f.kicker}</p>
      <h2 id={`flyer-${lang}`} className={s.headline}>{f.headline}</h2>
      <p className={s.lead}>{f.lead}</p>
      <h3 className={s.label}>{f.stepsTitle}</h3>
      <ol className={s.steps}>{f.steps.map((x) => <li key={x}>{x}</li>)}</ol>
      <h3 className={s.label}>{f.whyTitle}</h3>
      <ul className={s.why}>{f.why.map((x) => <li key={x}>{x}</li>)}</ul>
    </section>
  )
}

export default async function FlyerPage() {
  const locale = await pageLocale()
  const t = INVITE_MESSAGES[locale]
  const origin = siteOrigin()
  const url = origin ? `${origin}/submit` : null
  const qr = url ? qrPath(url) : null

  return (
    <div className={s.wrap} data-print-root>
      <div className={s.toolbar}>
        <a className={s.back} href="/about">{t.back}</a>
        <h1 className={s.h1}>{t.heading}</h1>
        <p className={s.intro}>{t.intro}</p>
        <PrintButton className={s.print} label={t.print} />
        <p className={s.hint}>{t.printHint}</p>
        <ShareCall origin={origin} />
      </div>

      <article className={s.sheet} aria-label={`${FLYER.ar.kicker} · ${FLYER.en.kicker}`}>
        <header className={s.head} dir="rtl">
          <p className={s.platform} lang="ar" dir="rtl">{FLYER.ar.platform}</p>
          <p className={s.platform} lang="en" dir="ltr">{FLYER.en.platform}</p>
        </header>

        {/* Arabic on the right, English on the left, whatever the interface language. */}
        <div className={s.cols} dir="rtl">
          <Column lang="ar" />
          <Column lang="en" />
        </div>

        {qr && (
          <div className={s.scan}>
            <svg className={s.qr} viewBox={`0 0 ${qr.size} ${qr.size}`} role="img" aria-label={t.qr} shapeRendering="crispEdges">
              <rect width={qr.size} height={qr.size} fill="#fff" />
              <path d={qr.d} fill="#000" />
            </svg>
            <div className={s.scanText}>
              <p className={s.scanLabel} lang="ar" dir="rtl">{FLYER.ar.scan}</p>
              <p className={s.scanLabel} lang="en" dir="ltr">{FLYER.en.scan}</p>
              <p className={s.url} dir="ltr">{url}</p>
              <p className={s.contact} dir="ltr">
                <bdi>{CONTACT_EMAIL}</bdi> · WhatsApp <span lang="ar">واتساب</span> <bdi>{CONTACT_PHONE}</bdi>
              </p>
            </div>
          </div>
        )}

        <footer className={s.foot}>
          <p lang="ar" dir="rtl">{FLYER.ar.note}</p>
          <p lang="en" dir="ltr">{FLYER.en.note}</p>
        </footer>
      </article>
    </div>
  )
}
