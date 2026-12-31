'use client'

// Phase 4 M2: the platform's part of the weekly pilot scorecard
// (docs/pilot-kit.md). Administrators only; the server refuses anyone else.
// Counts only. Measures the platform cannot observe are named, not guessed.

import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../../lib/admin/adminClient'
import { useAdmin, errorText } from './AdminProvider'
import { ActionButton, Skeleton } from './ui'
import s from './admin.module.css'
import f from './feedback.module.css'

const REVIEW = ['pending', 'needs_changes', 'reviewed', 'approved', 'declined', 'withdrawn']
const EXTRACTION = ['completed', 'partial', 'failed', 'pending', 'processing']
const EVENTS = ['page_view', 'document_open', 'document_download', 'citation_export']

function Rows({ rows }) {
  return (
    <dl className={s.dl}>
      {rows.map(([k, v]) => (<div key={k} style={{ display: 'contents' }}><dt>{k}</dt><dd>{v}</dd></div>))}
    </dl>
  )
}

export function scorecardText(c, t, fmtDate) {
  const sc = t.scorecard
  const n = (x) => String(x)
  const reasons = Object.entries(c.processing.failure_codes)
  const lines = [
    `${sc.heading} · ${sc.snapshot(fmtDate(c.snapshot_at))}`,
    c.since ? sc.cohortSince(c.since) : sc.cohortAll,
    c.truncated ? sc.truncated : null,
    '',
    `${sc.submissions}: ${sc.completion(c.submissions.confirmed, c.submissions.started)}`,
    `${sc.review}: ` + REVIEW.map((k) => `${t.status[k]} ${n(c.review[k])}`).join(sc.sep),
    `${sc.backlog}: ${sc.awaiting} ${n(c.backlog.awaiting_decision)}${sc.group}${sc.oldest} ${sc.days(c.backlog.oldest_waiting_days)}${sc.group}${sc.needsChanges} ${n(c.backlog.needs_changes)}`,
    `${sc.processing}: ` + EXTRACTION.map((k) => `${sc.extraction[k]} ${n(c.processing.extraction[k])}`).join(sc.sep) + `${sc.group}${sc.manual} ${n(c.processing.manual_entries)}`,
    `${sc.reasons}: ` + (reasons.length ? reasons.map(([k, v]) => `${sc.failure[k] || k} ${n(v)}`).join(sc.sep) : sc.noReasons),
    `${sc.readerPermission}: ` + [[sc.granted, c.reader_permission.granted], [sc.notGranted, c.reader_permission.not_granted], [sc.noChoice, c.reader_permission.no_choice]].map(([k, v]) => `${k} ${n(v)}`).join(sc.sep),
    `${sc.activity}: ` + EVENTS.map((k) => `${sc.events[k]} ${n(c.activity[k])}`).join(sc.sep),
    sc.activityNote,
    `${sc.manualMeasures}: ${sc.manualList}`,
  ]
  return lines.filter((l) => l !== null).join('\n')
}

