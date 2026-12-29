'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { REVIEW_ACTIONS } from '../../lib/i18nReviewActions'
import { KNOWLEDGE_MESSAGES } from '../../lib/i18nKnowledge'
import { api } from '../../lib/admin/adminClient'
import { useAdmin, errorText } from './AdminProvider'
import { DeletePanel, DeletedNotice } from './AdminDeletion'
import { DELETION } from '../../lib/i18nDeletion'
import TellAuthor from './TellAuthor'
import HiddenContentNotice from './HiddenContentNotice'
import s from './admin.module.css'

const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function Section({ id, title, children, collapsible = false, expanded = false }) {
  if (collapsible) return <details className={s.section} open={expanded} data-section={id}><summary className={s.summary}><h2 id={id} className={s.summaryHeading}>{title}</h2></summary><div className={s.sectionBody}>{children}</div></details>
  return <section className={s.section} aria-labelledby={id} data-section={id}><h2 id={id} className={s.h2}>{title}</h2>{children}</section>
}
function Msg({ m }) {
  if (!m) return null
  return <p role={m.ok ? 'status' : 'alert'} className={m.ok ? s.ok : s.error}>{m.text}</p>
}
function Dl({ rows }) {
  return <dl className={s.dl}>{rows.filter((r) => r[1] !== undefined && r[1] !== null && r[1] !== '').map(([k, val]) => (<div key={k} style={{ display: 'contents' }}><dt>{k}</dt><dd className={s.bidi}>{val}</dd></div>))}</dl>
}

