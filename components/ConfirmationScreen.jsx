'use client'

// The confirmation screen. Structure appears immediately, never a blank
// waiting page. While extraction runs, fields show honest shimmer
// placeholders: we don't claim to know which field is "currently being
// detected", because extraction is a single call that returns
// everything at once. Faking per-field progress on a platform built
// around "we extract, we don't invent" isn't a trade worth making.
//
// Once extraction lands, every field is inline editable, fields the
// model was unsure about are visibly flagged, and one action at the
// bottom confirms the whole thing.

import { useState, useEffect, useRef, useId, useSyncExternalStore } from 'react'
import { supabase } from '../lib/supabaseClient'
import { normalizeYear } from '../lib/extraction/applyResult'
import { isFieldVisible, needsLanguageLabel, routeByScript } from '../lib/fields/languagePairs'
import { seedResearchers } from '../lib/fields/researcherSeed'
import { validateLinkedIn } from '../lib/validation/linkedin'
import { takeReceived } from '../lib/submission/clientFlow'
import { readDeposit } from '../lib/submission/repeatDeposit'
import { deriveView } from '../lib/fields/confirmationView'
import { mark, report } from '../lib/timing'
import Button from './ui/Button'
import SubmissionKnowledgeChoice from './SubmissionKnowledgeChoice'
import { saveKnowledgeChoice, readKnowledgeChoice, forgetKnowledgeChoice } from '../lib/submission/knowledgeChoice'
import { SUBMISSION_UX } from '../lib/i18nSubmissionUX'
import { KNOWLEDGE_MESSAGES } from '../lib/i18nKnowledge'
import DraftKeeper from './DraftKeeper'
import KeepLink from './KeepLink'
import { clearDraft } from '../lib/confirm/draft'
import ShareCall from './ShareCall'
import { INVITE_MESSAGES } from '../lib/i18nInvite'
import knowledgeStyles from './research/knowledge.module.css'
import { useLocale } from './LocaleProvider'
import { dirFor, messagesFor } from '../lib/i18n'
import styles from './ConfirmationScreen.module.css'

// Extraction completes in 5-32 seconds in every production run
// measured so far (median ~16s). A flat 2500ms poll therefore spent
// most of its budget waiting on an answer that was already sitting in
// the database, and added up to 2.5s of pure lag to every submission.
//
// This backs off instead: tight while the answer is plausibly imminent,
// then relaxed so a genuinely slow run doesn't hammer a metered plan.
// Totals ~2 minutes, the same overall budget as before.
function pollDelayMs(attempt) {
  if (attempt < 10) return 600 // first 6s - covers a fast DOCX run
  if (attempt < 30) return 1200 // to ~30s - covers the median and the tail
  return 3000
}

const MAX_POLL_ATTEMPTS = 60 // ~2 minutes, then offer a real retry

// How long to wait before firing the safety-net trigger. The
// submission form already fired one with keepalive; firing a second
// immediately just put two invocations of a 300s-maxDuration function
// in flight against a CAS guard that only one could ever win. This
// gives the form's call time to land first.
const SAFETY_NET_DELAY_MS = 2500

// A paper stuck in 'processing' gets no automatic rescue from the
// safety net above, because that only fires on 'pending'. Without this,
// an abandoned extraction waits for a human to notice and click "Try
// again" - and if nobody does, it is stuck forever. So once the poll
// has run long enough that a healthy extraction would have finished,
// re-trigger periodically and let the SERVER decide whether the claim
// is actually stale. A call that arrives too early is refused cheaply
// (alreadyHandled), so this can never shorten the staleness window or
// cause a duplicate extraction.
const STUCK_RETRIGGER_AFTER_ATTEMPTS = 24 // ~30s of polling
const STUCK_RETRIGGER_EVERY_ATTEMPTS = 20 // then roughly once a minute

// title_ar and abstract_ar were extracted, stored, and returned by
// get_paper_for_confirmation from the start - but were missing from
// THIS list, so the confirmation screen never rendered them. On an
// Arabic-only paper that meant the submitter saw an empty "Title"
// field inviting them to type one, while their real (correctly
// extracted) Arabic title sat invisible in the database. See
// BUG_HISTORY.md #20 for the production evidence.
//
// Structure only; the visible labels live in lib/i18n.jsx under
// confirmation.fields, keyed by these exact keys.
//
// `dir` is the direction of the VALUE, not of the interface, and never
// follows the interface language: an English title stays LTR in the
// Arabic interface and an Arabic title stays RTL in the English one.
// Fields that may hold either script use "auto". See valueDir() for the
// one conditional case.
const METADATA_FIELDS = [
  { key: 'title', multiline: true, pair: 'title_ar', primary: true, dir: 'ltr' },
  { key: 'title_ar', multiline: true, dir: 'rtl', pair: 'title' },
  { key: 'supervisor_name', dir: 'auto' },
  { key: 'university', dir: 'auto' },
  { key: 'faculty', dir: 'auto' },
  { key: 'degree_type', dir: 'auto' },
  { key: 'year', dir: 'ltr' },
  { key: 'abstract', multiline: true, paragraphs: true, pair: 'abstract_ar', primary: true, dir: 'ltr' },
  { key: 'abstract_ar', multiline: true, paragraphs: true, dir: 'rtl', pair: 'abstract' },
]

// A primary title/abstract box is certainly English only when its Arabic
// partner is also on screen. Shown alone, it is the single fallback box
// that accepts either script (routeByScript files an Arabic entry under
// the Arabic column), so it must not force LTR onto Arabic typing.
function valueDir(field, paired) {
  return field.primary && !paired ? 'auto' : field.dir
}

function fieldLabel(field, paired, t) {
  const label = t.fields[field.key]
  return typeof label === 'string' ? label : paired ? label.paired : label.single
}

const FIELD_BY_KEY = Object.fromEntries(METADATA_FIELDS.map((f) => [f.key, f]))

function pairPartner(key) {
  return FIELD_BY_KEY[key]?.pair || null
}

// A candidate is { value, source } or, when the model strays from the
// prompt, the bare value.
function candidateText(c) {
  return typeof c === 'object' && c !== null ? String(c.value ?? '') : String(c ?? '')
}

function firstCandidateValue(entry) {
  if (!entry?.candidates?.length) return ''
  return candidateText(entry.candidates[0])
}

