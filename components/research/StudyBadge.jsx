'use client'
// The A/B (أ/ب) marker that follows each study across the comparison: the
// header, the table, the AI answers and the selection tray. Decorative: the
// study is always named in text beside it.
import {useLocale} from '../LocaleProvider'
import {COMPARISON_MESSAGES} from '../../lib/i18nComparison'
import c from './comparison.module.css'
export default function StudyBadge({index}){
  const {locale}=useLocale()
  return <span className={c.badge} data-study={index} aria-hidden="true">{COMPARISON_MESSAGES[locale].studyLabels[index]}</span>
}
