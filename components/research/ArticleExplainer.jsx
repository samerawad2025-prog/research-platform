'use client'

// The plain-language article and the abstract it was written from share one
// place: the reader switches between them without leaving where they are.
// Layout and reading counts follow docs/article-identity.md.

import { useEffect, useMemo, useRef, useState } from 'react'
import { KNOWLEDGE_MESSAGES } from '../../lib/i18nKnowledge'
import { readingMinutes, readingSeconds } from '../../lib/public/articleFormat'
import ArticleBody from './ArticleBody'
import ArticleClosing from './ArticleClosing'
import ArticleFeedback from './ArticleFeedback'
import ArticlePhoto from './ArticlePhoto'
import { sendArticleMetric } from './articleMetrics'
import { articleFonts } from './articleFonts'
import k from './knowledge.module.css'
import s from './article.module.css'

// Counts how far this article is read. "Finished" needs the end on screen and
// at least 40% of the expected reading time spent on it, so a quick scroll to
// the bottom does not count.
function useReading({ box, target, plain, expected }) {
  const spent = useRef(0)
  useEffect(() => {
    const node = box.current
    if (!node || !plain) return
    const bar = node.closest('section')?.querySelector('[data-progress]')
    let frame = 0, seenTimer = null, endReached = false
    const measure = () => {
      frame = 0
      const rect = node.getBoundingClientRect()
      const read = Math.min(1, Math.max(0, (window.innerHeight - rect.top) / Math.max(1, rect.height)))
      const onScreen = rect.top < window.innerHeight * 0.75 && rect.bottom > window.innerHeight * 0.25
      if (bar) {
        bar.hidden = !onScreen
        bar.style.setProperty('--read', read.toFixed(3))
      }
      if (onScreen && !seenTimer) seenTimer = setTimeout(() => target && sendArticleMetric(target, 'seen'), 3000)
      if (!onScreen && seenTimer) { clearTimeout(seenTimer); seenTimer = null }
      if (target && onScreen && read >= 0.5 && spent.current >= 3) sendArticleMetric(target, 'half')
      if (rect.bottom <= window.innerHeight + 40 && rect.bottom > 0) endReached = true
      return onScreen
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure) }
    const clock = setInterval(() => {
      if (document.visibilityState !== 'visible') return
      if (!measure()) return
      spent.current += 1
      if (target && endReached && spent.current >= Math.max(10, expected * 0.4)) sendArticleMetric(target, 'completed')
    }, 1000)
    measure()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      clearInterval(clock); clearTimeout(seenTimer); cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule)
      if (bar) bar.hidden = true
    }
  }, [box, target, plain, expected])
}

// `article` is the published version. `counting` is the count target
// ({ publicId, version, language }) or null when counts are not collected.
export default function ArticleExplainer({ article, study, locale, publicId, abstracts, fulltext, counting = null, next = null }) {
  const t = KNOWLEDGE_MESSAGES[locale]
  const [view, setView] = useState('plain')
  const ar = locale === 'ar'
  const sourceLang = ar ? (abstracts?.ar ? 'ar' : 'en') : (abstracts?.en ? 'en' : 'ar')
  const abstract = abstracts?.[sourceLang]
  const showAbstract = view === 'abstract' && !!abstract
  const body = (ar ? article.body_ar : article.body_en) || ''
  const headline = ar ? article.headline_ar : article.headline
  const box = useRef(null)
  const publicKey = counting?.publicId, version = counting?.version
  const target = useMemo(() => (publicKey ? { publicId: publicKey, version, language: ar ? 'ar' : 'en' } : null), [publicKey, version, ar])
  useReading({ box, target, plain: !showAbstract, expected: readingSeconds(body, locale) })
  const track = (metric) => target && sendArticleMetric(target, metric)
  function clicks(e) {
    const metric = e.target.closest?.('[data-track]')?.dataset.track
    if (metric) track(metric)
  }
  return <section className={`${k.panel} ${s.article} ${articleFonts}`} aria-labelledby="explainer-label" id="explained" onClickCapture={clicks}>
    <div data-progress className={s.progress} aria-hidden="true" hidden><span /><span /></div>
    <div className={k.explainerHead}>
      <p id="explainer-label" className={k.label}>{t.article}</p>
      {abstract && <div className={k.views} role="group" aria-labelledby="explainer-label">
        <button type="button" className={k.view} aria-pressed={!showAbstract} onClick={() => setView('plain')}>{t.viewPlain}</button>
        <button type="button" className={k.view} aria-pressed={showAbstract} onClick={() => { setView('abstract'); track('abstract') }}>{t.source}</button>
      </div>}
    </div>
    {showAbstract
      ? <div key="abstract" className={k.swap} lang={sourceLang} dir={sourceLang === 'ar' ? 'rtl' : 'ltr'}><p className={k.prose}>{abstract}</p></div>
      : <div key="plain" className={k.swap} dir={ar ? 'rtl' : 'ltr'} lang={ar ? 'ar' : 'en'}>
        <ArticlePhoto t={t} study={study} locale={ar ? 'ar' : 'en'} />
        <div ref={box}>
          <p className={s.time}>{t.readingTime(readingMinutes(body, locale))}</p>
          <h2 className={s.headline} dir="auto">{headline}</h2>
          <ArticleBody t={t} body={body} evidence={article.evidence?.[ar ? 'ar' : 'en']} onQuote={() => track('quote')} />
        </div>
        <p className={`${k.hint} ${s.note}`}>{t.articleLabel}</p>
      </div>}
    <ArticleClosing publicId={publicId} locale={locale} fulltext={fulltext} />
    {!showAbstract && target && <ArticleFeedback key={`${target.version}:${target.language}`} t={t} article={target} />}
    {!showAbstract && next}
  </section>
}
