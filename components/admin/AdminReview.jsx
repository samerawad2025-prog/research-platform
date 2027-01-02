'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { api } from '../../lib/admin/adminClient'
import { clearArrival, forgetQueue, patchQueueItem, peekQueueItem, readArrival, setArrival } from '../../lib/admin/adminCache'
import { REVIEW_ACTIONS } from '../../lib/i18nReviewActions'
import { useAdmin, errorText } from './AdminProvider'
import { useToast } from './Toasts'
import { ActionButton, Icon, Skeleton } from './ui'
import { DeletePanel, DeletedNotice } from './AdminDeletion'
import { DELETION } from '../../lib/i18nDeletion'
import DecisionCard from './DecisionCard'
import TellAuthor from './TellAuthor'
import FollowUpMail from './FollowUpMail'
import HiddenContentNotice from './HiddenContentNotice'
import useOpenFile from './useOpenFile'
import useWaiting from './useWaiting'
import { blockerText } from './blockers'
import s from './admin.module.css'
import fb from './feedback.module.css'

const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function Section({ id, title, children, collapsible = false, expanded = false }) {
  if (collapsible) return <details className={s.section} open={expanded} data-section={id}><summary className={s.summary}><h2 id={id} className={s.summaryHeading}>{title}</h2></summary><div className={s.sectionBody}>{children}</div></details>
  return <section className={s.section} aria-labelledby={id} data-section={id}><h2 id={id} className={s.h2}>{title}</h2>{children}</section>
}
function Msg({ m }) {
  if (!m) return null
  return <p role={m.ok ? 'status' : 'alert'} className={m.ok ? s.ok : s.error}>{m.text}</p>
}
function focusSection(el) {
  el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
// What was just approved, shown on the study that opened after it. It takes
// focus so the change of screen is announced.
function Arrival({ a, from, onTell }) {
  const box = useRef(null)
  useEffect(() => { box.current?.focus({ preventScroll: true }) }, [])
  return (
    <div ref={box} tabIndex={-1} role="status" className={fb.arrival} data-arrival>
      <Icon name="check" />
      <p>{a.approvedBefore} <bdi>{from.title}</bdi></p>
      {from.publicUrl && <span className={fb.arrivalLinks}>
        <button type="button" className={s.link} onClick={onTell}>{a.tell}</button>
        <a href={from.publicUrl} target="_blank" rel="noopener noreferrer">{a.view}</a>
      </span>}
    </div>
  )
}
function Dl({ rows }) {
  return <dl className={s.dl}>{rows.filter((r) => r[1] !== undefined && r[1] !== null && r[1] !== '').map(([k, val]) => (<div key={k} style={{ display: 'contents' }}><dt>{k}</dt><dd className={s.bidi}>{val}</dd></div>))}</dl>
}

export default function AdminReview({ paperId, knowledgeEnabled = false }) {
  const { me, t, locale } = useAdmin()
  const toast = useToast()
  const router = useRouter()
  const r = t.review
  const a = REVIEW_ACTIONS[locale]
  const isAdmin = me.role === 'administrator'
  // Set when the screen before this one sent the reviewer here.
  const [arrival] = useState(() => readArrival(paperId))
  useEffect(() => { clearArrival() }, [])
  // Moving on starts at the top of the next study. Left alone, the browser keeps
  // the old scroll position and this one opens part way down.
  useLayoutEffect(() => { if (arrival) window.scrollTo({ top: 0, behavior: 'instant' }) }, [arrival])
  const arrivedTold = useRef(false)
  const [d, setD] = useState(null)
  const [err, setErr] = useState(null)
  const [institutions, setInstitutions] = useState([])
  const [staff, setStaff] = useState([])
  const [msg, setMsg] = useState({})
  const [busy, setBusy] = useState('')
  const [editing, setEditing] = useState(false)
  // null | 'confirm' | { purgeAfter, title } once deleted
  const [deletion, setDeletion] = useState(null)
  const deleteButton = useRef(null)
  const latest = useRef(0)
  const loaded = useRef(false)
  const fmt = (x) => (x ? new Date(x).toLocaleString(locale === 'ar' ? 'ar-SD-u-nu-latn' : 'en-GB') : '')
  const instName = (i) => (locale === 'ar' && i?.name_ar) || i?.name_en
  const waiting = useWaiting(paperId, d?.paper?.submitted_at, isAdmin)
  // "Tell the sender" on the next study's screen lands on the card itself.
  useEffect(() => {
    if (!arrival?.tell || arrivedTold.current || !d) return
    const card = document.getElementById('tell-h')
    if (!card) return
    arrivedTold.current = true
    focusSection(card)
  }, [arrival, d, waiting.settled])

  // Returns the record, or null if it could not be read. Only the newest
  // answer is shown, and a failed refresh keeps what is on screen.
  const load = useCallback(async () => {
    const turn = ++latest.current
    const res = await api('GET', `reviews/${paperId}`)
    if (turn !== latest.current) return res.ok ? res.data : null
    if (!res.ok) {
      if (loaded.current) setD((prev) => prev && { ...prev, refreshing: false })
      else setErr(res)
      return null
    }
    loaded.current = true
    setErr(null); setD(res.data)
    return res.data
  }, [paperId])
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the server on mount
  useEffect(() => { load() }, [load])
  useEffect(() => {
    api('GET', 'institutions').then((x) => x.ok && setInstitutions(x.data))
    if (isAdmin) api('GET', 'staff').then((x) => x.ok && setStaff(x.data))
  }, [isAdmin])

  // Show a saved decision straight away; the full record follows.
  const apply = useCallback(({ status, revision }) => {
    const approved = status === 'approved'
    setD((prev) => prev && ({
      ...prev,
      revision: revision || prev.revision,
      refreshing: true,
      review: { ...prev.review, status, status_changed_at: new Date().toISOString() },
      states: { ...prev.states, reviewed: status !== 'pending', approval_recorded: approved, publication_approved: approved },
      eligibility: { ...prev.eligibility, record_public: false, reasons: [] },
      public_url: null,
    }))
    patchQueueItem(paperId, (x) => ({ ...x, status, states: { ...x.states, publication_approved: approved } }))
  }, [paperId])

  const say = (k, m) => setMsg((p) => ({ ...p, [k]: m }))
  // One action: run, reload, then confirm. Errors stay under their section.
  const act = async (key, fn, okText) => {
    setBusy(key); say(key, null)
    const res = await fn()
    if (res.ok) {
      const fresh = await load()
      toast.show({ text: okText || t.saved })
      if (!fresh) toast.show({ id: 'refresh', tone: 'error', text: t.feedback.refreshFailed, action: { label: t.feedback.reload, onClick: load } })
    } else {
      say(key, { ok: false, text: errorText(t, res) })
      if (res.data?.reason === 'stale_revision') { await load(); say(key, { ok: false, text: t.errors.stale_revision }) }
      // No answer: show what the record says now.
      else if (res.status === 0) await load()
    }
    setBusy('')
    return res
  }

  // Open the details and move to the section that answers a requirement.
  function openSection(id) {
    flushSync(() => setEditing(true))
    const el = document.getElementById(id)
    if (!el) return
    const box = el.closest('details')
    if (box) box.open = true
    focusSection(el)
  }
  function showTell() {
    const el = document.getElementById('tell-h')
    if (el) focusSection(el)
  }

  // The way back, the way on, and what was just done.
  const topArea = (
    <>
      <div key="top" className={fb.topRow}>
        <Link href="/admin" className={s.back}>{t.back}</Link>
        {isAdmin && waiting.next && (
          <nav aria-label={a.waitingNav}>
            <Link href={`/admin/review/${waiting.next.paper_id}`} className={fb.skip} onNavigate={() => setArrival({ to: waiting.next.paper_id })}>
              {a.nextWaiting(waiting.count)}<Icon name="forward" />
              <span className={fb.srOnly}>: {waiting.next.title || waiting.next.title_ar || t.queue.untitled}</span>
            </Link>
          </nav>
        )}
        {isAdmin && waiting.failed && !waiting.known && (
          <span className={s.muted}>{a.waitingUnknown} <button type="button" className={s.link} onClick={waiting.refresh}>{t.retry}</button></span>
        )}
      </div>
      {arrival?.from && <Arrival key="arrival" a={a} from={arrival.from}
        onTell={() => { setArrival({ to: arrival.from.id, tell: true }); router.push(`/admin/review/${arrival.from.id}`) }} />}
    </>
  )

  if (deletion && deletion !== 'confirm') {
    return <DeletedNotice paperId={paperId} t={t} locale={locale} info={deletion}
      onRestored={async () => { forgetQueue(); await load(); setDeletion(null); toast.show({ text: DELETION[locale].restoredBody }) }} />
  }
  if (err) return <div>{topArea}<p role="alert" className={s.error}>{errorText(t, err)} <button type="button" className={s.link} onClick={load}>{t.retry}</button></p></div>
  if (!d || !waiting.settled) {
    const known = peekQueueItem(paperId)
    return (
      <div>
        {topArea}
        {known
          ? <h1 className={`${s.h1} ${s.bidi}`}>{known.title || known.title_ar || t.queue.untitled}</h1>
          : <div className={`${fb.skeleton} ${fb.skeletonTitle}`} style={{ inlineSize: '80%' }} />}
        <Skeleton label={t.loading} rows={2} />
      </div>
    )
  }

  const p = d.paper
  const openIssues = d.issues.filter((i) => i.state === 'open')
  const isLegacy = !!d.acceptance?.legacy
  const fullText = d.evidence?.setting === 'record_abstract_fulltext'
  const tellShown = isAdmin && !!d.public_url && d.public_site_enabled

  return (
    <div>
      {topArea}
      <h1 className={`${s.h1} ${s.bidi}`}>{p.title || p.title_ar || t.queue.untitled}</h1>

      {d.follow_up && (
        <div className={s.banner}>
          <p style={{ margin: 0 }}>{r.followUp}</p>
          {isAdmin && d.submitter?.email && <FollowUpMail r={r} email={d.submitter.email} />}
        </div>
      )}

      <DecisionCard key={paperId} {...{ d, t, locale, paperId, isAdmin, apply, busy, setBusy, deleteButton, knowledgeEnabled }}
        reload={load} detailsOpen={editing} onToggleDetails={() => setEditing((x) => !x)} onOpenSection={openSection}
        deleting={deletion === 'confirm'} onDelete={() => setDeletion('confirm')} onTell={tellShown ? showTell : null}
        waiting={waiting} arrived={!!arrival?.from}
        fileNotice={isAdmin && fullText ? <HiddenContentNotice key={paperId} t={t} paperId={paperId} /> : null} />
      {isAdmin && deletion === 'confirm' && <DeletePanel paperId={paperId} t={t} locale={locale}
        onCancel={() => { setDeletion(null); deleteButton.current?.focus() }}
        onDeleted={(info) => { forgetQueue(); setDeletion(info) }} />}
      {tellShown && <TellAuthor {...{ r, locale }} paper={p} submitter={d.submitter} authors={d.authors} publicUrl={d.public_url} />}
      {!editing && <>
        <Section id="summary-h" title={d.states.confirmed ? r.metadataHeading : r.unconfirmedHeading}>
          <Dl rows={[[r.labels.title_ar,p.title_ar],[r.labels.year,p.year],[r.labels.university,p.university],[r.labels.faculty,p.faculty],[r.labels.supervisor_name,p.supervisor_name]]} />
          {d.authors.length > 0 && <p className={s.bidi}>{d.authors.map(x=>x.name).join(locale==='ar'?'، ':', ')}</p>}
          <p className={s.bidi} style={{whiteSpace:'pre-wrap'}}>{locale==='ar' ? p.abstract_ar || p.abstract : p.abstract || p.abstract_ar}</p>
        </Section>
        <Documents t={t} r={r} paperId={paperId} />
      </>}
      {editing && <div id="review-edit">
      <Section collapsible id="st-h" title={r.statesHeading}>
        <ul className={s.states}>
          <li><strong>{t.states.submitted}</strong><br />{fmt(p.submitted_at)}</li>
          <li><strong>{t.states.confirmed}</strong><br />{d.states.confirmed ? fmt(d.states.confirmed_at) : t.no}</li>
          <li><strong>{t.states.reviewed}</strong><br />{t.status[d.review.status]}</li>
          <li><strong>{t.states.approval_recorded}</strong><br />{d.states.approval_recorded ? t.yes : t.no}</li>
          <li><strong>{t.states.publication_approved}</strong><br />{d.states.publication_approved ? t.states.approval_in_effect : d.states.approval_recorded ? t.states.approval_not_in_effect : t.no}</li>
        </ul>
        
      </Section>

      <div className={s.two}>
        <div>
          <Section id="md-h" title={d.states.confirmed ? r.metadataHeading : r.unconfirmedHeading}>
            <Dl rows={[
              [r.labels.title, p.title], [r.labels.title_ar, p.title_ar], [r.labels.abstract, p.abstract], [r.labels.abstract_ar, p.abstract_ar],
              [r.labels.supervisor_name, p.supervisor_name], [r.labels.year, p.year], [r.labels.university, p.university], [r.labels.faculty, p.faculty],
              [r.labels.degree_type, p.degree_type], [r.labels.document_type, p.document_type],
              [r.labels.extraction, p.manual_entry_source ? r.extractionValues.manual : r.extractionValues.automatic],
            ]} />
            <h3 className={s.h3}>{r.authors}</h3>
            {d.authors.length === 0 ? <p>{r.authorsNone}</p> : <ol>{d.authors.map((a, i) => <li key={i} className={s.bidi}>{a.name}</li>)}</ol>}
          </Section>

          <Section collapsible id="sub-h" title={r.submitter}>
            {isAdmin
              ? <Dl rows={[[r.submitterName, d.submitter.name], [r.submitterEmail, d.submitter.email], [r.submitterWhatsapp, d.submitter.whatsapp_number]]} />
              : <p className={s.muted}>{r.contactHidden}</p>}
            <p>{r.claimedRole}: <strong>{r.role?.[d.submitter.claimed_role] || t.role[d.submitter.claimed_role] || t.role.unknown}</strong></p>
            <p className={s.muted}>{r.identityNotVerified}</p>
          </Section>

          <Section collapsible id="ev-h" title={r.evidenceHeading}>
            {isLegacy ? <p>{r.evidenceLegacy}</p> : (
              <Dl rows={[
                [r.acceptedAt, fmt(d.acceptance.accepted_at)], [r.agreement, d.acceptance.agreement_version_id],
                [r.processing, r.processingValues[d.acceptance.processing_decision] || d.acceptance.processing_decision],
                [r.declaredAuthors, d.acceptance.declared_authors ? String(d.acceptance.declared_authors) : null],
              ]} />
            )}
            {isLegacy && <p>{r.legacyScope}: <strong>{r.legacyScopeValues[p.legacy_publication_scope] || p.legacy_publication_scope || t.unknown}</strong></p>}
            <p>{r.effectiveSetting}: <strong>{t.setting[d.evidence.setting || 'none']}</strong></p>
            <ul>{(d.evidence.problems || []).map((c) => <li key={c}>{r.problems[c] || c}</li>)}</ul>
          </Section>

          <Section collapsible expanded={d.metadata_check.missing.length > 0} id="ck-h" title={r.checklistHeading}>
            <p className={s.muted}>{r.checklistRule}</p>
            {d.metadata_check.missing.length === 0 ? <p className={s.ok}>{r.checklistOk}</p> : (<><h3 className={s.h3}>{r.checklistBlocking}</h3><ul>{d.metadata_check.missing.map((c) => <li key={c}>{r.missing[c] || c}</li>)}</ul></>)}
            {d.metadata_check.advisory.length > 0 && (<><h3 className={s.h3}>{r.checklistAdvisory}</h3><ul>{d.metadata_check.advisory.map((c) => <li key={c}>{r.missing[c] || c}</li>)}</ul></>)}
          </Section>

          <Section collapsible expanded={d.duplicates.items.length > 0 || d.duplicates.hidden_count > 0} id="dup-h" title={r.duplicatesHeading}>
            <p className={s.muted}>{r.duplicatesIntro}</p>
            {d.duplicates.items.length === 0 && d.duplicates.hidden_count === 0 && <p>{r.duplicatesNone}</p>}
            <ul className={s.list}>{d.duplicates.items.map((x) => (
              <li key={x.paper_id} className={s.item}>
                <Link href={`/admin/review/${x.paper_id}`} className={s.bidi}>{x.title || t.queue.untitled}</Link>
                <div className={s.meta}><span>{r.duplicateKinds[x.kind]}</span>{x.kind === 'similar_title' && <span>{r.duplicateScore(x.score)}</span>}{x.year && <span>{x.year}</span>}<span>{t.status[x.status] || ''}</span></div>
              </li>))}</ul>
            {d.duplicates.hidden_count > 0 && <p className={s.muted}>{r.duplicatesHidden(d.duplicates.hidden_count)}</p>}
          </Section>

          <Documents t={t} r={r} paperId={paperId} />

          {openIssues.length > 0 && <div id="issues-h">
            <ul className={s.list}>{openIssues.map((i) => <IssueItem key={i.id} i={i} {...{ t, r, act, paperId, busy, msg }} />)}</ul>
          </div>}

          {!isAdmin && <Recommend {...{ t, r, act, busy, paperId, msg }} />}
        </div>

        <aside>
          <Section id="bl-h" title={r.blockersHeading}>
            {d.preconditions.ok ? <p className={s.ok}>{r.blockersNone}</p> : (
              <ul>{d.preconditions.failures.map((x, i) => <li key={i}>{blockerText(r, x, t.scorecard.sep)}</li>)}</ul>
            )}
          </Section>



          <InstitutionBox {...{ d, t, r, institutions, act, busy, paperId, msg, isAdmin, instName, lang: locale }} />
          {isAdmin && isLegacy && <LegacyBox {...{ d, t, r, act, busy, paperId, msg }} />}
          {isAdmin && <EmbargoBox {...{ d, t, r, act, busy, paperId, msg }} />}
          {isAdmin && <Eligibility {...{ d, t, r }} />}
          {d.approvals?.length > 0 && (
            <Section collapsible id="ap-h" title={r.approvalsHeading}>
              <p className={s.muted}>{r.approvalsIntro}</p>
              <ul className={s.list}>{d.approvals.map((a, i) => (
                <li key={a.id} className={s.item}>
                  {fmt(a.approved_at)} · {t.setting[a.publication_setting] || a.publication_setting}
                  <div className={s.chips}>
                    {i === 0 && <span className={s.chip}>{r.approvalLatest}</span>}
                    {a.suspended_by_issue && <span className={`${s.chip} ${s.chipBad}`}>{r.approvalSuspended}</span>}
                  </div>
                </li>))}</ul>
            </Section>
          )}
          {isAdmin && (d.assignments?.length > 0 || staff.some((u) => u.role === 'volunteer' && u.active)) && <Assignments {...{ d, t, r, staff, act, busy, paperId, msg }} />}


        </aside>
      </div>
      </div>}
    </div>
  )
}

function IssueItem({ i, t, r, act, paperId, busy, msg }) {
  const [res, setRes] = useState('')
  const key = `issue:${i.id}`
  return (
    <li className={s.item}>
      <span className={s.bidi}>{i.description}</span>
      <div className={s.chips}>
        <span className={s.chip}>{r.issueKinds[i.kind]}</span>
        <span className={`${s.chip} ${i.blocking ? s.chipWarn : ''}`}>{i.blocking ? r.issueBlocking : r.issueNonBlocking}</span>
        <span className={`${s.chip} ${i.state === 'open' ? '' : s.chipOk}`}>{i.state === 'open' ? r.issueOpen : r.issueResolved}</span>
      </div>
      {i.suspends_approval_id && <p className={s.muted}>{r.issueSuspends}</p>}
      {i.resolution && <p className={s.bidi}>{i.resolution}</p>}
      {i.state === 'open' && (
        <form className={s.row} onSubmit={(e) => { e.preventDefault(); act(key, () => api('POST', `reviews/${paperId}/issues/${i.id}/resolve`, { resolution: res }), t.feedback.issueResolved) }}>
          <label className={s.field}><span>{r.resolution}</span><input value={res} onChange={(e) => setRes(e.target.value)} /></label>
          <ActionButton type="submit" className={s.secondary} pending={busy === key} pendingLabel={t.feedback.saving} disabled={!res.trim() || !!busy}>{r.resolveIssue}</ActionButton>
          <Msg m={msg[key]} />
        </form>
      )}
    </li>
  )
}

function Recommend({ t, r, act, busy, paperId, msg }) {
  const [f, setF] = useState({ recommendation: 'approve', reason: '' })
  return (
    <Section id="rc-h" title={r.recommendHeading}>
      <p className={s.muted}>{r.recommendIntro}</p>
      <form className={s.form} onSubmit={async (e) => { e.preventDefault(); const x = await act('rec', () => api('POST', `reviews/${paperId}/recommendation`, f), t.feedback.recommended); if (x.ok) setF({ ...f, reason: '' }) }}>
        <label className={s.field}><span>{r.recommendChoose}</span>
          <select value={f.recommendation} onChange={(e) => setF({ ...f, recommendation: e.target.value })}>{Object.entries(r.recommendOptions).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className={s.field}><span>{r.recommendReason}</span><textarea value={f.reason} maxLength={2000} onChange={(e) => setF({ ...f, reason: e.target.value })} /></label>
        <div><ActionButton type="submit" className={s.secondary} pending={busy === 'rec'} pendingLabel={t.feedback.saving} disabled={!f.reason.trim() || !!busy}>{r.recommend}</ActionButton></div>
        <Msg m={msg.rec} />
      </form>
    </Section>
  )
}

function InstitutionBox({ d, t, r, institutions, act, busy, paperId, msg, isAdmin, instName, lang }) {
  const i = d.institution
  const [f, setF] = useState({ inst: i.institution_id || '', unit: i.unit_id || '' })
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the server on mount
  useEffect(() => { setF({ inst: i.institution_id || '', unit: i.unit_id || '' }) }, [i.institution_id, i.unit_id])
  const chosen = institutions.find((x) => x.id === f.inst)
  return (
    <Section collapsible expanded={!i.eligible} id="in-h" title={r.institutionHeading}>
      <Dl rows={[[r.institutionSubmitted, [i.submitted_university, i.submitted_faculty].filter(Boolean).join(' / ')]]} />
      {i.institution_id
        ? <p>{r.institutionResolved}: <strong className={s.bidi}>{instName(i)}</strong> · {t.queue.institutionBasis[i.basis] || ''}<br />{i.eligible ? r.institutionEligible : r.institutionNotEligible}</p>
        : <p>{i.basis === 'reviewer_none' ? t.queue.institutionBasis.reviewer_none : r.institutionUnresolved}</p>}
      <p className={s.muted}>{r.unit}: {i.unit_id ? <span className={s.bidi}>{(lang === 'ar' && i.unit_name_ar) || i.unit_name_en}{i.unit_verification === 'verified' ? '' : ` (${r.unitUnverified})`}</span> : r.unitNone}</p>
      {isAdmin && (
        <form className={s.form} onSubmit={(e) => { e.preventDefault(); act('inst', () => api('POST', `reviews/${paperId}/institution`, f.inst === 'none' ? { none: true } : { institutionId: f.inst || null, unitId: f.unit || null }), t.feedback.institutionSaved) }}>
          <label className={s.field}><span>{r.chooseInstitution}</span>
            <select value={f.inst} onChange={(e) => setF({ inst: e.target.value, unit: '' })}>
              <option value="">{r.notSelected}</option><option value="none">{r.noInstitution}</option>
              {institutions.map((x) => <option key={x.id} value={x.id}>{instName(x)}</option>)}
            </select></label>
          {chosen && chosen.units.length > 0 && (
            <label className={s.field}><span>{r.chooseUnit}</span>
              <select value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })}>
                <option value="">{r.notSelected}</option>{chosen.units.map((u) => <option key={u.id} value={u.id}>{u.name_en || u.name_ar}</option>)}
              </select></label>
          )}
          <div><ActionButton type="submit" className={s.secondary} pending={busy === 'inst'} pendingLabel={t.feedback.saving} disabled={!f.inst || !!busy}>{r.saveInstitution}</ActionButton></div>
          <Msg m={msg.inst} />
        </form>
      )}
    </Section>
  )
}

