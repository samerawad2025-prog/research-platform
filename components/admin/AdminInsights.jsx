'use client'

// Reader feedback on published articles (lib/admin/articleInsights.js):
// how far readers get, whether it was clear, and what to change. Totals only.
// Administrators only; the server refuses anyone else.

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { api } from '../../lib/admin/adminClient'
import { useAdmin, errorText } from './AdminProvider'
import { Skeleton } from './ui'
import s from './admin.module.css'
import c from './insights.module.css'

const STEPS = ['half', 'finished', 'onward', 'clear']
const STATUS_CLASS = { weak: 'chipWarn', strong: 'chipOk', unclear: 'chip', collecting: 'chip' }
const percent = (x) => `${Math.round(x * 100)}%`
// A chance is never shown as certain: the ends read as under 1% or over 99%.
const chance = (x) => (x < 0.01 ? '<1%' : x > 0.99 ? '>99%' : percent(x))

function Step({ t, name, step }) {
  const collecting = step.status === 'collecting'
  return <li className={c.step}>
    <div className={c.stepHead}>
      <span>{t.steps[name]}</span>
      <span className={`${s.chip} ${s[STATUS_CLASS[step.status]]}`}>{t.status[step.status]}</span>
    </div>
    {collecting
      ? <p className={c.detail}>{t.collecting(step.n, step.needed, name === 'clear')}</p>
      : <>
        {/* The band is the 80% range, the dot the estimate, the line the target. */}
        <div className={c.meter} aria-hidden="true" dir="ltr">
          <span className={c.range} style={{ insetInlineStart: percent(step.low), inlineSize: percent(step.high - step.low) }} />
          <span className={c.target} style={{ insetInlineStart: percent(step.target) }} />
          <span className={c.point} style={{ insetInlineStart: percent(step.rate) }} />
        </div>
        <p className={c.detail}>{t.detail(percent(step.rate), percent(step.low), percent(step.high), percent(step.target), step.k, step.n)}</p>
      </>}
  </li>
}

function Article({ t, a, locale }) {
  const headline = (locale === 'ar' ? a.headline_ar : a.headline) || a.headline
  return <section className={s.section} aria-labelledby={`a-${a.paper_id}`}>
    <h2 id={`a-${a.paper_id}`} className={c.headline} dir="auto">{headline}</h2>
    <p className={s.muted}>{t.totals(a.seen, a.completed, a.onward, a.answers)}</p>
    <ul className={c.steps}>{STEPS.map((name) => <Step key={name} t={t} name={name} step={a.steps[name]} />)}</ul>
    {a.advice.length > 0 && <>
      <h3 className={c.sub}>{t.adviceTitle}</h3>
      <ul className={c.advice}>{a.advice.map((id) => <li key={id}>{t.advice[id]}</li>)}</ul>
    </>}
    {a.compare && <p className={s.muted}>{t.compare[a.compare.verdict](a.version, a.compare.previous, a.compare.probability === undefined ? null : chance(a.compare.probability))}</p>}
    {a.sources.length > 0 && <>
      <h3 className={c.sub}>{t.sourcesTitle}</h3>
      <div className={s.tableWrap}><table className={s.table}>
        <thead><tr><th scope="col">{t.source}</th><th scope="col">{t.readers}</th><th scope="col">{t.finished}</th></tr></thead>
        <tbody>{a.sources.map((row) => <tr key={row.source}><th scope="row">{t.sources[row.source]}</th><td>{row.seen}</td><td>{row.completed}</td></tr>)}</tbody>
      </table></div>
      <p className={s.muted}>{t.languages(a.languages.en.seen, a.languages.ar.seen)}</p>
    </>}
    <p className={c.links}>
      {a.public_id && <Link href={`/research/${a.public_id}#explained`}>{t.view}</Link>}
      <Link href={`/admin/review/${a.paper_id}/article`}>{t.edit}</Link>
    </p>
  </section>
}

export default function AdminInsights() {
  const { t: admin, locale, me } = useAdmin()
  const t = admin.insights
  const [res, setRes] = useState(null)
  const latest = useRef(0)
  const load = useCallback(async () => {
    const turn = ++latest.current
    setRes(null)
    const next = await api('GET', 'article-insights')
    if (turn === latest.current) setRes(next)
  }, [])
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the server on mount
  useEffect(() => { load() }, [load])
  const data = res?.ok ? res.data : null

  if (me.role !== 'administrator') return <p className={s.error}>{admin.errors.forbidden}</p>
  return <div>
    <h1>{t.heading}</h1>
    <p className={s.muted}>{t.intro}</p>
    {!res && <Skeleton label={t.loading} rows={3} />}
    {res && !res.ok && <div className={s.section}>
      <p role="alert" className={s.error}>{errorText(admin, res)}</p>
      <button type="button" className={c.retry} onClick={load}>{t.retry}</button>
    </div>}
    {data && <>
      {data.truncated && <p role="status" className={s.error}>{t.truncated}</p>}
      {data.guidance.length > 0 && <section className={s.section} aria-labelledby="guidance">
        <h2 id="guidance" className={c.headline}>{t.guidanceTitle}</h2>
        <ul className={c.advice}>{data.guidance.map((id) => <li key={id}>{t.advice[id]}</li>)}</ul>
      </section>}
      {data.articles.length === 0
        ? <p className={s.section}>{t.empty}</p>
        : data.articles.map((a) => <Article key={a.paper_id} t={t} a={a} locale={locale} />)}
      <details className={s.section}><summary>{t.methodTitle}</summary>
        {t.method(data.rules.minReaders, data.rules.minAnswers).map((line) => <p key={line} className={s.muted}>{line}</p>)}
      </details>
    </>}
  </div>
}
