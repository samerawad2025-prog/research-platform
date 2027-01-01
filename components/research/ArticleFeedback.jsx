'use client'

// "Was this clear?" Answers are totals only (lib/public/articleStats.js);
// they guide how the next articles are written.

import { useState } from 'react'
import { sendArticleMetric } from './articleMetrics'
import s from './article.module.css'

export default function ArticleFeedback({ t, article }) {
  const [answer, setAnswer] = useState(null)
  const [reason, setReason] = useState(null)
  const [state, setState] = useState(null) // 'saving' | 'saved' | 'failed'
  async function save(metric, apply) {
    setState('saving'); apply()
    setState(await sendArticleMetric(article, metric) ? 'saved' : 'failed')
  }
  const answers = [['clear_yes', t.clearYes], ['clear_mostly', t.clearMostly], ['clear_no', t.clearNo]]
  const reasons = [['why_words', t.whyWords], ['why_long', t.whyLong], ['why_finding', t.whyFinding], ['why_detail', t.whyDetail]]
  const failed = state === 'failed'
  return <div className={s.feedback}>
    <p id="clear-q" className={s.question}>{t.clearQuestion}</p>
    <div className={s.answers} role="group" aria-labelledby="clear-q">
      {answers.map(([metric, label]) => <button type="button" key={metric} className={s.answer} aria-pressed={answer === metric}
        disabled={state === 'saving' || (!!answer && !failed)} onClick={() => save(metric, () => setAnswer(metric))}>{label}</button>)}
    </div>
    {answer && answer !== 'clear_yes' && !failed && <>
      <p id="why-q" className={s.question}>{t.whyQuestion}</p>
      <div className={s.reasons} role="group" aria-labelledby="why-q">
        {reasons.map(([metric, label]) => <button type="button" key={metric} className={s.answer} aria-pressed={reason === metric}
          disabled={state === 'saving' || !!reason} onClick={() => save(metric, () => setReason(metric))}>{label}</button>)}
      </div>
    </>}
    <p role="status" className={failed ? s.feedbackError : s.feedbackNote}>
      {state === 'saved' ? t.clearThanks : failed ? t.clearFailed : state === 'saving' ? t.working : t.clearPrivacy}
    </p>
    {failed && <button type="button" className={s.answer} onClick={() => { setAnswer(null); setReason(null); setState(null) }}>{t.askRetry}</button>}
  </div>
}
