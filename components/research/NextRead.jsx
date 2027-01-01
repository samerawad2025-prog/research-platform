'use client'

import Link from 'next/link'
import { useLocale } from '../LocaleProvider'
import { KNOWLEDGE_MESSAGES } from '../../lib/i18nKnowledge'
import s from './article.module.css'

export default function NextRead({ item }) {
  const { locale } = useLocale()
  const t = KNOWLEDGE_MESSAGES[locale]
  const title = locale === 'ar' ? item.titleAr || item.title : item.title || item.titleAr
  if (!title) return null
  return <nav className={s.next} aria-label={t.nextLabel}>
    <p className={s.nextLabel}>{t.nextLabel}</p>
    <Link className={s.nextLink} href={`/research/${item.publicId}`} data-track="next">
      <span dir="auto">{title}</span>
      {item.year && <span className={s.nextMeta}>{item.year}</span>}
    </Link>
    <Link className={s.nextMeta} href="/research" data-track="next">{t.moreResearch}</Link>
  </nav>
}