// The value a field should start with, given what extraction reported.
// Deliberately empty for anything not confidently found: an ambiguous
// or conflicting guess must not be silently promoted into the record
// as though it were established.
function initialValueFor(entry) {
  if (!entry) return ''
  if (entry.status === 'found') {
    return Array.isArray(entry.value) ? entry.value.join(', ') : String(entry.value ?? '')
  }
  return ''
}

function needsAttention(entry) {
  return !entry || entry.status !== 'found'
}

// Approval needs a year and an abstract in either language (migration 0015,
// review_metadata_check), although confirming does not. Said beside the
// empty field, so nobody learns it only when the record is held back.
function neededToPublish(key, values) {
  const empty = (k) => !String(values[k] || '').trim()
  if (key === 'year') return empty('year')
  if (key === 'abstract' || key === 'abstract_ar') return empty('abstract') && empty('abstract_ar')
  return false
}

const isEnter = (e) => e.key === 'Enter' && !e.nativeEvent.isComposing

// In a one-line box the phone keyboard's Go key would submit the form, which
// confirms the whole record. Here Enter only closes the keyboard.
function closeOnEnter(e) {
  if (!isEnter(e)) return
  e.preventDefault()
  e.currentTarget.blur()
}

// A browser also submits a form on Enter from a tick box. Only the Confirm
// button confirms a record.
function keepEnterFromConfirming(e) {
  if (isEnter(e) && e.target.tagName === 'INPUT') e.preventDefault()
}

// Brings a field to the middle of the screen and puts the focus on it.
function showField(el) {
  el.focus({ preventScroll: true })
  el.scrollIntoView({ block: 'center' })
}

// problem: the message for a confirm check this field failed.
function InlineField({ label, value, entry, multiline, paragraphs, dir, inputMode, onChange, disabled, emptyHint, manual, requiredNote, problem }) {
  const { locale } = useLocale()
  const t = messagesFor(locale).confirmation
  const [editing, setEditing] = useState(false)
  // Hand entry starts with every field empty on purpose. Flagging all of
  // them as "needs your attention" would read as nine errors.
  const attention = !manual && needsAttention(entry)
  // Two readings, or one that could not be confirmed, were found: "not found
  // in your paper" would contradict the note under the field.
  const unsure = entry?.status === 'conflicting' || entry?.status === 'ambiguous'
  const hint = !unsure ? emptyHint || t.emptyHint : entry.candidates?.length ? t.chooseHint : t.manual.emptyHint
  const labelId = useId()
  const buttonId = useId()
  const noteId = useId()
  const problemId = useId()
  const describedBy = [requiredNote && noteId, problem && problemId].filter(Boolean).join(' ') || undefined
  const buttonRef = useRef(null)
  const closedByKey = useRef(false)
  // Closing a box with Enter keeps the keyboard user's place.
  useEffect(() => {
    if (editing || !closedByKey.current) return
    closedByKey.current = false
    buttonRef.current?.focus({ preventScroll: true })
  }, [editing])

  const closeEditorOnEnter = (e) => {
    if (!isEnter(e)) return
    e.preventDefault()
    closedByKey.current = true
    setEditing(false)
  }
  const editor = {
    className: styles.editInput,
    value,
    dir,
    autoFocus: true,
    'aria-labelledby': labelId,
    'aria-describedby': describedBy,
    'data-problem': problem ? true : undefined,
    onChange: (e) => onChange(e.target.value),
    onBlur: () => setEditing(false),
  }

  if (disabled) {
    return (
      <div className={styles.field}>
        <h3 className={styles.fieldLabel}>{label}</h3>
        <div className={styles.shimmer} aria-hidden="true" />
        {multiline && <div className={`${styles.shimmer} ${styles.shimmerShort}`} aria-hidden="true" />}
      </div>
    )
  }

  return (
    <div className={`${styles.field} ${attention ? styles.fieldAttention : ''}`} data-attention={attention || undefined}>
      <h3 className={styles.fieldLabel} id={labelId}>
        {label}
        {attention && <span className={styles.attentionDot} role="img" aria-label={t.needsAttention} />}
      </h3>
      {requiredNote && <p id={noteId} className={styles.requiredNote}>{requiredNote}</p>}

      {editing ? (
        multiline ? (
          <span className={styles.editGrow} data-value={value}>
            <textarea {...editor} rows={4} onKeyDown={paragraphs ? undefined : closeEditorOnEnter} />
          </span>
        ) : (
          <input {...editor} inputMode={inputMode} enterKeyHint="done" onKeyDown={closeEditorOnEnter} />
        )
      ) : (
        <button type="button" ref={buttonRef} id={buttonId} className={styles.valueButton} aria-labelledby={`${labelId} ${buttonId}`} aria-describedby={describedBy} data-problem={problem ? true : undefined} onClick={() => setEditing(true)}>
          {value ? (
            // An abstract keeps its paragraphs, as the public page shows it.
            <span className={paragraphs ? `${styles.value} ${styles.paragraphs}` : styles.value} dir={dir}>{value}</span>
          ) : (
            // The old text said "Not found in your paper. Tap to add
            // it." for EVERY empty field. On a field that legitimately
            // does not exist in a one-language paper that reads as an
            // instruction, and a real submitter answered it by typing
            // a sentence explaining the absence, which then became the
            // paper's permanent title (BUG_HISTORY.md #20).
            <span className={styles.emptyValue}>{hint}</span>
          )}
          {/* Part of the name too, so what is read matches what is seen. */}
          {' '}<span className={styles.editHint}>{t.edit}</span>
        </button>
      )}
      {problem && <p id={problemId} className={styles.fieldError}>{problem}</p>}

      <FieldNote entry={entry} onPick={onChange} dir={dir} />
    </div>
  )
}

