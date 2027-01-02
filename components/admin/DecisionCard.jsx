'use client'

// The decision on one submission. The current state is stated where the
// buttons are. A press shows progress on the pressed button, then the new
// state here and a short message; a failure says why and what to do next.
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { REVIEW_ACTIONS } from '../../lib/i18nReviewActions'
import { KNOWLEDGE_MESSAGES } from '../../lib/i18nKnowledge'
import { DELETION } from '../../lib/i18nDeletion'
import { api } from '../../lib/admin/adminClient'
import { setArrival } from '../../lib/admin/adminCache'
import { errorText } from './AdminProvider'
import { useToast } from './Toasts'
import { ActionButton, ConfirmDialog, Icon } from './ui'
import useOpenFile from './useOpenFile'
import { blockerText } from './blockers'
import s from './admin.module.css'
import f from './feedback.module.css'

const resultOf = (decision) => (decision === 'reopen' ? 'pending' : decision)
// A second tap on the screen that follows "Approve and next" must not approve
// that study too, so its buttons wait a moment.
const ARRIVAL_HOLD_MS = 700

export default function DecisionCard({
  d, t, locale, paperId, isAdmin, reload, apply, busy, setBusy, detailsOpen, onToggleDetails, onOpenSection,
  deleting, onDelete, deleteButton, knowledgeEnabled, onTell, fileNotice, waiting, arrived,
}) {
  const r = t.review
  const a = REVIEW_ACTIONS[locale]
  const toast = useToast()
  const router = useRouter()
  const [step, setStep] = useState(null) // 'authority' | 'version'
  const [confirm, setConfirm] = useState(null) // 'declined' | 'withdrawn'
  const [version, setVersion] = useState('')
  const [authorityNote, setAuthorityNote] = useState('')
  const [problem, setProblem] = useState(null) // { text, list, retry }
  const [decidedHere, setDecidedHere] = useState(false)
  // The press in progress is "Approve and next"; saved, and about to move on.
  const [thenNext, setThenNext] = useState(false)
  const [advancing, setAdvancing] = useState(false)
  const [held, setHeld] = useState(arrived)
  // Fixed when the card appears, so a late list never moves the buttons.
  const [offerNext] = useState(() => !!waiting.next)
  const [scrolledPast, setScrolledPast] = useState(false)
  const card = useRef(null)
  const head = useRef(null)
  const body = useRef(null)
  const bar = useRef(null)
  const approveButton = useRef(null)
  const nextButton = useRef(null)
  const stepBox = useRef(null)
  const problemBox = useRef(null)
  const file = useOpenFile(paperId, t)

  const status = d.review.status
  const inEffect = !!d.states.publication_approved
  const isPublic = !!(d.public_site_enabled && d.eligibility?.record_public)
  const stale = status === 'approved' && !inEffect
  const fullText = d.evidence?.setting === 'record_abstract_fulltext'
  const versions = (d.documents?.versions || []).filter((v) => ['proposed', 'approved'].includes(v.state))
  const chosen = version || (versions.length === 1 ? versions[0].id : '')
  const needsAuthority = d.submitter?.claimed_role === 'authorized_depositor' && !d.review.authority_verified_at
  // The one forward step from this state: approve, reopen, or nothing left.
  const primary = status === 'withdrawn' ? 'reopen' : status === 'approved' && inEffect ? null : 'approved'
  const next = waiting.next
  // Only for a study still undecided: reversing a refusal is not part of a run.
  const canAdvance = offerNext && primary === 'approved' && !['approved', 'declined'].includes(status) && !!next
  const decided = decidedHere && status !== 'pending' && !advancing
  const locked = !!busy || held || advancing
  const working = busy.startsWith('decide:') ? busy.slice(7) : ''

  const tone = status === 'approved' ? (stale ? 'wait' : 'ok') : status === 'declined' ? 'bad' : status === 'withdrawn' ? 'muted' : 'wait'
  const icon = status === 'approved' ? (stale ? 'alert' : 'check') : status === 'declined' ? 'cross' : status === 'withdrawn' ? 'archive' : 'clock'
  const title = stale ? t.queue.changedSinceApproval : t.status[status]
  const sub = isPublic ? r.isPublic : d.refreshing && status === 'approved' ? a.checking : r.notPublic
  const reasons = status === 'approved' && !isPublic && !d.refreshing ? d.eligibility?.reasons || [] : []
  const fmt = (x) => new Date(x).toLocaleString(locale === 'ar' ? 'ar-SD-u-nu-latn' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })
  const when = decidedHere ? a.justNow
    : status === 'pending' ? (d.paper.submitted_at ? a.submitted(fmt(d.paper.submitted_at)) : null)
      : d.review.status_changed_at ? a.updated(fmt(d.review.status_changed_at)) : null

  // Known requirements, before anyone presses Approve. The two that the
  // Approve press walks through itself are not listed.
  const blockers = isAdmin && primary === 'approved' && !d.preconditions.ok
    ? (d.preconditions.failures || []).filter((x) => x.code !== 'dissemination_copy_required' && !(x.code === 'authority_unverified' && needsAuthority))
    : []
  const sectionFor = (code) => ({
    metadata_not_confirmed: 'md-h', metadata_incomplete: 'ck-h', institution_unresolved: 'in-h', institution_not_eligible: 'in-h',
    permission_not_supported: d.acceptance?.legacy ? 'lg-h' : 'ev-h', blocking_issue_open: 'issues-h',
  })[code]

  async function undo(revision) {
    setBusy('decide:reopen')
    const res = await api('POST', `reviews/${paperId}/decision`, { decision: 'reopen', reason: null, expectedRevision: revision, disseminationVersionId: null })
    if (res.ok) {
      apply({ status: 'pending', revision: res.data?.revision })
      waiting.refresh()
      toast.show({ id: 'decision', text: a.saved.reopen, detail: a.reopened })
    } else toast.show({ id: 'decision', tone: 'error', text: errorText(t, res) })
    await reload()
    setBusy('')
  }

  // The change is saved: show it at once, then fetch the full record.
  async function settle(decision, data, { previous, wasPublic, fresh, recovered, goNext }) {
    const target = goNext ? next : null
    apply({ status: data?.status || resultOf(decision), revision: data?.revision })
    setConfirm(null); setStep(null); setDecidedHere(true); setBusy(''); setAdvancing(!!target)
    const message = {
      id: 'decision',
      text: a.saved[decision],
      detail: recovered ? a.savedAnyway : decision === 'reopen' ? a.reopened : wasPublic && decision !== 'approved' ? a.removed : null,
      // Only a first decision can simply be taken back.
      action: previous === 'pending' && (decision === 'declined' || decision === 'withdrawn') && data?.revision
        ? { label: a.undo, onClick: () => undo(data.revision) }
        : null,
    }
    // Moving on says it on the next screen instead.
    if (!target) toast.show(message)
    requestAnimationFrame(() => {
      const at = document.activeElement
      if (!at || at === document.body || card.current?.contains(at) || bar.current?.contains(at)) head.current?.focus({ preventScroll: true })
    })
    const now = fresh || await reload()
    // Only a study that is now public is left behind. Anything else stays on
    // screen, where it says why.
    if (target && now?.states?.publication_approved && now.eligibility?.record_public) {
      const study = now.paper
      setArrival({
        to: target.paper_id,
        from: { id: paperId, title: (locale === 'ar' && study.title_ar) || study.title || study.title_ar || t.queue.untitled, publicUrl: now.public_url || null },
      })
      router.push(`/admin/review/${target.paper_id}`)
      return
    }
    setAdvancing(false)
    if (target) toast.show(message)
    waiting.refresh()
    if (!now) {
      toast.show({ id: 'refresh', tone: 'error', text: t.feedback.refreshFailed, action: { label: t.feedback.reload, onClick: reload } })
      return
    }
    if (decision === 'approved') {
      const live = now.public_site_enabled && now.eligibility?.record_public
      toast.show({ ...message, detail: recovered ? a.savedAnyway : live ? a.publicNow : a.notPublicYet, action: now.public_url ? { label: a.view, href: now.public_url } : null })
    }
  }

  async function decide(decision, { confirmed = false, goNext = false } = {}) {
    if (locked) return
    const previous = status
    if (previous === 'approved' && (decision === 'declined' || decision === 'withdrawn') && !confirmed) { setConfirm(decision); return }
    setThenNext(goNext)
    if (decision === 'approved' && needsAuthority) { setStep('authority'); return }
    if (decision === 'approved' && fullText && !chosen) { setStep('version'); return }
    const request = {
      decision, reason: decision === 'declined' ? a.decline : decision === 'withdrawn' ? a.archive : null,
      expectedRevision: d.revision, disseminationVersionId: decision === 'approved' && fullText ? chosen : null,
    }
    const wasPublic = isPublic
    setBusy(`decide:${decision}`); setProblem(null)
    const res = await api('POST', `reviews/${paperId}/decision`, request)
    if (res.ok) { await settle(decision, res.data, { previous, wasPublic, goNext }); return }
    if (res.status === 0 || res.status >= 500) {
      // The answer was lost or broken: the change may have been saved. Read
      // the record before saying what happened.
      const now = await reload()
      if (now && now.review.status === resultOf(decision) && now.revision !== request.expectedRevision) {
        await settle(decision, { status: now.review.status, revision: now.revision }, { previous, wasPublic, fresh: now, recovered: true })
        return
      }
      setProblem({ text: !now ? a.unconfirmed : res.status === 0 ? a.nothingChanged : errorText(t, res), retry: { decision, confirmed, goNext } })
    } else {
      setProblem({ text: errorText(t, res), list: (res.data?.failures || []).map((x) => ({ code: x.code, text: blockerText(r, x, t.scorecard.sep) })) })
      if (res.data?.reason === 'stale_revision') await reload()
    }
    setConfirm(null); setBusy('')
  }

  async function saveAuthority(e) {
    e.preventDefault()
    if (busy) return
    setBusy('auth'); setProblem(null)
    const res = await api('POST', `reviews/${paperId}/authority`, { verified: true, note: authorityNote })
    if (!res.ok) { setProblem({ text: errorText(t, res) }); setBusy(''); return }
    await reload()
    setBusy(''); setStep(null); setAuthorityNote('')
    toast.show({ id: 'decision', text: a.authoritySaved })
    requestAnimationFrame(() => (thenNext ? nextButton : approveButton).current?.focus())
  }

  async function useOriginal() {
    if (busy) return
    setBusy('des'); setProblem(null)
    const res = await api('POST', `reviews/${paperId}/documents`, { origin: 'original_reviewed' })
    if (!res.ok) { setProblem({ text: errorText(t, res) }); setBusy(''); return }
    await reload()
    setBusy('')
    toast.show({ id: 'decision', text: a.originalSaved })
  }

  // A step or an error opened from the phone bar is brought into view.
  useEffect(() => { stepBox.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [step])
  useEffect(() => { problemBox.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [problem])

  // On a phone, once the buttons have scrolled out of sight, the forward step
  // stays reachable at the bottom of the screen.
  useEffect(() => {
    const el = body.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    // The deep bottom margin counts everything below the screen as in view, so a
    // jump straight past the card is noticed as well as a scroll.
    const observer = new IntersectionObserver(([x]) => setScrolledPast(!x.isIntersecting && x.boundingClientRect.top < 0), { rootMargin: '-72px 0px 100000px 0px' })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (!held) return
    const timer = setTimeout(() => setHeld(false), ARRIVAL_HOLD_MS)
    return () => clearTimeout(timer)
  }, [held])
  // Once this one is settled, the phone bar offers the next instead.
  const barMovesOn = !!next && (decided || !primary)
  const barShown = scrolledPast && isAdmin && (!!primary || barMovesOn) && !advancing && !step && !confirm && !deleting
  useEffect(() => {
    if (!barShown) return
    const root = document.documentElement
    root.style.setProperty('--admin-bar-h', '4.5rem')
    return () => root.style.removeProperty('--admin-bar-h')
  }, [barShown])

  // Used by the card and by the phone bar.
  const forward = primary === 'reopen'
    ? { pending: working === 'reopen', pendingLabel: a.reopening, onClick: () => decide('reopen'), children: a.reopen }
    : { pending: working === 'approved' && !thenNext, pendingLabel: a.approving, onClick: () => decide('approved'), children: stale ? a.approveAgain : a.approve }
  const onward = { pending: working === 'approved' && thenNext, pendingLabel: a.approving, onClick: () => decide('approved', { goNext: true }), children: a.approveNext }

  return (
    <section ref={card} className={f.decision} data-tone={tone} data-section="decision" aria-label={a.actions}>
      <div ref={head} tabIndex={-1} className={f.status}>
        <span className={f.statusIcon} key={`${status}${inEffect}`} data-fresh={decidedHere || undefined}><Icon name={icon} /></span>
        <div className={f.statusText}>
          <h2 className={f.statusTitle}>{title}</h2>
          <p className={f.statusSub}>{sub}</p>
          {reasons.length > 0 && <><p className={f.statusWhen}>{a.whyNotPublic}</p><ul className={f.reasons}>{reasons.map((c) => <li key={c}>{r.reasons[c] || c}</li>)}</ul></>}
          {when && <p className={f.statusWhen}>{when}</p>}
        </div>
      </div>

      <div ref={body} className={f.body}>
        {fileNotice}

        {blockers.length > 0 && !problem?.list?.length && !step && (
          <div className={f.blockers}>
            <p>{a.blocked}</p>
            <ul>{blockers.map((x) => (
              <li key={x.code}><span>{blockerText(r, x, t.scorecard.sep)}</span>
                {sectionFor(x.code) && <button type="button" className={s.link} onClick={() => onOpenSection(sectionFor(x.code))}>{a.resolve}</button>}
              </li>
            ))}</ul>
          </div>
        )}

        {problem && (
          <div ref={problemBox} className={f.problem} role="alert">
            <Icon name="alert" />
            <div>
              <p>{problem.text}</p>
              {problem.list?.length > 0 && <ul>{problem.list.map((x) => <li key={x.code}>{x.text}{sectionFor(x.code) && <> <button type="button" className={s.link} onClick={() => onOpenSection(sectionFor(x.code))}>{a.resolve}</button></>}</li>)}</ul>}
              {problem.retry && <button type="button" className={s.link} disabled={locked} onClick={() => decide(problem.retry.decision, { confirmed: problem.retry.confirmed, goNext: problem.retry.goNext })}>{t.retry}</button>}
            </div>
          </div>
        )}

        {step === 'authority' && (
          <form ref={stepBox} className={f.step} onSubmit={saveAuthority}>
            <p className={f.stepTitle}>{a.authorityTitle}</p>
            <label className={s.field}><span>{a.authorityPrompt}</span><input autoFocus value={authorityNote} maxLength={2000} onChange={(e) => setAuthorityNote(e.target.value)} /></label>
            <div className={f.stepActions}>
              <ActionButton type="submit" className={s.primary} pending={busy === 'auth'} pendingLabel={a.saving} disabled={!!busy || !authorityNote.trim()}>{a.verifyAuthority}</ActionButton>
              <button type="button" className={s.secondary} disabled={!!busy} onClick={() => setStep(null)}>{t.cancel}</button>
            </div>
          </form>
        )}

        {step === 'version' && (
          <div ref={stepBox} className={f.step}>
            <p className={f.stepTitle}>{a.versionTitle}</p>
            {versions.length === 0 ? <p>{a.reviewOriginal}</p> : (
              <label className={s.field}><span>{r.decideDissemination}</span>
                <select value={chosen} onChange={(e) => setVersion(e.target.value)}>
                  <option value="">{r.decideDisseminationNone}</option>
                  {versions.map((v) => <option key={v.id} value={v.id}>{r.versionOrigins[v.origin]} · {(v.sha256 || '').slice(0, 10)}</option>)}
                </select>
              </label>
            )}
            <div className={f.stepActions}>
              <ActionButton className={s.secondary} pending={file.opening} pendingLabel={r.opening} onClick={file.open}>{r.openOriginal}</ActionButton>
              {versions.length === 0
                ? <ActionButton className={s.primary} pending={busy === 'des'} pendingLabel={r.designating} disabled={!!busy} onClick={useOriginal}>{a.useOriginal}</ActionButton>
                : <ActionButton className={s.primary} pending={working === 'approved'} pendingLabel={a.approving} disabled={locked || !chosen} onClick={() => decide('approved', { goNext: thenNext && !!next })}>{thenNext && next ? a.approveNext : a.approve}</ActionButton>}
              <button type="button" className={s.secondary} disabled={!!busy} onClick={() => setStep(null)}>{t.cancel}</button>
            </div>
            {file.link && <p><a href={file.link} target="_blank" rel="noopener noreferrer">{t.feedback.openFile}</a></p>}
            {file.error && <p role="alert" className={s.error}>{file.error}</p>}
          </div>
        )}

        {isAdmin && !step && (
          <div className={f.actions}>
            {canAdvance && <ActionButton ref={nextButton} data-primary className={s.primary} disabled={locked} {...onward} />}
            {primary && <ActionButton ref={approveButton} data-primary={!canAdvance || undefined} data-wide className={canAdvance ? s.secondary : s.primary} disabled={locked} {...forward} />}
            {!primary && d.public_url && <a data-primary className={f.primaryLink} href={d.public_url} target="_blank" rel="noopener noreferrer">{r.publicLinkOpen}</a>}
            {!primary && onTell && <button type="button" data-primary className={s.secondary} onClick={onTell}>{a.tell}</button>}
            {status !== 'withdrawn' && status !== 'declined' && (
              <ActionButton className={primary ? s.secondary : f.quiet} pending={working === 'declined' && !confirm} pendingLabel={a.declining} disabled={locked} onClick={() => decide('declined')}>{a.decline}</ActionButton>
            )}
            {status !== 'withdrawn' && (
              <ActionButton className={primary ? s.secondary : f.quiet} pending={working === 'withdrawn' && !confirm} pendingLabel={a.archiving} disabled={locked} onClick={() => decide('withdrawn')}>{a.archive}</ActionButton>
            )}
          </div>
        )}

        {advancing && <p role="status" className={f.checking}><span className={f.spinner} aria-hidden="true" />{a.openingNext}</p>}
        {decided && next && (
          <Link className={f.next} href={`/admin/review/${next.paper_id}`} onNavigate={() => setArrival({ to: next.paper_id })}>
            <span><small>{a.next}</small><strong>{next.title || next.title_ar || t.queue.untitled}</strong></span>
            <Icon name="forward" />
          </Link>
        )}
        {decided && !next && waiting.known && !waiting.failed && <p className={s.muted}>{a.noneWaiting}</p>}
      </div>

      <div className={f.utility}>
        <button type="button" className={f.disclose} aria-expanded={detailsOpen} aria-controls="review-edit" onClick={onToggleDetails}>
          {detailsOpen ? a.done : a.edit}<Icon name="chevron" />
        </button>
        {isAdmin && knowledgeEnabled && <Link className={f.utilityLink} href={`/admin/review/${paperId}/article`}>{KNOWLEDGE_MESSAGES[locale].link}</Link>}
        {isAdmin && <button type="button" ref={deleteButton} className={`${s.dangerLink} ${f.utilityEnd}`} disabled={!!busy} aria-expanded={deleting} onClick={onDelete}>{DELETION[locale].delete}</button>}
      </div>

      <ConfirmDialog open={!!confirm} title={confirm === 'withdrawn' ? a.archiveTitle : a.declineTitle} body={a.removePublic}
        confirmLabel={a.confirm} cancelLabel={t.cancel} pending={!!working} pendingLabel={confirm === 'withdrawn' ? a.archiving : a.declining}
        onConfirm={() => decide(confirm, { confirmed: true })} onCancel={() => setConfirm(null)} />

      {barShown && (
        <div ref={bar} className={f.quickBar} data-quick-bar>
          <span className={f.quickStatus}>{title}</span>
          {barMovesOn
            ? <Link data-primary className={f.primaryLink} href={`/admin/review/${next.paper_id}`} onNavigate={() => setArrival({ to: next.paper_id })}>{a.nextWaiting(waiting.count)}</Link>
            : <ActionButton data-primary className={s.primary} disabled={locked} {...(canAdvance ? onward : forward)} />}
        </div>
      )}
    </section>
  )
}
