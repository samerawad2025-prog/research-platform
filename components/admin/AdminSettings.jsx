'use client'

import { useCallback, useEffect, useState } from 'react'
import { api } from '../../lib/admin/adminClient'
import { REVIEW_ACTIONS } from '../../lib/i18nReviewActions'
import { useAdmin, errorText } from './AdminProvider'
import { useToast } from './Toasts'
import { ActionButton, ConfirmDialog, Skeleton } from './ui'
import s from './admin.module.css'

// One action at a time per block. The pressed button shows progress until the
// new state is on screen; success floats a short message, a failure stays
// under the form that caused it.
function useAction(t) {
  const toast = useToast()
  const [pending, setPending] = useState('')
  const [failed, setFailed] = useState(null) // { key, text }
  // `id` lets a later message about the same thing replace the earlier one.
  async function run(key, fn, { ok, after, action, id } = {}) {
    setPending(key); setFailed(null)
    const r = await fn()
    if (r.ok) {
      await after?.()
      toast.show({ id, text: ok || t.saved, action })
    } else {
      setFailed({ key, text: errorText(t, r) })
      if (r.status === 0) await after?.() // no answer: show what is saved now
    }
    setPending('')
    return r
  }
  const errorFor = (key) => (failed?.key === key ? <p role="alert" className={s.error}>{failed.text}</p> : null)
  return { run, pending, errorFor }
}

function LoadProblem({ t, res, retry }) {
  return <p role="alert" className={s.error}>{errorText(t, res)} <button type="button" className={s.link} onClick={retry}>{t.retry}</button></p>
}