export default function AdminScorecard() {
  const { t, locale } = useAdmin()
  const sc = t.scorecard
  const [draft, setDraft] = useState('')
  // A new object on every Apply, so pressing it always reads again.
  const [query, setQuery] = useState({ since: '' })
  const [res, setRes] = useState(null)
  const [loading, setLoading] = useState(true)
  const [copy, setCopy] = useState(null)

  const latest = useRef(0)

  const load = useCallback(async () => {
    const turn = ++latest.current
    setLoading(true)
    setCopy(null)
    const next = await api('GET', query.since ? `scorecard?${new URLSearchParams({ since: query.since })}` : 'scorecard')
    if (turn !== latest.current) return
    setRes(next)
    setLoading(false)
  }, [query])
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the server on mount
  useEffect(() => { load() }, [load])

  const fmtDate = (d) => new Date(d).toLocaleString(locale === 'ar' ? 'ar-SD-u-nu-latn' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })
  const c = res?.ok ? res.data : null
  const text = c ? scorecardText(c, t, fmtDate) : ''

  async function copyText() {
    try {
      await navigator.clipboard.writeText(text)
      setCopy('ok')
    } catch {
      setCopy('failed')
    }
  }

  return (
    <div>
      <h1 className={s.h1}>{sc.heading}</h1>
      <p className={s.lead}>{sc.intro}</p>
      <form className={s.section} onSubmit={(e) => { e.preventDefault(); setQuery({ since: draft }) }}>
        <div className={s.filters}>
          <label className={s.field}><span>{sc.since}</span>
            <input type="date" value={draft} onChange={(e) => setDraft(e.target.value)} aria-describedby="scorecard-since-hint" />
          </label>
        </div>
        <p id="scorecard-since-hint" className={s.muted}>{sc.sinceHint}</p>
        <div className={s.row}><ActionButton type="submit" className={s.primary} pending={loading && !!res} pendingLabel={sc.apply}>{sc.apply}</ActionButton></div>
      </form>

      <div aria-live="polite">
        {res && !res.ok && !loading && <p role="alert" className={s.error}>{errorText(t, res)} <button type="button" className={s.link} onClick={load}>{t.retry}</button></p>}
      </div>
      {loading && !c && <Skeleton label={t.loading} rows={3} />}

      {c && (
        <div className={loading ? f.stale : undefined} aria-busy={loading || undefined}>
          <p className={s.muted}>{c.since ? sc.cohortSince(c.since) : sc.cohortAll} · {sc.snapshot(fmtDate(c.snapshot_at))}</p>
          {c.truncated && <p className={s.banner} role="note">{sc.truncated}</p>}

          <section className={s.section} aria-labelledby="sc-sub">
            <h2 id="sc-sub" className={s.h}>{sc.submissions}</h2>
            <p className={s.statusLine}>{sc.completion(c.submissions.confirmed, c.submissions.started)}</p>
            <Rows rows={[[sc.started, c.submissions.started], [sc.confirmed, c.submissions.confirmed], [sc.notConfirmed, c.submissions.not_confirmed]]} />
          </section>

          <section className={s.section} aria-labelledby="sc-backlog">
            <h2 id="sc-backlog" className={s.h}>{sc.backlog}</h2>
            <Rows rows={[[sc.awaiting, c.backlog.awaiting_decision], [sc.oldest, sc.days(c.backlog.oldest_waiting_days)], [sc.needsChanges, c.backlog.needs_changes]]} />
          </section>

          <section className={s.section} aria-labelledby="sc-review">
            <h2 id="sc-review" className={s.h}>{sc.review}</h2>
            <Rows rows={REVIEW.map((k) => [t.status[k], c.review[k]])} />
          </section>

          <section className={s.section} aria-labelledby="sc-proc">
            <h2 id="sc-proc" className={s.h}>{sc.processing}</h2>
            <Rows rows={[...EXTRACTION.map((k) => [sc.extraction[k], c.processing.extraction[k]]), [sc.manual, c.processing.manual_entries]]} />
            <h3 className={`${s.h} ${s.scoreSub}`}>{sc.reasons}</h3>
            {Object.keys(c.processing.failure_codes).length === 0
              ? <p className={s.muted}>{sc.noReasons}</p>
              : <Rows rows={Object.entries(c.processing.failure_codes).map(([k, v]) => [sc.failure[k] || k, v])} />}
          </section>

          <section className={s.section} aria-labelledby="sc-reader">
            <h2 id="sc-reader" className={s.h}>{sc.readerPermission}</h2>
            <Rows rows={[[sc.granted, c.reader_permission.granted], [sc.notGranted, c.reader_permission.not_granted], [sc.noChoice, c.reader_permission.no_choice]]} />
          </section>

          <section className={s.section} aria-labelledby="sc-activity">
            <h2 id="sc-activity" className={s.h}>{sc.activity}</h2>
            <p className={s.muted}>{sc.activityNote}</p>
            <Rows rows={EVENTS.map((k) => [sc.events[k], c.activity[k]])} />
          </section>

          <section className={s.section} aria-labelledby="sc-manual">
            <h2 id="sc-manual" className={s.h}>{sc.manualMeasures}</h2>
            <p>{sc.manualList}</p>
          </section>

          <section className={s.section} aria-labelledby="sc-text">
            <h2 id="sc-text" className={s.h}>{sc.textHeading}</h2>
            <div className={s.row}>
              <button className={s.secondary} type="button" onClick={copyText}>{sc.copy}</button>
              <span role="status" className={copy === 'failed' ? s.error : s.muted}>{copy === 'ok' ? sc.copied : copy === 'failed' ? sc.copyFailed : ''}</span>
            </div>
            {/* Scrolls on its own, so it can be reached by keyboard. */}
            <div className={s.legal} tabIndex={0} role="group" aria-labelledby="sc-text"><pre>{text}</pre></div>
          </section>
        </div>
      )}
    </div>
  )
}
