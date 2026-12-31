// "Use this data" (launch plan day 4): how to download, query and cite the
// public catalogue. Everything offered here comes from the same public
// catalogue function as /research.

import Link from 'next/link'
import { notFound } from 'next/navigation'
import { isPublicEnabled, siteOrigin } from '../../../lib/public/server'
import { loadCatalogue, pageLocale } from '../../../lib/public/pageData'
import { CSV_COLUMNS } from '../../../lib/public/exportCatalogue'
import { DATA_MESSAGES } from '../../../lib/i18nData'
import { siteOpenGraph } from '../../../lib/seo'
import s from '../../../components/research/research.module.css'
import d from '../../../components/research/data.module.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata() {
  if (!isPublicEnabled()) return {}
  const locale = await pageLocale()
  const t = DATA_MESSAGES[locale]
  const origin = siteOrigin()
  const url = origin ? `${origin}/research/data` : null
  return {
    title: t.title,
    description: t.intro,
    robots: origin ? { index: true, follow: true } : { index: false, follow: false },
    ...(url ? { alternates: { canonical: url }, openGraph: siteOpenGraph(locale, url) } : {}),
  }
}

export default async function DataPage() {
  if (!isPublicEnabled()) notFound()
  const locale = await pageLocale()
  const t = DATA_MESSAGES[locale]
  const r = await loadCatalogue({})
  const total = r.error ? null : Number(r.data?.total) || 0
  const origin = siteOrigin()
  const now = new Date()
  const date = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SD-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Khartoum' }).format(now)
  const apiExample = '/api/research?q=water&type=thesis'

  return (
    <div className={s.wrap}>
      <article className={s.article}>
        <h1 className={s.h1}>{t.title}</h1>
        <p className={d.lead}>{t.intro}</p>
        <p className={s.muted}>{total === null ? t.countUnavailable : t.count(total)}</p>

        <section aria-labelledby="data-download">
          <h2 id="data-download" className={s.h2}>{t.downloadTitle}</h2>
          <div className={s.actions}>
            {['csv', 'ris', 'bibtex'].map((f, i) => (
              <a key={f} className={i === 0 ? s.button : s.buttonSecondary} href={`/research/export?format=${f}`} download aria-label={t.downloadAs(t[f])}>{t[f]}</a>
            ))}
          </div>
          <dl className={d.formats}>
            {t.formats.map(([k, v]) => (<div key={k} className={d.format}><dt dir="ltr">{k}</dt><dd>{v}</dd></div>))}
          </dl>
          <p className={s.muted}>{t.filterTip} <Link className={s.link} href="/research">{t.browse}</Link></p>
        </section>

        <section aria-labelledby="data-contents">
          <h2 id="data-contents" className={s.h2}>{t.contentsTitle}</h2>
          <p>{t.columns}</p>
          <dl className={d.columns}>
            {CSV_COLUMNS.map((c) => (<div key={c} className={d.column}><dt dir="ltr"><code>{c}</code></dt><dd>{t.columnNotes[c]}</dd></div>))}
          </dl>
          <p>{t.notIncluded}</p>
          <p className={s.muted}>{t.current}</p>
        </section>

        <section aria-labelledby="data-api">
          <h2 id="data-api" className={s.h2}>{t.apiTitle}</h2>
          <p>{t.apiBody}</p>
          {/* A JSON response, not a page: an ordinary link. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <p className={d.code} dir="ltr"><a className={s.link} href={apiExample}><code>{`${origin || ''}${apiExample}`}</code></a></p>
          <p className={s.muted}>{t.apiParams}</p>
          {/* /oai answers only once a permanent site address is set, because
              its record identifiers name that address. */}
          {origin ? (
            <>
              <p>{t.oaiBody}</p>
              <p className={d.code} dir="ltr"><a className={s.link} href="/oai?verb=Identify"><code>{`${origin}/oai`}</code></a></p>
            </>
          ) : null}
        </section>

        <section aria-labelledby="data-ideas">
          <h2 id="data-ideas" className={s.h2}>{t.ideasTitle}</h2>
          <ul className={d.ideas}>{t.ideas.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>

        <section aria-labelledby="data-cite">
          <h2 id="data-cite" className={s.h2}>{t.citeTitle}</h2>
          <p className={d.cite} dir="auto">{t.citeText(now.getUTCFullYear(), date, `${origin || ''}/research/data`)}</p>
        </section>

        <section aria-labelledby="data-reuse">
          <h2 id="data-reuse" className={s.h2}>{t.reuseTitle}</h2>
          <p>{t.reuse}</p>
          <p><a className={s.link} href={`https://creativecommons.org/publicdomain/zero/1.0/${locale === 'ar' ? 'deed.ar' : ''}`} rel="license noreferrer" target="_blank">{t.licenceLink}</a></p>
          <p className={s.muted}>{t.notEndorsed}</p>
        </section>
      </article>
    </div>
  )
}
