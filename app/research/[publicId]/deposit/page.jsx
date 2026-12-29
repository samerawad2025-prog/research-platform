// A printable deposit record for one public research record (launch plan
// day 3): what an author can print, save as PDF or attach to an
// application to show that the work is deposited and public here. Made
// only from the allowlisted public fields, through the same public_record()
// read as the research page, so anything not public right now is the same
// neutral not-found. It records a deposit on this platform; the wording on
// the page says plainly that it is not a credential.

import { notFound } from 'next/navigation'
import { isPublicEnabled, recordUrl } from '../../../../lib/public/server'
import { loadRecord, pageLocale } from '../../../../lib/public/pageData'
import { citationText } from '../../../../lib/public/citation'
import { qrPath } from '../../../../lib/public/qr'
import { messagesFor } from '../../../../lib/i18n'
import { titles, named } from '../../../../components/research/format'
import PrintButton from '../../../../components/research/PrintButton'
import s from '../../../../components/research/deposit.module.css'

export const dynamic = 'force-dynamic'

// Dates in Khartoum time, with Western digits in both languages, like the
// rest of the public pages.
function dateText(iso, locale) {
  const d = iso ? new Date(iso) : null
  if (!d || Number.isNaN(d.getTime())) return null
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SD-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Khartoum' }).format(d)
}

export async function generateMetadata({ params }) {
  if (!isPublicEnabled()) return {}
  const { publicId } = await params
  const r = await loadRecord(publicId)
  const locale = await pageLocale()
  const t = messagesFor(locale).research.record
  if (r.error || !r.data) return { title: t.unavailableTitle, robots: { index: false, follow: false } }
  const { main } = titles(r.data, locale)
  // The research page is the one to index; this is a printable copy of it. The
  // title is also the file name of a saved PDF, so the site name is not added.
  return { title: { absolute: t.deposit.pageTitle(main?.text || '') }, robots: { index: false, follow: true } }
}

export default async function DepositPage({ params }) {
  if (!isPublicEnabled()) notFound()
  const { publicId } = await params
  const r = await loadRecord(publicId)
  if (r.error) throw new Error('public record unavailable')
  if (!r.data) notFound()
  const rec = r.data
  const locale = await pageLocale()
  const all = messagesFor(locale).research
  const t = all.record.deposit
  const url = recordUrl(rec.public_id)
  const qr = url ? qrPath(url) : null
  const { main, other } = titles(rec, locale)
  const approved = dateText(rec.approved_at, locale)
  const work = [rec.document_type && all.catalogue.types[rec.document_type], rec.degree_type].filter(Boolean).join(' · ')
  const rows = [
    [t.authors, rec.authors.length ? <ul className={s.names}>{rec.authors.map((a, i) => <li key={i}><bdi>{a.name}</bdi></li>)}</ul> : null],
    [t.supervisor, rec.supervisor_name],
    [t.work, work],
    [t.unit, named(rec.unit, locale)],
    [t.institution, named(rec.institution, locale)],
    [t.year, rec.year],
  ].filter(([, v]) => v)

  return (
    <div className={s.wrap} data-print-root>
      <div className={s.toolbar}>
        <a className={s.back} href={`/research/${rec.public_id}`}>{t.back}</a>
        <PrintButton className={s.print} label={t.print} />
        <p className={s.hint}>{t.printHint}</p>
      </div>

      <article className={s.sheet} aria-labelledby="deposit-h">
        <header className={s.head}>
          <p className={s.platform}>{messagesFor(locale).shell.wordmark}</p>
          <h1 id="deposit-h" className={s.h1}>{t.heading}</h1>
          <p className={s.statement}>{approved ? t.statement(approved) : t.statementNoDate}</p>
        </header>

        <section className={s.work}>
          <h2 className={s.label}>{t.title}</h2>
          <p className={s.title} lang={main?.lang} dir="auto">{main?.text}</p>
          {other && <p className={s.altTitle} lang={other.lang} dir="auto">{other.text}</p>}
          <dl className={s.dl}>
            {rows.map(([k, v]) => (<div key={k} className={s.row}><dt>{k}</dt><dd>{typeof v === 'string' || typeof v === 'number' ? <bdi>{v}</bdi> : v}</dd></div>))}
          </dl>
        </section>

        <section className={s.verify}>
          {qr ? (
            <>
              <svg className={s.qr} viewBox={`0 0 ${qr.size} ${qr.size}`} role="img" aria-label={t.qr} shapeRendering="crispEdges">
                <rect width={qr.size} height={qr.size} fill="#fff" />
                <path d={qr.d} fill="#000" />
              </svg>
              <div>
                <h2 className={s.label}>{t.address}</h2>
                <p className={s.url} dir="ltr">{url}</p>
                <p className={s.small}>{t.verify}</p>
              </div>
            </>
          ) : <p className={s.small}>{t.noUrl}</p>}
        </section>

        <section>
          <h2 className={s.label}>{t.citation}</h2>
          <p className={s.citation} dir="auto">{citationText(rec, url)}</p>
        </section>

        <footer className={s.foot}>
          <p>{t.notCredential}</p>
          <p>{t.printed(dateText(new Date().toISOString(), locale))}</p>
        </footer>
      </article>
    </div>
  )
}
