'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { api } from '../../lib/admin/adminClient'
import { queueView, saveQueueView, readQueue, writeQueue } from '../../lib/admin/adminCache'
import { useAdmin, errorText } from './AdminProvider'
import { RecentlyDeleted } from './AdminDeletion'
import { ActionButton, Skeleton } from './ui'
import s from './admin.module.css'
import f from './feedback.module.css'

const PAGE = 25
const STATUSES = ['pending', 'needs_changes', 'reviewed', 'approved', 'declined', 'withdrawn']
const EMPTY = { status: '', institution: '', confirmed: '', q: '' }
// An archived submission is settled, not a problem: its chip stays neutral.
const statusChip = (status) => ({ approved: s.chipOk, declined: s.chipBad, withdrawn: '' }[status] ?? s.chipWarn)

export default function AdminQueue() {
  const { me, t, locale } = useAdmin()
  const q = t.queue
  // Coming back to the list keeps the filters and shows the last answer at
  // once; a fresh one is always fetched.
  const [draft, setDraft] = useState(() => queueView().draft)
  const [applied, setApplied] = useState(() => queueView().applied)
  const [offset, setOffset] = useState(() => queueView().offset)
  const [institutions, setInstitutions] = useState([])
  const [answer, setAnswer] = useState(null) // { key, data }
  const [failure, setFailure] = useState(null)
  const [loading, setLoading] = useState(true)
  const [pressed, setPressed] = useState('')
  const latest = useRef(0)
  const key = JSON.stringify([applied, offset])
  // On a phone the filters are folded away so the submissions come first.
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => { api('GET', 'institutions').then((r) => r.ok && setInstitutions(r.data)) }, [])

  const load = useCallback(async () => {
    const turn = ++latest.current
    setLoading(true); setFailure(null)
    const p = new URLSearchParams({ limit: String(PAGE), offset: String(offset) })
    for (const [k, v] of Object.entries(applied)) if (v) p.set(k, v)
    const res = await api('GET', `queue?${p}`)
    // A slower, older answer never replaces a newer one.
    if (turn !== latest.current) return
    if (res.ok) { writeQueue(key, res.data); setAnswer({ key, data: res.data }) } else setFailure(res)
    setLoading(false)
  }, [applied, offset, key])
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the server on mount
  useEffect(() => { load() }, [load])
  useEffect(() => { saveQueueView({ draft, applied, offset }) }, [draft, applied, offset])

  const fmt = (d) => (d ? new Date(d).toLocaleDateString(locale === 'ar' ? 'ar-SD-u-nu-latn' : 'en-GB') : '')
  const name = (i) => (locale === 'ar' && i.name_ar) || i.name_en
  const cached = readQueue(key)
  const shown = answer?.key === key ? answer.data : cached || answer?.data || null
  // The list on screen belongs to the previous filters until the new one arrives.
  const stale = !!shown && loading && answer?.key !== key && !cached
  const items = shown?.items || []
  const total = shown?.total || 0
  const isVol = me.role === 'volunteer'
  const activeFilters = Object.values(applied).filter(Boolean).length

  return (
    <div>
      <h1 className={s.h1}>{q.heading}</h1>
      <p className={s.lead}>{q.intro}</p>
      <button type="button" className={s.filterToggle} aria-expanded={showFilters} aria-controls="queue-filters" onClick={() => setShowFilters((x) => !x)}>
        {q.filters}{activeFilters > 0 && ` (${activeFilters})`}
      </button>
      <form id="queue-filters" className={`${s.section} ${showFilters ? '' : s.folded}`} aria-label={q.filters} onSubmit={(e) => { e.preventDefault(); setPressed('apply'); setOffset(0); setApplied({ ...draft }); setShowFilters(false) }}>
        <div className={s.filters}>
          <label className={s.field}><span>{q.status}</span>
            <select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })}>
              <option value="">{q.statusAny}</option>
              {STATUSES.map((x) => <option key={x} value={x}>{t.status[x]}</option>)}
            </select></label>
          {!isVol && (
            <label className={s.field}><span>{q.institution}</span>
              <select value={draft.institution} onChange={(e) => setDraft({ ...draft, institution: e.target.value })}>
                <option value="">{q.institutionAny}</option>
                <option value="unresolved">{q.institutionUnresolved}</option>
                {institutions.map((i) => <option key={i.id} value={i.id}>{name(i)}</option>)}
              </select></label>
          )}
          <label className={s.field}><span>{q.confirmed}</span>
            <select value={draft.confirmed} onChange={(e) => setDraft({ ...draft, confirmed: e.target.value })}>
              <option value="">{q.confirmedAny}</option>
              <option value="yes">{q.confirmedYes}</option>
              <option value="no">{q.confirmedNo}</option>
            </select></label>
          <label className={s.field}><span>{q.search}</span>
            <input type="search" value={draft.q} onChange={(e) => setDraft({ ...draft, q: e.target.value })} maxLength={200} />
          </label>
        </div>
        <div className={s.row}>
          <ActionButton type="submit" className={s.primary} pending={loading && pressed === 'apply'} pendingLabel={q.apply}>{q.apply}</ActionButton>
          <ActionButton className={s.secondary} pending={loading && pressed === 'reset'} pendingLabel={q.reset} onClick={() => { setPressed('reset'); setDraft(EMPTY); setApplied({ ...EMPTY }); setOffset(0) }}>{q.reset}</ActionButton>
        </div>
      </form>

      <div aria-live="polite">
        {failure && <p role="alert" className={s.error}>{errorText(t, failure)} <button type="button" className={s.link} onClick={load}>{t.retry}</button></p>}
        {shown && !stale && <p className={s.muted}>{q.count(items.length, total)}</p>}
        {shown && !stale && !loading && items.length === 0 && <p>{isVol ? q.emptyVolunteer : q.empty}</p>}
      </div>
      {!shown && loading && <Skeleton label={t.loading} rows={4} />}

      <ul className={`${s.list} ${stale ? f.stale : ''}`} aria-busy={loading || undefined}>
        {items.map((it) => (
          <li key={it.paper_id} className={s.item}>
            <Link href={`/admin/review/${it.paper_id}`} className={s.bidi}>{it.title || it.title_ar || q.untitled}</Link>
            <div className={s.meta}>
              <span>{q.submittedOn(fmt(it.submitted_at))}</span>
              {it.year && <span>{q.yearLabel(it.year)}</span>}
              <span>{it.institution?.id ? name(it.institution) : q.institutionUnresolved}</span>
            </div>
            <div className={s.chips}>
              <span className={`${s.chip} ${statusChip(it.status)}`}>{t.status[it.status]}</span>
              <span className={s.chip}>{it.states.confirmed ? t.states.confirmed : q.confirmedNo}</span>
              {it.follow_up && <span className={`${s.chip} ${s.chipBad}`}>{q.notRead}</span>}
              {it.status === 'approved' && !it.states.publication_approved && <span className={`${s.chip} ${s.chipBad}`}>{q.changedSinceApproval}</span>}
              {it.withdrawn && it.status !== 'withdrawn' && <span className={`${s.chip} ${s.chipBad}`}>{q.withdrawn}</span>}
              {it.embargo_until && <span className={s.chip}>{q.embargo(it.embargo_until)}</span>}
              {it.missing_count > 0 && <span className={`${s.chip} ${s.chipWarn}`}>{q.missing(it.missing_count)}</span>}
              {it.exact_duplicates > 0 && <span className={`${s.chip} ${s.chipWarn}`}>{q.duplicates(it.exact_duplicates)}</span>}
              {!isVol && it.assigned > 0 && <span className={s.chip}>{q.assigned(it.assigned)}</span>}
            </div>
          </li>
        ))}
      </ul>
      {shown && total > PAGE && (
        <div className={s.pager}>
          <ActionButton className={s.secondary} pending={loading && pressed === 'previous'} pendingLabel={q.previous} disabled={offset === 0 || loading} onClick={() => { setPressed('previous'); setOffset(Math.max(0, offset - PAGE)) }}>{q.previous}</ActionButton>
          <ActionButton className={s.secondary} pending={loading && pressed === 'next'} pendingLabel={q.next} disabled={offset + PAGE >= total || loading} onClick={() => { setPressed('next'); setOffset(offset + PAGE) }}>{q.next}</ActionButton>
        </div>
      )}
      {me.role === 'administrator' && <div className={s.recentWrap}><RecentlyDeleted t={t} locale={locale} onChanged={load} /></div>}
    </div>
  )
}
