'use client'

// Deleting a submission (migration 0023). Administrators only; the
// database decides on every request. Deleting is immediate and reversible
// for 30 days; removal for good happens after that, or earlier only on a
// second, explicit confirmation.

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { DELETION } from '../../lib/i18nDeletion'
import { api } from '../../lib/admin/adminClient'
import { forgetQueue } from '../../lib/admin/adminCache'
import { errorText } from './AdminProvider'
import { useToast } from './Toasts'
import { ActionButton, Skeleton } from './ui'
import s from './admin.module.css'

const COUNTED = ['files', 'authors', 'extraction_runs', 'notes', 'issues', 'approvals', 'article_versions']
const FLAGS = ['reader_permission', 'public_address']

export function deletionDate(x, locale) {
  if (!x) return ''
  return new Date(x).toLocaleDateString(locale === 'ar' ? 'ar-SD-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}

function message(D, t, res) {
  return D.errors[res?.data?.reason] || errorText(t, res)
}

// The confirmation step on a review page. Names the research and what will
// be removed; asks for a reason from a fixed list (no free text reaches the
// audit log); nothing happens until "Delete research" is pressed.
export function DeletePanel({ paperId, t, locale, onCancel, onDeleted }) {
  const D = DELETION[locale]
  const [preview, setPreview] = useState(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const heading = useRef(null)

  useEffect(() => {
    let live = true
    api('GET', `reviews/${paperId}/deletion`).then((r) => { if (live) setPreview(r) })
    return () => { live = false }
  }, [paperId])
  useEffect(() => { heading.current?.focus() }, [])

  async function submit(e) {
    e.preventDefault()
    if (busy || !reason) return
    setBusy(true); setErr('')
    const res = await api('POST', `reviews/${paperId}/delete`, { reason })
    setBusy(false)
    if (res.ok) onDeleted({ purgeAfter: res.data?.purge_after, title: preview?.data?.title || preview?.data?.title_ar || '' })
    else setErr(message(D, t, res))
  }

  const p = preview?.ok ? preview.data : null
  const removes = p?.removes || {}
  const items = [
    ...COUNTED.filter((k) => Number(removes[k]) > 0).map((k) => D.removes[k](Number(removes[k]))),
    ...FLAGS.filter((k) => removes[k] === true).map((k) => D.removes[k]),
    D.removes.always,
  ]

  return (
    <section className={s.dangerZone} aria-labelledby="delete-h" data-section="delete"
      onKeyDown={(e) => { if (e.key === 'Escape' && !busy) onCancel() }}>
      <h2 id="delete-h" ref={heading} tabIndex={-1} className={s.h2}>{D.heading}</h2>
      {!preview && <p className={s.muted} role="status">{D.loading}</p>}
      {preview && !preview.ok && <p role="alert" className={s.error}>{message(D, t, preview)}</p>}
      {p && <>
        <p className={s.deleteTitle} dir="auto">{p.title || p.title_ar || D.untitled}</p>
        <p className={s.muted}>{D.submittedOn(deletionDate(p.submitted_at, locale))}{p.year ? ` · ${p.year}` : ''}</p>
        {p.record_public && p.public_site_enabled && <p className={s.banner}>{D.publicNow}</p>}
        <h3 className={s.h3}>{D.whatHappens}</h3>
        <ul className={s.plainList}>
          <li>{D.now}</li>
          <li>{D.undo(deletionDate(p.purge_after, locale))}</li>
          <li>{D.later}
            <ul>{items.map((x) => <li key={x}>{x}</li>)}</ul>
          </li>
        </ul>
        <p className={s.muted}>{D.kept}</p>
        <form className={s.form} onSubmit={submit}>
          <label className={s.field}><span>{D.reason}</span>
            <select value={reason} required onChange={(e) => setReason(e.target.value)}>
              <option value="">{D.reasonChoose}</option>
              {Object.entries(D.reasons).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          {err && <p role="alert" className={s.error}>{err}</p>}
          <div className={s.row}>
            <ActionButton type="submit" className={s.dangerSolid} pending={busy} pendingLabel={D.working} disabled={!reason}>{D.confirm}</ActionButton>
            <button type="button" className={s.secondary} disabled={busy} onClick={onCancel}>{D.cancel}</button>
          </div>
        </form>
      </>}
      {preview && !preview.ok && <div className={s.row}><button type="button" className={s.secondary} onClick={onCancel}>{D.cancel}</button></div>}
    </section>
  )
}

// What a review page shows right after a deletion: one calm confirmation
// with an immediate Undo.
export function DeletedNotice({ paperId, t, locale, info, onRestored }) {
  const D = DELETION[locale]
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const heading = useRef(null)
  useEffect(() => { heading.current?.focus() }, [])
  async function undo() {
    setBusy(true); setErr('')
    const res = await api('POST', `reviews/${paperId}/restore`, {})
    if (res.ok) { await onRestored(); return }
    setBusy(false)
    setErr(message(D, t, res))
  }
  return (
    <div>
      <p><Link href="/admin">{t.back}</Link></p>
      <section className={s.section} aria-labelledby="deleted-h">
        <h1 id="deleted-h" ref={heading} tabIndex={-1} className={s.h1}>{D.deletedHeading}</h1>
        {info.title && <p className={s.deleteTitle} dir="auto">{info.title}</p>}
        <p role="status">{D.deletedBody(deletionDate(info.purgeAfter, locale))}</p>
        {err && <p role="alert" className={s.error}>{err}</p>}
        <div className={s.row}>
          <ActionButton className={s.secondary} pending={busy} pendingLabel={D.restoring} onClick={undo}>{D.undoAction}</ActionButton>
        </div>
      </section>
    </div>
  )
}

function DeletedItem({ it, t, locale, onChanged }) {
  const D = DELETION[locale]
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  async function run(kind) {
    setBusy(kind); setErr('')
    const res = kind === 'restore'
      ? await api('POST', `reviews/${it.paper_id}/restore`, {})
      : await api('POST', `reviews/${it.paper_id}/purge`, { confirm: true })
    if (res.ok) { await onChanged(kind === 'restore' ? D.restored : D.purged); return }
    setBusy('')
    setErr(message(D, t, res))
  }
  return (
    <li className={s.item}>
      <p className={s.deletedTitle} dir="auto">{it.title || it.title_ar || D.untitled}</p>
      <div className={s.meta}>
        <span>{D.deletedOn(deletionDate(it.deleted_at, locale))}{it.deleted_by_email && <> {D.by} <bdi dir="ltr">{it.deleted_by_email}</bdi></>}</span>
        {it.reason && <span>{D.reasons[it.reason] || it.reason}</span>}
        <span>{it.purge_started ? D.purgeStuck : D.purgeOn(deletionDate(it.purge_after, locale))}</span>
      </div>
      {!confirming && (
        <div className={s.row}>
          {!it.purge_started && <ActionButton className={s.secondary} pending={busy === 'restore'} pendingLabel={D.restoring} disabled={!!busy} onClick={() => run('restore')}>{D.restore}</ActionButton>}
          <button type="button" className={s.dangerLink} disabled={!!busy} onClick={() => setConfirming(true)}>{D.purgeNow}</button>
        </div>
      )}
      {confirming && (
        <div className={s.banner} role="group" aria-label={D.purgeNow}>
          <p>{D.purgeConfirm}</p>
          <div className={s.row}>
            <ActionButton className={s.dangerSolid} pending={busy === 'purge'} pendingLabel={D.working} disabled={!!busy} onClick={() => run('purge')}>{D.purgeAction}</ActionButton>
            <button type="button" className={s.secondary} disabled={!!busy} onClick={() => setConfirming(false)}>{D.cancel}</button>
          </div>
        </div>
      )}
      {err && <p role="alert" className={s.error}>{err}</p>}
    </li>
  )
}

// Recently deleted, on the review list. Administrators only (the server
// refuses anyone else).
export function RecentlyDeleted({ t, locale, onChanged }) {
  const D = DELETION[locale]
  const toast = useToast()
  const [res, setRes] = useState(null)
  const [open, setOpen] = useState(false)
  const load = useCallback(async () => { setRes(await api('GET', 'deleted')) }, [])
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the server on mount
  useEffect(() => { load() }, [load])
  const items = res?.ok && Array.isArray(res.data) ? res.data : []
  if (res && !res.ok && res.status === 403) return null
  return (
    <details className={s.section} data-section="recently-deleted" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className={s.summary}>
        <h2 className={s.summaryHeading}>{D.recentHeading}</h2>
        {res?.ok && <span className={s.muted}> · {D.recentCount(items.length)}</span>}
      </summary>
      <div className={s.sectionBody}>
        <p className={s.muted}>{D.recentIntro}</p>
        {!res && <Skeleton label={t.loading} rows={1} />}
        {res && !res.ok && <p role="alert" className={s.error}>{errorText(t, res)} <button type="button" className={s.link} onClick={load}>{t.retry}</button></p>}
        {res?.ok && items.length === 0 && <p>{D.recentEmpty}</p>}
        <ul className={s.list}>{items.map((it) => (
          <DeletedItem key={it.paper_id} it={it} t={t} locale={locale}
            onChanged={async (text) => { forgetQueue(); toast.show({ text }); await load(); onChanged?.() }} />
        ))}</ul>
      </div>
    </details>
  )
}