function Staff({ t, locale }) {
  const [list, setList] = useState(null)
  const [problem, setProblem] = useState(null)
  const [form, setForm] = useState({ who: '', role: 'volunteer' })
  const action = useAction(t)
  const toast = useToast()
  const st = t.settings
  const load = useCallback(async () => {
    const r = await api('GET', 'staff')
    if (r.ok) { setList(r.data); setProblem(null) } else setProblem(r)
  }, [])
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the server on mount
  useEffect(() => { load() }, [load])
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  async function add(e) {
    e.preventDefault()
    const w = form.who.trim()
    const body = uuid.test(w) ? { userId: w, role: form.role, active: true } : { email: w, role: form.role, active: true }
    const r = await action.run('add', () => api('POST', 'staff', body), { ok: t.feedback.accessOn(w), after: load })
    if (r.ok) setForm({ who: '', role: form.role })
  }
  const setActive = (u, active) => api('POST', 'staff', { userId: u.user_id, role: u.role, active })
  async function toggle(u) {
    const off = u.active
    await action.run(`toggle:${u.user_id}`, () => setActive(u, !u.active), {
      id: `staff:${u.user_id}`,
      ok: off ? t.feedback.accessOff(u.email) : t.feedback.accessOn(u.email),
      after: load,
      action: off ? {
        label: REVIEW_ACTIONS[locale].undo,
        onClick: async () => {
          const r = await setActive(u, true)
          await load()
          toast.show({ id: `staff:${u.user_id}`, ...(r.ok ? { text: t.feedback.accessOn(u.email) } : { tone: 'error', text: errorText(t, r) }) })
        },
      } : null,
    })
  }
  return (
    <section className={s.section} aria-labelledby="staff-h">
      <h2 id="staff-h" className={s.h2}>{st.staffHeading}</h2>
      <p className={s.muted}>{st.staffIntro}</p>
      {problem && <LoadProblem t={t} res={problem} retry={load} />}
      {!list && !problem && <Skeleton label={t.loading} rows={1} />}
      {list && list.length === 0 && <p>{st.staffNone}</p>}
      {list && list.length > 0 && (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>{st.email}</th><th>{st.role}</th><th>{st.active}</th><td /></tr></thead>
            <tbody>
              {list.map((u) => (
                <tr key={u.user_id}>
                  <td dir="ltr">{u.email}</td>
                  <td>{t.roles[u.role]}</td>
                  <td>{u.active ? st.active : st.inactive}{u.role === 'volunteer' && <div className={s.muted}>{u.acknowledged ? st.acknowledged(new Date(u.acknowledged_at).toLocaleDateString('en-GB')) : st.notAcknowledged}</div>}</td>
                  <td>
                    <ActionButton className={s.secondary} pending={action.pending === `toggle:${u.user_id}`} pendingLabel={t.feedback.saving} disabled={!!action.pending} onClick={() => toggle(u)}>{u.active ? st.deactivate : st.activate}</ActionButton>
                    {action.errorFor(`toggle:${u.user_id}`)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <form className={s.form} onSubmit={add}>
        <h3 className={s.h3}>{st.addStaff}</h3>
        <label className={s.field}><span>{st.emailOrId}</span><input dir="ltr" required value={form.who} onChange={(e) => setForm({ ...form, who: e.target.value })} /></label>
        <label className={s.field}><span>{st.role}</span>
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="volunteer">{t.roles.volunteer}</option><option value="administrator">{t.roles.administrator}</option>
          </select></label>
        <div><ActionButton type="submit" className={s.primary} pending={action.pending === 'add'} pendingLabel={t.feedback.saving} disabled={!form.who.trim() || !!action.pending}>{st.addStaff}</ActionButton></div>
        {action.errorFor('add')}
      </form>
    </section>
  )
}

function Institution({ inst, t, locale, reload }) {
  const st = t.settings
  const [note, setNote] = useState('')
  const [alias, setAlias] = useState('')
  const [unit, setUnit] = useState({ nameEn: '', nameAr: '', sourceUrl: '', retrievedOn: '' })
  const [confirming, setConfirming] = useState(false)
  const action = useAction(t)
  const name = (locale === 'ar' && inst.name_ar) || inst.name_en
  const eligible = inst.public_collection_eligible

  async function setEligible(next) {
    const r = await action.run('eligibility', () => api('POST', `institutions/${inst.id}/eligibility`, { eligible: next, note }),
      { id: `eligibility:${inst.id}`, ok: next ? t.feedback.eligibleOn(name) : t.feedback.eligibleOff(name), after: reload })
    setConfirming(false)
    if (r.ok) setNote('')
  }
  return (
    <section className={s.section} aria-labelledby={`i-${inst.id}`}>
      <h3 id={`i-${inst.id}`} className={s.h2}>{name}</h3>
      <p><span className={`${s.chip} ${eligible ? s.chipOk : s.chipWarn}`}>{eligible ? st.eligible : st.notEligible}</span></p>
      {/* Turning a collection off hides its approved research, so it asks first. */}
      <form className={s.form} onSubmit={(e) => { e.preventDefault(); if (eligible) setConfirming(true); else setEligible(true) }}>
        <label className={s.field}><span>{st.eligibleNote}</span><input value={note} onChange={(e) => setNote(e.target.value)} /></label>
        <div><ActionButton type="submit" className={s.secondary} pending={action.pending === 'eligibility' && !confirming} pendingLabel={t.feedback.saving} disabled={!note.trim() || !!action.pending}>{eligible ? st.makeNotEligible : st.makeEligible}</ActionButton></div>
        {action.errorFor('eligibility')}
      </form>
      <ConfirmDialog open={confirming} title={t.feedback.notEligibleTitle(name)} body={t.feedback.notEligibleBody}
        confirmLabel={st.makeNotEligible} cancelLabel={t.cancel} pending={action.pending === 'eligibility'} pendingLabel={t.feedback.saving}
        onConfirm={() => setEligible(false)} onCancel={() => setConfirming(false)} />
      <h3 className={s.h3}>{st.aliases}</h3>
      <p className={s.bidi}>{inst.aliases.map((a) => a.alias).join(' · ') || t.none}</p>
      <form className={s.row} onSubmit={async (e) => { e.preventDefault(); const r = await action.run('alias', () => api('POST', `institutions/${inst.id}/aliases`, { alias }), { ok: t.feedback.aliasAdded, after: reload }); if (r.ok) setAlias('') }}>
        <label className={s.field}><span>{st.alias}</span><input value={alias} onChange={(e) => setAlias(e.target.value)} /></label>
        <ActionButton type="submit" className={s.secondary} pending={action.pending === 'alias'} pendingLabel={t.feedback.saving} disabled={!alias.trim() || !!action.pending}>{st.addAlias}</ActionButton>
        {action.errorFor('alias')}
      </form>
      <h3 className={s.h3}>{st.units}</h3>
      <p className={s.muted}>{st.unitsNote}</p>
      {inst.units.length === 0 && <p>{st.unitsNone}</p>}
      <ul className={s.list}>
        {inst.units.map((u) => (
          <li key={u.id} className={s.item}>
            <span className={s.bidi}>{u.name_en}{u.name_ar ? ` / ${u.name_ar}` : ''}</span>
            <div className={s.meta}>{u.verification === 'verified' ? st.unitVerified(u.source_retrieved_on) : st.unitUnverified}</div>
            {u.verification !== 'verified' && u.source_url && (
              <ActionButton className={s.link} pending={action.pending === `verify:${u.id}`} pendingLabel={t.feedback.saving} disabled={!!action.pending} onClick={() => action.run(`verify:${u.id}`, () => api('POST', `units/${u.id}/verify`, { sourceUrl: u.source_url, retrievedOn: u.source_retrieved_on }), { ok: t.feedback.unitVerified, after: reload })}>{st.verify}</ActionButton>
            )}
            {action.errorFor(`verify:${u.id}`)}
          </li>
        ))}
      </ul>
      <form className={s.form} onSubmit={async (e) => { e.preventDefault(); const r = await action.run('unit', () => api('POST', `institutions/${inst.id}/units`, { kind: 'faculty', nameEn: unit.nameEn || null, nameAr: unit.nameAr || null, sourceUrl: unit.sourceUrl || null, sourceRetrievedOn: unit.retrievedOn || null }), { ok: t.feedback.unitAdded, after: reload }); if (r.ok) setUnit({ nameEn: '', nameAr: '', sourceUrl: '', retrievedOn: '' }) }}>
        <h3 className={s.h3}>{st.addUnit}</h3>
        <label className={s.field}><span>{st.unitNameEn}</span><input value={unit.nameEn} onChange={(e) => setUnit({ ...unit, nameEn: e.target.value })} /></label>
        <label className={s.field}><span>{st.unitNameAr}</span><input value={unit.nameAr} onChange={(e) => setUnit({ ...unit, nameAr: e.target.value })} dir="rtl" /></label>
        <label className={s.field}><span>{st.sourceUrl}</span><input type="url" dir="ltr" value={unit.sourceUrl} onChange={(e) => setUnit({ ...unit, sourceUrl: e.target.value })} /></label>
        <label className={s.field}><span>{st.retrievedOn}</span><input type="date" value={unit.retrievedOn} onChange={(e) => setUnit({ ...unit, retrievedOn: e.target.value })} /></label>
        <div><ActionButton type="submit" className={s.secondary} pending={action.pending === 'unit'} pendingLabel={t.feedback.saving} disabled={(!unit.nameEn.trim() && !unit.nameAr.trim()) || !!action.pending}>{st.addUnit}</ActionButton></div>
        {action.errorFor('unit')}
      </form>
    </section>
  )
}

export default function AdminSettings() {
  const { me, t, locale } = useAdmin()
  const st = t.settings
  const [insts, setInsts] = useState(null)
  const [problem, setProblem] = useState(null)
  const [form, setForm] = useState({ slug: '', nameEn: '', nameAr: '' })
  const action = useAction(t)
  const load = useCallback(async () => {
    const r = await api('GET', 'institutions')
    if (r.ok) { setInsts(r.data); setProblem(null) } else setProblem(r)
  }, [])
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the server on mount
  useEffect(() => { load() }, [load])
  if (me.role !== 'administrator') return <p role="alert" className={s.error}>{t.errors.forbidden}</p>
  return (
    <div>
      <h1 className={s.h1}>{st.heading}</h1>
      <Staff t={t} locale={locale} />
      <h2 className={s.h2}>{st.institutionsHeading}</h2>
      <p className={s.muted}>{st.institutionsIntro}</p>
      {problem && <LoadProblem t={t} res={problem} retry={load} />}
      {!insts && !problem && <Skeleton label={t.loading} rows={2} />}
      {insts && insts.map((i) => <Institution key={i.id} inst={i} t={t} locale={locale} reload={load} />)}
      <form className={s.section} onSubmit={async (e) => { e.preventDefault(); const r = await action.run('institution', () => api('POST', 'institutions', { slug: form.slug, nameEn: form.nameEn, nameAr: form.nameAr || null }), { ok: t.feedback.institutionAdded, after: load }); if (r.ok) setForm({ slug: '', nameEn: '', nameAr: '' }) }}>
        <h3 className={s.h3}>{st.addInstitution}</h3>
        <p className={s.muted}>{st.createdNotEligible}</p>
        <div className={s.form}>
          <label className={s.field}><span>{st.slug}</span><input dir="ltr" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} /></label>
          <label className={s.field}><span>{st.nameEn}</span><input value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} /></label>
          <label className={s.field}><span>{st.nameAr}</span><input dir="rtl" value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} /></label>
          <div><ActionButton type="submit" className={s.secondary} pending={action.pending === 'institution'} pendingLabel={t.feedback.saving} disabled={!form.slug.trim() || !form.nameEn.trim() || !!action.pending}>{st.addInstitution}</ActionButton></div>
          {action.errorFor('institution')}
        </div>
      </form>
    </div>
  )
}