// Candidate values carry the field's own value direction ("auto" when the
// field may hold either script); sources are isolated with dir="auto" so
// "page 4" stays readable inside an Arabic sentence and vice versa.
function FieldNote({ entry, onPick, dir }) {
  const { locale } = useLocale()
  const t = messagesFor(locale).confirmation
  if (!entry) return null

  if (entry.status === 'conflicting') {
    return (
      <div className={styles.note}>
        <p>{t.conflicting}</p>
        <div className={styles.candidates}>
          {(entry.candidates || []).map((c, i) => (
            <button key={i} type="button" className={styles.candidateChip} onClick={() => onPick(candidateText(c))}>
              <span dir={dir}>{candidateText(c)}</span>
              {c?.source && <span className={styles.candidateSource} dir="auto">{c.source}</span>}
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (entry.status === 'ambiguous') {
    return (
      <div className={styles.note}>
        <p>{t.ambiguous}</p>
        {entry.candidates?.length > 0 && (
          <div className={styles.candidates}>
            {entry.candidates.map((c, i) => (
              <button key={i} type="button" className={styles.candidateChip} onClick={() => onPick(candidateText(c))}>
                <span dir={dir}>{candidateText(c)}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (entry.status === 'found' && entry.source) {
    return (
      <p className={styles.source}>
        {t.sourcePrefix}
        <bdi dir="auto">{entry.source}</bdi>
      </p>
    )
  }

  return null
}

const noSubscription = () => () => {}

// manualMode comes from the server page (EXTRACTION_MODE), as a plain
// boolean. It only chooses what to show; the rule itself is enforced by
// /api/extract, which sends nothing to a provider in manual mode
// whatever this component does.
export default function ConfirmationScreen({ token, manualMode = false }) {
  const { locale } = useLocale()
  const t = messagesFor(locale).confirmation
  const dir = dirFor(locale)
  const [editingConfirmed, setEditingConfirmed] = useState(false)
  const [knowledgeChoice,setKnowledgeChoice]=useState(null)
  const [knowledgeResult,setKnowledgeResult]=useState(null)
  const [carriedKnowledge,setCarriedKnowledge]=useState(false)
  const [choiceReady,setChoiceReady]=useState(false)
  useEffect(()=>{let live=true;readKnowledgeChoice(token).then(saved=>{if(live&&saved){setKnowledgeChoice(saved.choice);setCarriedKnowledge(true)}if(live)setChoiceReady(true)});return()=>{live=false}},[token])
  const confirming=useRef(false)
  const [paper, setPaper] = useState(null)
  const [linkInvalid, setLinkInvalid] = useState(false)
  const [researchers, setResearchers] = useState([])
  const [values, setValues] = useState({})
  const [status, setStatus] = useState('idle') // idle | saving | done | error
  // Which message applies ({ key, ... }), not its wording, so an error on
  // screen follows a language switch. See errorText() below.
  const [errorMsg, setErrorMsg] = useState(null)
  const [pollTimedOut, setPollTimedOut] = useState(false)
  const [retrying, setRetrying] = useState(false)
  // Bumped by a manual retry to re-run the polling effect in place,
  // rather than reloading the page.
  const [retryNonce, setRetryNonce] = useState(0)
  // The researcher chose to type the details themselves on this visit.
  // Mirrored in a ref so the poll loop, which closes over its first
  // render, sees the choice immediately and stops.
  const [manualChoice, setManualChoice] = useState(false)
  const manualChoiceRef = useRef(false)
  // The server answered that it is in manual mode, or that automatic
  // reading cannot run here (a preview, a configuration fault).
  const [serverManual, setServerManual] = useState(false)
  const serverManualRef = useRef(false)
  const [extractionUnavailable, setExtractionUnavailable] = useState(false)
  // True while the researcher's manual choice is being recorded.
  const [choosingManual, setChoosingManual] = useState(false)
  // Anything typed since the page loaded or was last confirmed. Drafts
  // are not saved on the server, so leaving would lose it.
  const dirtyRef = useRef(false)
  const formRef = useRef(null)
  const seededRef = useRef(false)
  // Arrived straight from a completed submission (a one-time flag in this
  // tab, set by the submission form; it holds no token).
  const [received, setReceived] = useState(false)
  // Whether "Submit another" has this tab's last deposit to fill in.
  const canFillNext = useSyncExternalStore(noSubscription, () => Boolean(readDeposit()), () => false)
  useEffect(() => {
    // sessionStorage is only readable after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (takeReceived()) setReceived(true)
  }, [])

  useEffect(() => {
    let cancelled = false
    seededRef.current = false

    // One place that turns a fetch result into UI state, used by the
    // first load and every poll tick alike, so the two can never drift.
    function applyPaperData(data) {
      setPaper(data)
      const stillWorking =
        deriveView({
          paper: data,
          manualMode: manualMode || serverManualRef.current,
          manualChoice: manualChoiceRef.current,
        }).view === 'extracting'

      if (!seededRef.current) {
        const detail = data.extraction_detail || {}

        // Carries researcher_id across from anyone already on the
        // paper whose name extraction also found. Without it the RPC
        // inserts a duplicate for every author and then deletes the
        // submitter's own link - see BUG_HISTORY.md #33.
        setResearchers(
          seedResearchers({
            extracted: detail.researchers,
            existing: data.researchers,
            declaredByDepositor: data.submitter_role === 'authorized_depositor',
            alreadyConfirmed: Boolean(data.metadata_confirmed_at),
          })
        )

        const seedValues = {}
        for (const f of METADATA_FIELDS) {
          // Prefer whatever is already committed on the paper (an admin
          // correction, or a previous confirmation), then fall back to
          // what extraction reported.
          seedValues[f.key] = data[f.key] != null && data[f.key] !== ''
            ? String(data[f.key])
            : initialValueFor(detail[f.key])
        }
        setValues(seedValues)

        // Lock seeding once extraction reaches a final state, so a
        // stray later tick can never overwrite what the person typed.
        if (!stillWorking) seededRef.current = true
      }

      return stillWorking
    }

    function triggerExtraction(by) {
      fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
        keepalive: true,
      })
        .then(async (res) => {
          const body = await res.json().catch(() => ({}))
          if (!cancelled) noteServerAnswer(res.status, body)
        })
        .catch(() => {})
      mark(token, 'extract_triggered', { by })
    }

    async function pollLoop(attempt) {
      if (cancelled) return

      const { data, error } = await supabase.rpc('get_paper_for_confirmation', { p_token: token })
      if (cancelled) return

      if (error || !data) {
        setLinkInvalid(true)
        return
      }

      if (attempt === 0) mark(token, 'first_poll_response')

      const stillWorking = applyPaperData(data)

      // Manual mode, or a paper that can never be read (migration 0018:
      // legacy form, no applicable agreement), still tells the server once,
      // so the manual decision is stored on the paper. The server sends
      // nothing anywhere for it; this only makes the record durable if the
      // form's own call never landed.
      const neverRead = manualMode || data.automatic_processing === false
      if (attempt === 0 && neverRead && !data.manual_entry_at && !data.metadata_confirmed_at) {
        triggerExtraction('confirm_page_manual')
      }

      if (!stillWorking) {
        // The moment the client can actually see a finished extraction.
        // This is the number to compare against the server's own
        // duration - the gap between them is the lag this page adds.
        mark(token, 'extraction_observed', {
          poll_attempts: attempt + 1,
          extraction_status: data.extraction_status,
        })
        mark(token, 'fields_visible')
        report(token)
        return
      }

      // Safety net in case the form's trigger never landed. Delayed
      // rather than immediate: the form already fired one with
      // keepalive, and firing a second straight away only raced it.
      // Re-checks `pending` at fire time so a paper already claimed in
      // the meantime is left alone.
      if (attempt === 0 && data.extraction_status === 'pending') {
        setTimeout(() => {
          if (cancelled) return
          triggerExtraction('confirm_page')
        }, SAFETY_NET_DELAY_MS)
      }

      // Periodic nudge for a paper that has been 'processing' too long.
      // The server enforces the staleness rule, so an early nudge is a
      // cheap no-op rather than a duplicate extraction.
      if (
        attempt >= STUCK_RETRIGGER_AFTER_ATTEMPTS &&
        (attempt - STUCK_RETRIGGER_AFTER_ATTEMPTS) % STUCK_RETRIGGER_EVERY_ATTEMPTS === 0
      ) {
        triggerExtraction('stuck_nudge')
      }

      if (attempt >= MAX_POLL_ATTEMPTS) {
        setPollTimedOut(true)
        // Report what we have even on a timeout. A submission that
        // never finished is exactly the one whose stage timings are
        // worth having.
        mark(token, 'extraction_observed', {
          poll_attempts: attempt + 1,
          extraction_status: `timeout:${data.extraction_status}`,
        })
        report(token)
        return
      }

      await new Promise((resolve) => setTimeout(resolve, pollDelayMs(attempt)))
      pollLoop(attempt + 1)
    }

    mark(token, 'confirm_page_mounted')
    pollLoop(0)
    return () => { cancelled = true }
  }, [token, retryNonce, manualMode])

  // What the extraction route said about itself. Only two answers
  // change the screen: "this server is in manual mode", and "automatic
  // reading cannot run here at all", which offers hand entry at once
  // instead of making someone wait out the two-minute poll first.
  function noteServerAnswer(httpStatus, body) {
    if (body?.mode === 'manual') {
      serverManualRef.current = true
      seededRef.current = true
      setServerManual(true)
    }
    else if (['preview_extraction_disabled', 'server_config', 'database_not_ready', 'manual_not_recorded'].includes(body?.reason)) {
      setExtractionUnavailable(true)
    }
  }

  // Records the researcher's choice to enter the details themselves,
  // then switches the page. The server stores the decision on the paper
  // (atomically, token-checked), so a refresh, a reopened link or a
  // later change of mode keeps it, no new provider call starts for the
  // paper, and a result already on its way is not applied.
  //
  // The page only switches once the server says the decision is stored.
  // If it could not be stored, the person is told and can try again;
  // the page does not pretend otherwise.
  async function chooseManual() {
    if (choosingManual) return
    setChoosingManual(true)
    setErrorMsg(null)
    let recorded = false
    try {
      const res = await fetch('/api/manual-entry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })
      const body = await res.json().catch(() => ({}))
      recorded = res.ok && (body.recorded === true || body.confirmed === true)
    } catch {
      recorded = false
    }
    setChoosingManual(false)
    if (!recorded) {
      setErrorMsg({ key: 'manualChoice' })
      mark(token, 'manual_entry_not_recorded')
      return
    }
    // Stop the poll and lock the fields, so a result that lands a moment
    // later can never replace what the person is about to type.
    manualChoiceRef.current = true
    seededRef.current = true
    setManualChoice(true)
    mark(token, 'manual_entry_chosen')
  }

  // Warn before leaving with typed changes that are not confirmed yet.
  // Only while there is something to lose; the browser shows its own
  // standard wording.
  useEffect(() => {
    function onBeforeUnload(e) {
      if (!dirtyRef.current) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [])

  // Asks the server to restart extraction, then restarts the poll
  // without a page reload so the timings already recorded for this
  // submission survive.
  //
  // pollTimedOut is cleared only once the request has settled, together
  // with the nonce bump. Clearing it first removed the whole timeout
  // note, and with it the button, so its "Restarting…" state could
  // never be seen.
  async function retryExtraction() {
    setRetrying(true)
    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })
      noteServerAnswer(res.status, await res.json().catch(() => ({})))
    } catch {
      // Nothing to show: the poll below reports the real outcome.
    }
    setRetrying(false)
    setPollTimedOut(false)
    setRetryNonce((n) => n + 1) // re-runs the polling effect
  }

  // A failed check points at one field. Bring it on screen instead of leaving
  // the person to hunt for it up a long page.
  useEffect(() => {
    if (!errorMsg?.at) return
    const el = formRef.current?.querySelector('[data-problem]')
    if (el) showField(el)
  }, [errorMsg])

  // The message goes once that field is edited. Without an argument: any
  // field message, for changes that move rows around.
  function clearProblem(...places) {
    setErrorMsg((m) => (m?.at && (places.length === 0 || places.includes(m.at)) ? null : m))
  }

  function showFirstFlagged() {
    const el = formRef.current?.querySelector('[data-attention] :is(button, input, textarea)')
    if (el) showField(el)
  }

  function setValue(key, v) {
    dirtyRef.current = true
    clearProblem(`field:${key}`)
    setValues((prev) => ({ ...prev, [key]: v }))
  }

  function updateResearcher(index, patch) {
    dirtyRef.current = true
    clearProblem(`name:${index}`, `linkedin:${index}`)
    setResearchers((list) => list.map((r, i) => (i === index ? { ...r, ...patch } : r)))
  }

  function moveResearcher(index, direction) {
    dirtyRef.current = true
    clearProblem()
    setResearchers((list) => {
      const next = [...list]
      const target = index + direction
      if (target < 0 || target >= next.length) return list
      ;[next[index], next[target]] = [next[target], next[index]]
      return next.map((r, i) => ({ ...r, author_order: i + 1 }))
    })
  }

  const [removed, setRemoved] = useState(null)

  function removeResearcher(index) {
    dirtyRef.current = true
    clearProblem()
    const person = researchers[index]
    setRemoved(person?.full_name?.trim() ? { person, index } : null)
    setResearchers((list) => list.filter((_, i) => i !== index).map((r, i) => ({ ...r, author_order: i + 1 })))
  }

  function undoRemove() {
    if (!removed) return
    clearProblem()
    setResearchers((list) => {
      const next = [...list]
      next.splice(removed.index, 0, removed.person)
      return next.map((r, i) => ({ ...r, author_order: i + 1 }))
    })
    setRemoved(null)
  }

  function addResearcher() {
    dirtyRef.current = true
    setResearchers((list) => [...list, { full_name: '', author_order: list.length + 1, linkedin_url: '', linkedin_public: false, is_submitter: false }])
  }

  async function handleConfirm(e) {
    e.preventDefault()
    setRemoved(null)
    if (confirming.current || !choiceReady) return

    // String(...) rather than .trim() directly: a researcher row whose
    // name is null or undefined would throw here, and a throw in this
    // handler is invisible (see the try/catch below).
    const emptyName = researchers.findIndex((r) => !String(r.full_name ?? '').trim())
    if (emptyName !== -1) {
      setErrorMsg({ key: 'emptyResearcher', at: `name:${emptyName}` })
      return
    }
    // "A title in at least one language", not "an English title".
    // Requiring values.title specifically made an Arabic-only paper
    // impossible to confirm honestly: the field could not be left
    // empty, so a real submitter typed "No title appeared for this
    // research" into it and that became the paper's title, while the
    // correctly extracted Arabic title sat unused (BUG_HISTORY.md #20).
    if (!values.title?.trim() && !values.title_ar?.trim()) {
      // With both empty, only the "title" box is on screen.
      setErrorMsg({ key: 'missingTitle', at: 'field:title' })
      return
    }
    // Accepts Arabic-Indic digits, matching how the server normalizes
    // a year (lib/extraction/applyResult.js). Rejecting "٢٠١٩" here
    // while the extractor happily reads it would be the form telling
    // the submitter their own document's year is invalid.
    if (values.year?.trim() && normalizeYear(values.year) === null) {
      setErrorMsg({ key: 'invalidYear', at: 'field:year' })
      return
    }
    const badLink = researchers.findIndex((r) => validateLinkedIn(r.linkedin_url).state === 'invalid')
    if (badLink !== -1) {
      setErrorMsg({ key: 'linkedin', at: `linkedin:${badLink}` })
      return
    }

    confirming.current=true
    const permissionChoice=knowledgeChoice
    const permissionLanguage=locale
    setStatus('saving')
    setErrorMsg(null)

    // Send every field the submitter was shown, including ones they
    // deliberately cleared. An empty value here means "the extraction
    // was wrong and there is no correct value", which the RPC treats
    // as a real correction. Omitting empties instead would silently
    // discard that, leaving a hallucinated value in place.
    let corrections = {}
    for (const f of METADATA_FIELDS) {
      corrections[f.key] = (values[f.key] || '').trim()
    }
    // When a pair was empty and the submitter typed into the single
    // fallback box, put the text in the column that matches the script
    // they actually used. Without this an Arabic title typed into the
    // one visible box would land in `title` and the Arabic column
    // would stay empty, which is the same split this change removes.
    corrections = routeByScript(corrections, METADATA_FIELDS)

    // confirm_researcher_metadata only accepts a year matching
    // ^[0-9]{4}$ and silently keeps the old value otherwise, so an
    // Arabic-Indic year typed here has to be converted to ASCII before
    // it is sent or the correction is dropped without any error.
    if (corrections.year) {
      const y = normalizeYear(corrections.year)
      corrections.year = y === null ? '' : String(y)
    }

    // Everything from here is wrapped, because this handler had no
    // try/catch at all. `setStatus('saving')` disables the confirm
    // button, and the only path that ever cleared it again was the
    // `error` RETURN VALUE from the RPC. A thrown exception - a dropped
    // connection, a rejected fetch, anything at all - left the button
    // disabled on "Saving..." forever with no message on screen and no
    // trace anywhere. From the submitter's side, pressing Confirm
    // simply did nothing (BUG_HISTORY.md #38).
    try {
      const { error, status: httpStatus } = await supabase.rpc('confirm_researcher_metadata', {
        p_token: token,
        // Only what the RPC reads. No other social link is sent (Phase 3 M3);
        // LinkedIn goes in its checked https form; the display choice
        // only matters for the submitter's own row (the RPC enforces it).
        p_researchers: researchers.map((r) => {
          const linkedin = validateLinkedIn(r.linkedin_url)
          return {
            ...(r.researcher_id ? { researcher_id: r.researcher_id } : {}),
            full_name: r.full_name,
            author_order: r.author_order,
            linkedin_url: linkedin.url,
            linkedin_public: Boolean(r.is_submitter && linkedin.state === 'valid' && r.linkedin_public),
          }
        }),
        p_corrections: corrections,
      })

      if (error) {
        // P0001 is one of our own `raise exception` messages in the RPC,
        // written as user-facing text. Anything else carries a code the
        // submitter cannot act on, so it is shown alongside a plain
        // message rather than raw - without it, a failure is
        // unreportable and therefore undiagnosable.
        //
        // A connection failure does not throw: postgrest-js catches the
        // rejected fetch and RETURNS it as an error with status 0 (no
        // HTTP response was received), so that - not the catch below -
        // is where "couldn't reach the server" is actually known.
        setErrorMsg(
          error.code === 'P0001' && error.message
            ? { key: 'rpc', message: error.message }
            : httpStatus === 0
              ? { key: 'network' }
              : { key: 'save', code: error.code }
        )
        setStatus('error')
        return
      }

      const permissionResult=paper?.bundled_knowledge ? 'skipped' : await saveKnowledgeChoice({token,choice:permissionChoice,language:carriedKnowledge?permissionChoice?.language:permissionLanguage})
      setKnowledgeResult(permissionResult)
      if(permissionResult==='saved'||permissionResult==='skipped')await forgetKnowledgeChoice(token)
      setKnowledgeChoice(null)
      dirtyRef.current = false
      clearDraft(token)
      setEditingConfirmed(false)
      setStatus('done')
    } catch (err) {
      // Not a network failure (those are returned, above), so nothing
      // more specific than "couldn't save" is known here.
      console.error('confirm_researcher_metadata threw:', err)
      setErrorMsg({ key: 'save' })
      setStatus('error')
    } finally { confirming.current=false }
  }

  const errorText = !errorMsg
    ? ''
    : errorMsg.key === 'rpc'
      ? t.rpcError(errorMsg.message)
      : errorMsg.key === 'save'
        ? t.errors.save(errorMsg.code)
        : t.errors[errorMsg.key]

  if (linkInvalid) {
    return (
      <div className={styles.centered} lang={locale} dir={dir}>
        <h1 className={styles.noticeHeading}>{t.linkInvalidHeading}</h1>
        <p>{t.linkInvalid}</p>
      </div>
    )
  }

  if (status === 'done' || (paper?.metadata_confirmed_at && !editingConfirmed)) {
    const kt = KNOWLEDGE_MESSAGES[locale]
    return (
      <div className={styles.completionPage} lang={locale} dir={dir}>
        <div className={styles.completionMark} aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none"><path pathLength="100" d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
        <h1>{t.done.heading}</h1>
        <p className={styles.completionLead}>{t.done.lead}</p>
        {knowledgeResult==='saved' && <p className={knowledgeStyles.success} role="status">{SUBMISSION_UX[locale].saved}</p>}
        {knowledgeResult==='unavailable' && <p role="status">{SUBMISSION_UX[locale].failed}</p>}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <p><a className={styles.primaryLink} href={`/confirm/${token}/preview`} referrerPolicy="no-referrer">{kt.viewResearch}</a></p>
        <button type="button" className={knowledgeStyles.secondary} onClick={() => { setEditingConfirmed(true); setStatus('idle') }}>{kt.editDetails}</button>
        <KeepLink token={token} text={t.keepLink.done} t={t.keepLink} />
        {/* After the private link, which has to be kept before leaving. */}
        <div className={styles.completionNext}>
          <a className={styles.nextDeposit} href="/submit?again=1">{t.done.another}</a>
          {canFillNext && <p>{t.done.anotherHint}</p>}
        </div>
        {/* The moment an author has just finished is the best one to ask
            them to pass it on. Only the submission page's address is
            shared, never this private one. */}
        <div className={styles.completionInvite}>
          <ShareCall title={INVITE_MESSAGES[locale].inviteTitle} lead={INVITE_MESSAGES[locale].inviteLead} />
        </div>
      </div>
    )
  }

  // Backward compatibility only: records stored before this fix used
  // the key "supervisor" (confirmed directly against production data).
  // New extractions never produce this anymore - see gemini.js - so
  // this only ever applies to already-stored historical records.
  //
  // Built as a NEW object rather than by assigning onto
  // paper.extraction_detail: that object belongs to React state, and
  // mutating it in the render path is a real hazard (a later render
  // reading the same object would see the patch already applied and
  // could not tell a stored value from a derived one).
  const rawDetail = paper?.extraction_detail || {}
  const detail =
    !rawDetail.supervisor_name && rawDetail.supervisor
      ? { ...rawDetail, supervisor_name: rawDetail.supervisor }
      : rawDetail
  // Which screen, decided in lib/fields/confirmationView.js. A transient
  // failure is one in OUR pipeline or the AI provider's, not in the
  // submitter's file: telling someone their document is unreadable
  // because Google's model was busy is both wrong and insulting to the
  // work they just uploaded - and it is the exact collapse of distinct
  // failures into one message that BUG_HISTORY.md #7 exists to stop.
  const effectiveManualMode = manualMode || serverManual
  const screen = deriveView({ paper, manualMode: effectiveManualMode, manualChoice })
  const extracting = screen.view === 'extracting'
  const manual = screen.manual
  const partial = paper?.extraction_status === 'partial'
  // Before the first answer arrives in manual mode, the page must not
  // announce that it is reading anything.
  const manualCopy = manual || (!paper && effectiveManualMode)
  const showFallbackNote = manual && screen.reason === 'fallback' && !paper?.metadata_confirmed_at
  const showChosenNote = manual && screen.reason === 'chosen' && !paper?.metadata_confirmed_at

  // Offered wherever automatic reading did not produce a result. The
  // primary style only where it is the one way forward; next to "Try
  // again" or "Start a new submission" it is the secondary choice.
  const enterYourselfButton = (primary) => (
    <button
      type="button"
      className={primary ? styles.primaryLink : styles.secondaryAction}
      onClick={chooseManual}
      disabled={choosingManual}
    >
      {choosingManual ? t.manual.switching : t.manual.enterYourself}
    </button>
  )
  const choiceError =
    errorMsg?.key === 'manualChoice' ? <p role="alert" className={styles.errorMessage}>{errorText}</p> : null

  // A CV, invoice, or anything that isn't research. Say so plainly
  // rather than dropping the person into a confirmation screen full of
  // empty fields, or worse, a generic error.
  if (screen.view === 'notResearch') {
    return (
      <div className={styles.centered} lang={locale} dir={dir}>
        <h1 className={styles.noticeHeading}>{t.notResearch.heading}</h1>
        <p>{t.notResearch.body1}</p>
        <p>{t.notResearch.body2}</p>
        <a href="/submit?again=1" className={styles.primaryLink}>{t.newSubmission}</a>
      </div>
    )
  }

  // A password-protected file. Distinct from the generic failure
  // below: this one is correctable by the person themselves (remove
  // the password and resubmit), so it gets a specific, accurate
  // message rather than the catch-all.
  if (screen.view === 'encrypted') {
    return (
      <div className={styles.centered} lang={locale} dir={dir}>
        <h1 className={styles.noticeHeading}>{t.encrypted.heading}</h1>
        <p>{t.encrypted.body1}</p>
        <p>{t.encrypted.body2}</p>
        <a href="/submit?again=1" className={styles.primaryLink}>{t.newSubmission}</a>
        <p>{t.manual.orEnter}</p>
        {enterYourselfButton(false)}
        {choiceError}
      </div>
    )
  }

  // Temporary, on our side, and retryable by the person right now.
  if (screen.view === 'transient') {
    return (
      <div className={styles.centered} lang={locale} dir={dir}>
        <h1 className={styles.noticeHeading}>{t.transient.heading}</h1>
        <p>{t.transient.body1}</p>
        <p>{t.transient.body2}</p>
        <button type="button" className={styles.primaryLink} onClick={retryExtraction} disabled={retrying}>
          {retrying ? t.transient.retrying : t.transient.retry}
        </button>
        <p>{t.manual.orEnter}</p>
        {enterYourselfButton(false)}
        {errorMsg && <p role="alert" className={styles.errorMessage}>{errorText}</p>}
      </div>
    )
  }

  if (screen.view === 'failed') {
    return (
      <div className={styles.centered} lang={locale} dir={dir}>
        <h1 className={styles.noticeHeading}>{t.failed.heading}</h1>
        <p>{t.failed.body1}</p>
        <p>{t.failed.body2}</p>
        <p>{t.manual.orEnter}</p>
        {enterYourselfButton(true)}
        {choiceError}
      </div>
    )
  }

  // A not_found English title on a paper that HAS an Arabic title is
  // not something the submitter needs to act on, so it must not be
  // counted or flagged - otherwise every Arabic paper opens claiming
  // two fields are wrong when nothing is.
  // Narrow on purpose: this only ever downgrades a plain ABSENCE.
  // An 'ambiguous' or 'conflicting' entry means the model did find
  // competing values and the submitter still needs to resolve them,
  // so those keep their flag and their candidate chips regardless of
  // what the other language's field says.
  const satisfiedByPartner = (key) => {
    const entry = detail[key]
    const absent = !entry || entry.status === 'not_found'
    if (!absent) return false
    const partner = pairPartner(key)
    return Boolean(partner) && !needsAttention(detail[partner])
  }
  const attentionCount = extracting || manual
    ? 0
    : METADATA_FIELDS.filter(
        (f) =>
          isFieldVisible(f, values) &&
          needsAttention(detail[f.key]) &&
          !satisfiedByPartner(f.key)
      ).length

  return (
    <form ref={formRef} onSubmit={handleConfirm} onKeyDown={keepEnterFromConfirming} className={styles.page} lang={locale} dir={dir}>
      <header className={styles.header}>
        {received && (
          <div className={styles.receipt} role="status">
            <p className={styles.receiptHeading}>{t.receipt.heading}</p>
            <p>{t.receipt.body}</p>
          </div>
        )}
        {paper && !extracting && (
          <DraftKeeper
            token={token}
            values={values}
            researchers={researchers}
            t={t.draft}
            onRestore={(draft) => {
              dirtyRef.current = true
              setValues(draft.values)
              setResearchers(draft.researchers)
            }}
            onDiscard={(start) => {
              dirtyRef.current = false
              setValues(start.values)
              setResearchers(start.researchers)
            }}
          />
        )}
        {/* Until the first answer, the page does not know whether anything
            is being read (the researcher may have chosen manual entry), so
            it says only that it is opening. */}
        <h1>{manualCopy ? t.manual.heading : !paper ? t.openingHeading : extracting ? t.loadingHeading : t.readyHeading}</h1>
        {paper || manualCopy ? (
          <p className={styles.subtitle}>
            {manualCopy ? t.manual.subtitle : extracting ? t.loadingSubtitle : t.readySubtitle}
          </p>
        ) : null}
        {extracting && !manualCopy && <ReadingFlow />}
        {showFallbackNote && <p className={styles.attentionBanner}>{t.manual.fallbackNote}</p>}
        {showChosenNote && <p className={styles.subtitle}>{t.manual.chosenNote}</p>}
        {!extracting && attentionCount > 0 && (
          <button type="button" className={styles.attentionJump} onClick={showFirstFlagged}>
            <span>{t.attention(attentionCount)}</span>
            <span className={styles.attentionGo}>{t.attentionGo(attentionCount)} <span aria-hidden="true">&#8595;</span></span>
          </button>
        )}
        {!extracting && !manual && partial && <p className={styles.attentionBanner}>{t.partial}</p>}
        <KeepLink token={token} text={t.keepLink.form} t={t.keepLink} />
      </header>

      <section className={styles.section}>
        <h2>{t.teamHeading}</h2>
        <p className={styles.hint}>{t.teamHint}</p>

        {extracting ? (
          <>
            <div className={styles.shimmer} aria-hidden="true" />
            <div className={`${styles.shimmer} ${styles.shimmerShort}`} aria-hidden="true" />
          </>
        ) : (
          <>
            <ul className={styles.researcherList}>
              {researchers.map((r, i) => (
                <li key={i} className={styles.researcherRow}>
                  {/* Nothing to reorder with a single name. */}
                  {researchers.length > 1 && (
                    <div className={styles.orderControls}>
                      {/* Up/down is author order, not a visual direction, so the
                          arrows are identical in both interfaces. */}
                      <button type="button" onClick={() => moveResearcher(i, -1)} disabled={i === 0} aria-label={t.moveUp}>&#8593;</button>
                      <button type="button" onClick={() => moveResearcher(i, 1)} disabled={i === researchers.length - 1} aria-label={t.moveDown}>&#8595;</button>
                    </div>
                  )}
                  {/* A text area so a long name wraps instead of being cut
                      off; it still holds one line of text. */}
                  <span className={styles.nameGrow} data-value={r.full_name ?? ''}>
                    <textarea
                      className={styles.nameInput}
                      rows={1}
                      value={r.full_name ?? ''}
                      onChange={(e) => updateResearcher(i, { full_name: e.target.value.replace(/[\r\n]+/g, ' ') })}
                      onKeyDown={closeOnEnter}
                      enterKeyHint="done"
                      // A phone keyboard must not "correct" a name.
                      spellCheck={false}
                      autoCorrect="off"
                      placeholder={t.fullName}
                      aria-label={t.researcherName(i + 1)}
                      aria-describedby={errorMsg?.at === `name:${i}` ? `name-problem-${i}` : undefined}
                      data-problem={errorMsg?.at === `name:${i}` ? true : undefined}
                      // A name may be written in either script.
                      dir="auto"
                    />
                  </span>
                  <button type="button" className={styles.removeButton} onClick={() => removeResearcher(i)} aria-label={t.remove}>&times;</button>
                  {errorMsg?.at === `name:${i}` && (
                    <p id={`name-problem-${i}`} className={`${styles.fieldError} ${styles.rowError}`}>{errorText}</p>
                  )}
                  <LinkedInField researcher={r} index={i} problem={errorMsg?.at === `linkedin:${i}`} onChange={(patch) => updateResearcher(i, patch)} />
                </li>
              ))}
            </ul>
            <div role="status">
              {removed && (
                <p className={styles.removedNote}>
                  <span>{t.removed} <bdi>{removed.person.full_name}</bdi></span>
                  <button type="button" className={styles.linkButton} onClick={undoRemove}>{t.undo}</button>
                </p>
              )}
            </div>
            <button type="button" className={styles.addButton} onClick={addResearcher}>{t.addResearcher}</button>
          </>
        )}
      </section>

      <section className={styles.section}>
        <h2>{t.detailsHeading}</h2>
        {METADATA_FIELDS.filter((f) => isFieldVisible(f, values)).map((f) => (
          <InlineField
            key={f.key}
            requiredNote={neededToPublish(f.key, values) ? t.neededToPublish : undefined}
            // Only qualify by language when BOTH halves of a pair are
            // on screen. A lone box saying "Title (English)" invites
            // the same "where do I put my Arabic title?" confusion
            // this change exists to remove.
            label={fieldLabel(f, needsLanguageLabel(f, values), t)}
            value={values[f.key] || ''}
            // Hand entry shows no extraction notes: there is no result
            // to annotate, and a failure record has no field entries.
            entry={manual ? undefined : satisfiedByPartner(f.key) ? { status: 'found' } : detail[f.key]}
            manual={manual}
            multiline={f.multiline}
            paragraphs={f.paragraphs}
            inputMode={f.key === 'year' ? 'numeric' : undefined}
            problem={errorMsg?.at === `field:${f.key}` ? errorText : undefined}
            dir={valueDir(f, needsLanguageLabel(f, values))}
            disabled={extracting}
            emptyHint={
              manual
                ? t.manual.emptyHint
                : // Only the language wording when the OTHER language is
                  // also on screen; a lone box is just "we didn't find it".
                  f.pair && (values[f.pair] || '').trim() ? t.pairEmptyHint : t.emptyHint
            }
            onChange={(v) => setValue(f.key, v)}
          />
        ))}
      </section>

      {!paper?.bundled_knowledge && !paper?.metadata_confirmed_at && !extracting && choiceReady && (carriedKnowledge?<p className={knowledgeStyles.hint}>{knowledgeChoice?SUBMISSION_UX[locale].selected:SUBMISSION_UX[locale].notSelected} <button type="button" className={knowledgeStyles.secondary} disabled={status==='saving'} onClick={()=>{setCarriedKnowledge(false);setKnowledgeChoice(null);forgetKnowledgeChoice(token)}}>{SUBMISSION_UX[locale].change}</button></p>:<SubmissionKnowledgeChoice key={locale} locale={locale} choice={knowledgeChoice} onChange={setKnowledgeChoice} disabled={status==='saving'} />)}

      <Button type="submit" disabled={!choiceReady || extracting || status === 'saving'} data-busy={status === 'saving' || undefined}>
        {!paper ? t.openingHeading : extracting ? t.confirmExtracting : status === 'saving' ? t.confirmSaving : t.confirm}
      </Button>

      {extracting && extractionUnavailable && !pollTimedOut && (
        <div className={styles.timeoutNote}>
          <p>{t.manual.unavailable}</p>
          {enterYourselfButton(true)}
        </div>
      )}

      {pollTimedOut && extracting && (
        <p className={styles.timeoutNote}>
          {t.timeout}{' '}
          {/*
            Reloading used to be the whole retry. It re-ran the poll but
            could not restart a stalled extraction, because the route
            refused to claim any paper not 'pending' - so a stuck paper
            just waited out another two minutes, and the person did it
            again. That loop is what turned a 15-second extraction into
            a multi-minute wait. This asks the server to actually pick
            the work back up, then resumes polling in place.
          */}
          <button type="button" className={styles.linkButton} onClick={retryExtraction} disabled={retrying}>
            {retrying ? t.timeoutRestarting : t.timeoutRetry}
          </button>
          {' '}
          <button type="button" className={styles.linkButton} onClick={chooseManual} disabled={choosingManual}>
            {choosingManual ? t.manual.switching : t.manual.enterYourself}
          </button>
        </p>
      )}

      {errorMsg && <p role="alert" className={styles.errorMessage}>{errorText}</p>}
    </form>
  )
}

// Decorative: the heading above already says the document is being read.
function ReadingFlow() {
  const upper = 'M2 8 C 70 8, 92 24, 140 24 L 238 24'
  const lower = 'M2 40 C 70 40, 92 24, 140 24 L 238 24'
  return (
    <svg className={styles.flow} viewBox="0 0 240 48" aria-hidden="true" focusable="false">
      <path d={upper} />
      <path d={lower} />
      <path d={upper} pathLength="100" className={styles.glint} />
      <path d={lower} pathLength="100" className={`${styles.glint} ${styles.glintGold}`} />
    </svg>
  )
}

// LinkedIn only (Phase 3 M3). Stored whatever the publication permission,
// private by default. Only the submitter, on their own row, can choose to
// show it; everyone else's link stays private until they choose.
function LinkedInField({ researcher, index, onChange, problem }) {
  const { locale } = useLocale()
  const t = messagesFor(locale).confirmation
  const inputId = useId()
  // Also open whenever there is a link, including one a restored draft
  // brings back after the page has loaded.
  const [opened, setOpened] = useState(false)
  const open = opened || Boolean(researcher.linkedin_url)
  const check = validateLinkedIn(researcher.linkedin_url)

  if (!open) {
    return (
      <button type="button" className={styles.addLinkButton} onClick={() => setOpened(true)}>
        <span className={styles.longLabel}>{t.linkedinAdd}</span>
        {/* Phones have room for the short form; the full one is still read. */}
        <span className={styles.shortLabel} aria-hidden="true">+ <bdi dir="ltr">LinkedIn</bdi></span>
      </button>
    )
  }

  return (
    <div className={styles.socialInputs}>
      <p className={styles.socialWhy}>{t.linkedinWhy}</p>
      {/* URLs are always read left to right. */}
      <input
        id={inputId}
        // Text, not type="url": the browser's own URL check would refuse
        // "linkedin.com/in/…", which validateLinkedIn accepts and tidies.
        type="text"
        inputMode="url"
        autoComplete="url"
        placeholder="https://www.linkedin.com/in/…"
        aria-label={`${t.linkedin} (${index + 1})`}
        aria-invalid={check.state === 'invalid' ? true : undefined}
        aria-describedby={check.state === 'invalid' ? `${inputId}-error` : undefined}
        dir="ltr"
        value={researcher.linkedin_url || ''}
        onChange={(e) => onChange({ linkedin_url: e.target.value, ...(e.target.value.trim() ? {} : { linkedin_public: false }) })}
        // Keeps the box open while it is emptied and retyped.
        onFocus={() => setOpened(true)}
        onKeyDown={closeOnEnter}
        enterKeyHint="done"
        data-problem={problem ? true : undefined}
      />
      {check.state === 'invalid' && (
        <p id={`${inputId}-error`} className={styles.fieldError}>{t.linkedinInvalid}</p>
      )}
      {researcher.is_submitter ? (
        <label className={styles.publicChoice}>
          <input
            type="checkbox"
            checked={Boolean(researcher.linkedin_public)}
            disabled={check.state !== 'valid'}
            onChange={(e) => onChange({ linkedin_public: e.target.checked })}
          />
          <span>{t.linkedinPublic}</span>
        </label>
      ) : (
        <p className={styles.socialWhy}>{t.linkedinOthers}</p>
      )}
    </div>
  )
}
