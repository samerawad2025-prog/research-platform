'use client'
// Limitations and further research the abstract itself states, quoted
// exactly and picked by wording (lib/public/researchDesign.js). No AI call.
import { useLocale } from '../LocaleProvider'
import { RELATED_MESSAGES } from '../../lib/i18nRelated'
import { designProfile, designFor } from '../../lib/public/researchDesign'
import s from './knowledge.module.css'

export default function LeavesOpen({ record }) {
  const { locale } = useLocale(), t = RELATED_MESSAGES[locale]
  const picked = designFor(designProfile(record), locale)
  const quotes = picked?.rows.limits || []
  if (!quotes.length) return null
  const lang = picked.field === 'abstract_ar' ? 'ar' : 'en'
  return <section className={s.panel} aria-labelledby="leaves-open-heading">
    <h2 id="leaves-open-heading">{t.leavesOpen}</h2>
    <p>{t.leavesLead}</p>
    <div className={s.claim}>
      {quotes.map((q, i) => <blockquote key={i} lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>{q.before ? '…' : ''}{q.text}{q.after ? '…' : ''}</blockquote>)}
    </div>
    <p className={s.hint}>{t.leavesNote}</p>
  </section>
}
