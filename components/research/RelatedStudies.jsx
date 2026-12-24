'use client'
// Other public studies sharing distinctive words with this one (no AI).
import Link from 'next/link'
import { useLocale } from '../LocaleProvider'
import { RELATED_MESSAGES } from '../../lib/i18nRelated'
import { titles } from './format'
import { nameSeparator } from '../../lib/public/shareCard'
import s from './knowledge.module.css'

export default function RelatedStudies({ items, unavailable }) {
  const { locale } = useLocale(), t = RELATED_MESSAGES[locale]
  if (unavailable || !Array.isArray(items)) return null
  return <section className={s.panel} aria-labelledby="related-heading">
    <h2 id="related-heading">{t.heading}</h2>
    {items.length ? <>
      <p>{t.lead}</p>
      <ul className={s.related}>
        {items.map((r) => {
          const { main } = titles({ title: r.title, title_ar: r.titleAr }, locale)
          return <li key={r.publicId}>
            <Link href={`/research/${r.publicId}`} lang={main?.lang} dir="auto">{main?.text}</Link>
            {(r.authors.length > 0 || r.year) && <p className={s.hint}>
              {r.authors.length > 0 && <>{t.by} {r.authors.map((a, i) => <span key={i}>{i ? nameSeparator(r.authors) : ''}<bdi>{a}</bdi></span>)}{r.moreAuthors ? ` ${t.more(r.moreAuthors)}` : ''}</>}
              {r.authors.length > 0 && r.year ? ' · ' : ''}{r.year || ''}
            </p>}
            <p className={s.sharedWords}><span>{t.shared}:</span> {r.shared.map((w) => <bdi key={w} className={s.word}>{w}</bdi>)}</p>
          </li>
        })}
      </ul>
      <p className={s.hint}>{t.note}</p>
    </> : <p>{t.empty}</p>}
    <p className={s.relatedLinks}><Link href="/submit">{t.invite}</Link><Link href="/research">{t.browse}</Link></p>
  </section>
}