export default function AdminReview({ paperId, knowledgeEnabled = false }) {
  const { me, t, locale } = useAdmin()
  const r = t.review
  const isAdmin = me.role === 'administrator'
  const [d, setD] = useState(null)
  const [err, setErr] = useState(null)
  const [institutions, setInstitutions] = useState([])
  const [staff, setStaff] = useState([])
  const [msg, setMsg] = useState({})
  const [busy, setBusy] = useState('')
  const [editing, setEditing] = useState(false)
  // null | 'confirm' | { purgeAfter, title } once deleted
  const [deletion, setDeletion] = useState(null)
  const [notice, setNotice] = useState('')
  const deleteButton = useRef(null)
  const a = REVIEW_ACTIONS[locale]
  const fmt = (x) => (x ? new Date(x).toLocaleString(locale === 'ar' ? 'ar-SD-u-nu-latn' : 'en-GB') : '')
  const instName = (i) => (locale === 'ar' && i?.name_ar) || i?.name_en

  const load = useCallback(async () => {
    const res = await api('GET', `reviews/${paperId}`)
    if (!res.ok) { setErr(res); return }
    setErr(null); setD(res.data)
  }, [paperId])
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the server on mount
  useEffect(() => { load() }, [load])
  useEffect(() => {
    api('GET', 'institutions').then((x) => x.ok && setInstitutions(x.data))
    if (isAdmin) api('GET', 'staff').then((x) => x.ok && setStaff(x.data))
  }, [isAdmin])

  const say = (k, m) => setMsg((p) => ({ ...p, [k]: m }))
  // One action: run, show the result under its own section, reload.
  const act = async (key, fn, okText) => {
    setBusy(key); say(key, null)
    const res = await fn()
    setBusy('')
    if (res.ok) { await load(); say(key, { ok: true, text: okText || t.saved }) }
    else {
      say(key, { ok: false, text: errorText(t, res) })
      if (res.data?.reason === 'stale_revision') { await load(); say(key, { ok: false, text: t.errors.stale_revision }) }
    }
    return res
  }

  if (deletion && deletion !== 'confirm') {
    return <DeletedNotice paperId={paperId} t={t} locale={locale} info={deletion}
      onRestored={async () => { await load(); setDeletion(null); setNotice(DELETION[locale].restoredBody) }} />
  }
  if (err) return <div><Link href="/admin">{t.back}</Link><p role="alert" className={s.error}>{errorText(t, err)}</p></div>
  if (!d) return <p className={s.muted} role="status">{t.loading}</p>

  const p = d.paper
  const openIssues = d.issues.filter((i) => i.state === 'open')
  const isLegacy = !!d.acceptance?.legacy
  const fullText = d.evidence?.setting === 'record_abstract_fulltext'

  return (
    <div>
      <p><Link href="/admin" className={s.back}>{t.back}</Link></p>
      <h1 className={`${s.h1} ${s.bidi}`}>{p.title || p.title_ar || t.queue.untitled}</h1>
      <div className={s.reviewOverview}>
        <p className={s.statusLine}>{d.public_site_enabled && d.eligibility?.record_public ? r.isPublic : r.notPublic}</p>
        <p className={s.muted}>{t.status[d.review.status]}</p>
        <nav className={s.quickLinks} aria-label={r.reviewNavigation}>
          {isAdmin && knowledgeEnabled && <Link href={`/admin/review/${paperId}/article`}>{KNOWLEDGE_MESSAGES[locale].link}</Link>}
          {d.public_url && <a href={d.public_url} target="_blank" rel="noopener noreferrer">{r.publicLinkOpen}</a>}
        </nav>
      </div>

      {notice && <p role="status" className={s.ok}>{notice}</p>}
      {d.follow_up && (
        <div className={s.banner}>
          <p style={{ margin: 0 }}>{r.followUp}</p>
          {isAdmin && d.submitter?.email && (
            <p style={{ margin: 'var(--space-2) 0 0' }}>
              <a className={s.mail} href={`mailto:${encodeURIComponent(d.submitter.email).replace('%40', '@')}?subject=${encodeURIComponent(r.followUpSubject)}`}>{r.followUpEmail}</a>
              <span className={s.address} dir="ltr">{d.submitter.email}</span>
            </p>
          )}
        </div>
      )}

      {isAdmin && fullText && <HiddenContentNotice key={paperId} r={r} paperId={paperId} />}
      {isAdmin && d.public_url && d.public_site_enabled && <TellAuthor {...{ r, locale }} paper={p} submitter={d.submitter} publicUrl={d.public_url} />}

      {isAdmin && <Decide key={`${paperId}:${d.revision}`} {...{ d, t, r, act, busy, paperId, msg, fullText, a }} onEdit={() => setEditing(x => !x)} editing={editing}
        deleteLabel={DELETION[locale].delete} deleteButton={deleteButton} deleting={deletion === 'confirm'}
        onDelete={() => { setNotice(''); setDeletion('confirm') }} />}
      {isAdmin && deletion === 'confirm' && <DeletePanel paperId={paperId} t={t} locale={locale}
        onCancel={() => { setDeletion(null); deleteButton.current?.focus() }}
        onDeleted={(info) => setDeletion(info)} />}
      {!editing && <>
        <Section id="summary-h" title={d.states.confirmed ? r.metadataHeading : r.unconfirmedHeading}>
          <Dl rows={[[r.labels.title_ar,p.title_ar],[r.labels.year,p.year],[r.labels.university,p.university],[r.labels.faculty,p.faculty],[r.labels.supervisor_name,p.supervisor_name]]} />
          {d.authors.length > 0 && <p className={s.bidi}>{d.authors.map(x=>x.name).join(locale==='ar'?'، ':', ')}</p>}
          <p className={s.bidi} style={{whiteSpace:'pre-wrap'}}>{locale==='ar' ? p.abstract_ar || p.abstract : p.abstract || p.abstract_ar}</p>
        </Section>
        <Documents {...{ d, t, r, isAdmin, act, busy, msg, say, paperId, fullText, fmt }} compact />
        {!d.preconditions.ok && <p className={s.banner}>{a.blocked}</p>}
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

          <Documents {...{ d, t, r, isAdmin, act, busy, msg, say, paperId, fullText, fmt }} compact />

          {openIssues.length > 0 && <div role="status">
            <ul className={s.list}>{openIssues.map(i=><IssueItem key={i.id} i={i} t={t} r={r} act={act} paperId={paperId} busy={busy}/>)}</ul>
            <Msg m={msg.issue}/>
          </div>}

          {!isAdmin && <Recommend {...{ t, r, act, busy, paperId, msg }} />}
        </div>

        <aside>
          <Section id="bl-h" title={r.blockersHeading}>
            {d.preconditions.ok ? <p className={s.ok}>{r.blockersNone}</p> : (
              <ul>{d.preconditions.failures.map((f, i) => {
                const fn = r.blockers[f.code]
                let text = f.code
                if (typeof fn === 'function') {
                  const dt = f.detail
                  text = fn(f.code === 'institution_not_eligible' ? dt : f.code === 'blocking_issue_open' ? Number(dt) : Array.isArray(dt) ? dt.map((x) => r.missing[x] || r.problems[x] || x).join(', ').replace(/\.+$/, '') : dt)
                } else if (fn) text = fn
                return <li key={i}>{text}</li>
              })}</ul>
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

function IssueItem({ i, t, r, act, paperId, busy }) {
  const [res, setRes] = useState('')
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
        <form className={s.row} onSubmit={(e) => { e.preventDefault(); act('issue', () => api('POST', `reviews/${paperId}/issues/${i.id}/resolve`, { resolution: res })) }}>
          <label className={s.field}><span>{r.resolution}</span><input value={res} onChange={(e) => setRes(e.target.value)} /></label>
          <button className={s.secondary} disabled={!res.trim() || busy === 'issue'}>{r.resolveIssue}</button>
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
      <form className={s.form} onSubmit={async (e) => { e.preventDefault(); const x = await act('rec', () => api('POST', `reviews/${paperId}/recommendation`, f)); if (x.ok) setF({ ...f, reason: '' }) }}>
        <label className={s.field}><span>{r.recommendChoose}</span>
          <select value={f.recommendation} onChange={(e) => setF({ ...f, recommendation: e.target.value })}>{Object.entries(r.recommendOptions).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className={s.field}><span>{r.recommendReason}</span><textarea value={f.reason} maxLength={2000} onChange={(e) => setF({ ...f, reason: e.target.value })} /></label>
        <div><button className={s.secondary} disabled={!f.reason.trim() || busy === 'rec'}>{r.recommend}</button></div>
        <Msg m={msg.rec} />
      </form>
    </Section>
  )
}

function Decide({ d, t, r, act, busy, paperId, msg, fullText, a, onEdit, editing, onDelete, deleteLabel, deleteButton, deleting }) {
  const [pending, setPending] = useState('')
  const [version, setVersion] = useState('')
  const [authorityNote,setAuthorityNote]=useState('')
  const versions = d.documents.versions.filter(v => ['proposed','approved'].includes(v.state))
  const chosen = version || (versions.length === 1 ? versions[0].id : '')
  const needsVersion = fullText && !chosen
  async function decide(decision, confirmed = false) {
    if (busy) return
    if (decision !== 'approved' && d.review.status === 'approved' && !confirmed) { setPending(decision); return }
    if (decision === 'approved' && d.submitter.claimed_role==='authorized_depositor' && !d.review.authority_verified_at) { setPending('authority'); return }
    if (decision === 'approved' && needsVersion) { setPending('approved'); return }
    const body = { decision, reason: decision === 'declined' ? a.decline : decision === 'withdrawn' ? a.archive : null,
      expectedRevision:d.revision, disseminationVersionId:decision === 'approved' && fullText ? chosen : null }
    const result = await act('decide', () => api('POST', `reviews/${paperId}/decision`, body), a.saved[decision])
    if (result.ok) setPending('')
  }
  return <section className={s.section} aria-label={a.actions}>
    <div className={s.row}>
      <button type="button" className={s.primary} disabled={!!busy} onClick={()=>decide('approved')}>{a.approve}</button>
      <button type="button" className={s.secondary} disabled={!!busy} onClick={()=>decide('declined')}>{a.decline}</button>
      <button type="button" className={s.secondary} disabled={!!busy} onClick={()=>decide('withdrawn')}>{a.archive}</button>
      <button type="button" className={s.secondary} aria-expanded={editing} aria-controls="review-edit" onClick={onEdit}>{editing ? a.done : a.edit}</button>
      <span className={s.actionsEnd}>
        <button type="button" ref={deleteButton} className={s.dangerLink} disabled={!!busy} aria-expanded={deleting} onClick={onDelete}>{deleteLabel}</button>
      </span>
    </div>
    {pending === 'approved' && <div className={s.form}>
      {versions.length === 0 ? <><p>{a.reviewOriginal}</p><button type="button" className={s.secondary} disabled={!!busy} onClick={()=>act('des',()=>api('POST',`reviews/${paperId}/documents`,{origin:'original_reviewed'}))}>{a.useOriginal}</button><Msg m={msg.des}/></> : <>
        <label className={s.field}><span>{r.decideDissemination}</span>
          <select value={chosen} onChange={e=>setVersion(e.target.value)}>
            <option value="">{r.decideDisseminationNone}</option>
            {versions.map(v=><option key={v.id} value={v.id}>{r.versionOrigins[v.origin]} · {(v.sha256||'').slice(0,10)}</option>)}
          </select>
        </label>
        <button type="button" className={s.primary} disabled={!!busy || !chosen} onClick={()=>decide('approved')}>{a.approve}</button>
      </>}
    </div>}
    {pending==='authority' && <form className={s.form} onSubmit={e=>{e.preventDefault();act('auth',()=>api('POST',`reviews/${paperId}/authority`,{verified:true,note:authorityNote}))}}>
      <label className={s.field}><span>{a.authorityPrompt}</span><input value={authorityNote} maxLength={2000} onChange={e=>setAuthorityNote(e.target.value)}/></label>
      <button className={s.secondary} disabled={!!busy||!authorityNote.trim()}>{a.verifyAuthority}</button><Msg m={msg.auth}/>
    </form>}
    {pending && !['approved','authority'].includes(pending) && <div className={s.banner}>
      <p>{a.removePublic}</p>
      <div className={s.row}>
        <button type="button" className={s.danger} disabled={!!busy} onClick={()=>decide(pending,true)}>{a.confirm}</button>
        <button type="button" className={s.secondary} disabled={!!busy} onClick={()=>setPending('')}>{t.cancel}</button>
      </div>
    </div>}
    <Msg m={msg.decide} />
  </section>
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
        <form className={s.form} onSubmit={(e) => { e.preventDefault(); act('inst', () => api('POST', `reviews/${paperId}/institution`, f.inst === 'none' ? { none: true } : { institutionId: f.inst || null, unitId: f.unit || null })) }}>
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
          <div><button className={s.secondary} disabled={!f.inst || busy === 'inst'}>{r.saveInstitution}</button></div>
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
      <form className={s.form} onSubmit={async (e) => { e.preventDefault(); const x = await act('legacy', () => api('POST', `reviews/${paperId}/legacy-setting`, f)); if (x.ok) setF({ ...f, note: '' }) }}>
        <label className={s.field}><span>{r.legacyChoose}</span>
          <select value={f.setting} onChange={(e) => setF({ ...f, setting: e.target.value })}>{Object.entries(r.legacyOptions).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className={s.field}><span>{r.legacyNote}</span><textarea value={f.note} maxLength={2000} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
        <div><button className={s.secondary} disabled={!f.note.trim() || busy === 'legacy'}>{r.saveLegacy}</button></div>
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
      <form className={s.form} onSubmit={(e) => { e.preventDefault(); act('emb', () => api('POST', `reviews/${paperId}/embargo`, { until: f.until || null, note: f.note || null })) }}>
        <label className={s.field}><span>{r.embargoUntil}</span><input type="date" value={f.until || ''} onChange={(e) => setF({ ...f, until: e.target.value })} /></label>
        <label className={s.field}><span>{r.embargoNote}</span><input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
        <div className={s.row}>
          <button className={s.secondary} disabled={!f.until || busy === 'emb'}>{r.saveEmbargo}</button>
          {d.review.embargo_until && <button type="button" className={s.secondary} onClick={() => { setF({ until: '', note: '' }); act('emb', () => api('POST', `reviews/${paperId}/embargo`, { until: null, note: null })) }}>{r.clearEmbargo}</button>}
        </div>
        <Msg m={msg.emb} />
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
          <button className={s.link} onClick={() => act('assign', () => api('POST', `reviews/${paperId}/assignments/${a.volunteer_id}/end`, {}))}>{r.endAssignment}</button></li>))}</ul>
      <form className={s.form} onSubmit={async (e) => { e.preventDefault(); const x = await act('assign', () => api('POST', `reviews/${paperId}/assignments`, { volunteerId: v })); if (x.ok) setV('') }}>
        <label className={s.field}><span>{r.chooseVolunteer}</span>
          <select value={v} onChange={(e) => setV(e.target.value)}><option value="">{r.notSelected}</option>{options.map((u) => <option key={u.user_id} value={u.user_id}>{u.email}</option>)}</select></label>
        <div><button className={s.secondary} disabled={!uuidRe.test(v) || busy === 'assign'}>{r.assign}</button></div>
        <Msg m={msg.assign} />
      </form>
    </Section>
  )
}

function Documents({ t, r, msg, say, paperId }) {
  async function openFile() {
    say('open',null)
    const x=await api('POST',`reviews/${paperId}/files/access`,{versionId:null})
    if(!x.ok){say('open',{ok:false,text:errorText(t,x)});return}
    window.open(x.data.url,'_blank','noopener,noreferrer')
  }
  return <Section id="dm-h" title={r.documentsHeading}>
    <button type="button" className={s.secondary} onClick={openFile}>{r.openOriginal}</button>
    <Msg m={msg.open}/>
  </Section>
}