function LegacyBox({ d, t, r, act, busy, paperId, msg }) {
  const [f, setF] = useState({ setting: d.review.legacy_setting || 'hold', note: '' })
  return (
    <Section id="lg-h" title={r.legacyHeading}>
      <p className={s.muted}>{r.legacyIntro}</p>
      <form className={s.form} onSubmit={async (e) => { e.preventDefault(); const x = await act('legacy', () => api('POST', `reviews/${paperId}/legacy-setting`, f), t.feedback.legacySaved); if (x.ok) setF({ ...f, note: '' }) }}>
        <label className={s.field}><span>{r.legacyChoose}</span>
          <select value={f.setting} onChange={(e) => setF({ ...f, setting: e.target.value })}>{Object.entries(r.legacyOptions).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className={s.field}><span>{r.legacyNote}</span><textarea value={f.note} maxLength={2000} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
        <div><ActionButton type="submit" className={s.secondary} pending={busy === 'legacy'} pendingLabel={t.feedback.saving} disabled={!f.note.trim() || !!busy}>{r.saveLegacy}</ActionButton></div>
        <Msg m={msg.legacy} />
      </form>
    </Section>
  )
}

function EmbargoBox({ d, t, r, act, busy, paperId, msg }) {
  const [f, setF] = useState({ until: d.review.embargo_until || '', note: '' })
  return (
    <Section collapsible id="em-h" title={r.embargoHeading}>
      <p className={s.muted}>{r.embargoIntro}</p>
      <form className={s.form} onSubmit={(e) => { e.preventDefault(); act('emb', () => api('POST', `reviews/${paperId}/embargo`, { until: f.until || null, note: f.note || null }), t.feedback.embargoSaved) }}>
        <label className={s.field}><span>{r.embargoUntil}</span><input type="date" value={f.until || ''} onChange={(e) => setF({ ...f, until: e.target.value })} /></label>
        <label className={s.field}><span>{r.embargoNote}</span><input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
        <div className={s.row}>
          <ActionButton type="submit" className={s.secondary} pending={busy === 'emb'} pendingLabel={t.feedback.saving} disabled={!f.until || !!busy}>{r.saveEmbargo}</ActionButton>
          {d.review.embargo_until && <ActionButton className={s.secondary} pending={busy === 'emb-clear'} pendingLabel={t.feedback.saving} disabled={!!busy} onClick={() => { setF({ until: '', note: '' }); act('emb-clear', () => api('POST', `reviews/${paperId}/embargo`, { until: null, note: null }), t.feedback.embargoCleared) }}>{r.clearEmbargo}</ActionButton>}
        </div>
        <Msg m={msg.emb || msg['emb-clear']} />
      </form>
    </Section>
  )
}

function Eligibility({ d, t, r }) {
  const e = d.eligibility
  const list = (arr) => <ul>{(arr || []).map((c) => <li key={c}>{r.reasons[c] || c}</li>)}</ul>
  return (
    <Section id="el-h" title={r.eligibilityHeading}>
      <p className={s.muted}>{r.eligibilityIntro}</p>
      {d.public_url && <p><strong>{r.publicLinkLabel}:</strong> <a href={d.public_url} target="_blank" rel="noopener noreferrer" dir="ltr">{r.publicLinkOpen}</a></p>}
      {!d.public_url && e.record_public && d.public_site_enabled === false && <p className={s.muted}>{r.publicLinkOff}</p>}
      <p><strong>{r.eligibilityRecord}:</strong> {e.record_public && d.public_site_enabled ? r.eligibilityAllowed : r.eligibilityBlocked}</p>
      {!e.record_public && list(e.reasons)}
      <p><strong>{r.eligibilityFulltext}:</strong> {e.fulltext_public && d.public_site_enabled ? r.eligibilityAllowed : r.eligibilityBlocked}</p>
      {!e.fulltext_public && list(e.fulltext_reasons)}
    </Section>
  )
}

function Assignments({ d, t, r, staff, act, busy, paperId, msg }) {
  const [v, setV] = useState('')
  const assigned = new Set((d.assignments || []).map((a) => a.volunteer_id))
  const options = staff.filter((u) => u.role === 'volunteer' && u.active && !assigned.has(u.user_id))
  return (
    <Section collapsible id="as-h" title={r.assignmentsHeading}>
      {(d.assignments || []).length === 0 && <p>{r.assignmentsNone}</p>}
      <ul className={s.list}>{(d.assignments || []).map((a) => (
        <li key={a.volunteer_id} className={s.item}><span dir="ltr">{a.email}</span>{' '}
          <ActionButton className={s.link} pending={busy === `end:${a.volunteer_id}`} pendingLabel={t.feedback.saving} disabled={!!busy} onClick={() => act(`end:${a.volunteer_id}`, () => api('POST', `reviews/${paperId}/assignments/${a.volunteer_id}/end`, {}), t.feedback.unassigned)}>{r.endAssignment}</ActionButton>
          <Msg m={msg[`end:${a.volunteer_id}`]} /></li>))}</ul>
      <form className={s.form} onSubmit={async (e) => { e.preventDefault(); const x = await act('assign', () => api('POST', `reviews/${paperId}/assignments`, { volunteerId: v }), t.feedback.assigned); if (x.ok) setV('') }}>
        <label className={s.field}><span>{r.chooseVolunteer}</span>
          <select value={v} onChange={(e) => setV(e.target.value)}><option value="">{r.notSelected}</option>{options.map((u) => <option key={u.user_id} value={u.user_id}>{u.email}</option>)}</select></label>
        <div><ActionButton type="submit" className={s.secondary} pending={busy === 'assign'} pendingLabel={t.feedback.saving} disabled={!uuidRe.test(v) || !!busy}>{r.assign}</ActionButton></div>
        <Msg m={msg.assign} />
      </form>
    </Section>
  )
}

function Documents({ t, r, paperId }) {
  const file = useOpenFile(paperId, t)
  return (
    <Section id="dm-h" title={r.documentsHeading}>
      <ActionButton className={s.secondary} pending={file.opening} pendingLabel={r.opening} onClick={file.open}>{r.openOriginal}</ActionButton>
      {file.link && <p><a href={file.link} target="_blank" rel="noopener noreferrer">{t.feedback.openFile}</a></p>}
      {file.error && <p role="alert" className={s.error}>{file.error}</p>}
    </Section>
  )
}
