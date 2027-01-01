import Link from 'next/link'
import { KNOWLEDGE_MESSAGES } from '../../lib/i18nKnowledge'
import { messagesFor } from '../../lib/i18n'
import { fileSize } from './format'
import s from './knowledge.module.css'

// Platform-owned links and invitation stay separate from sourced research claims.
// `fulltext` is the public record's file: an object when one is published, null
// when there is none, and undefined where it is not known (the admin preview).
export default function ArticleClosing({publicId,locale,fulltext}) {
  if (!/^[a-z0-9]{12}$/.test(publicId || '')) return null
  const t=KNOWLEDGE_MESSAGES[locale]
  return <footer className={s.articleClosing} dir={locale==='ar'?'rtl':'ltr'}>
    <OriginalResearch publicId={publicId} locale={locale} fulltext={fulltext}/>
    <p>{t.contribute}</p>
    <Link className={s.button} href="/submit" data-track="submit">{t.submitResearch}</Link>
  </footer>
}

// On the study page the original research is the file itself. A link back to the
// same page does nothing when tapped, so without a file there is no button.
function OriginalResearch({publicId,locale,fulltext}) {
  const t=KNOWLEDGE_MESSAGES[locale]
  if (fulltext===null) return null
  if (!fulltext) return <Link className={s.original} href={'/research/'+publicId} data-track="to_study">{t.originalResearch}</Link>
  const read=fulltext.format==='pdf'
  const size=fileSize(fulltext.size, messagesFor(locale).research.record)
  return <a className={s.original} data-track="to_study" href={'/research/'+publicId+'/file?mode='+(read?'read':'download')} {...(read?{target:'_blank',rel:'noopener'}:{})}>
    <span>{t.originalResearch}</span>
    <bdi className={s.fileMeta}>{[fulltext.format.toUpperCase(),size].filter(Boolean).join(' · ')}</bdi>
  </a>
}
