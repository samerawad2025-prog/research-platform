'use client'

// Small shared controls for the review area: icons, a button that shows its
// own progress, a confirmation dialog, and a loading placeholder.
import { useEffect, useId, useRef } from 'react'
import s from './admin.module.css'
import f from './feedback.module.css'

const PATHS = {
  check: <path d="M5 12.5l4.3 4.3L19 7" />,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 8v4.5l3 1.8" /></>,
  alert: <><path d="M12 4.5 21 19.5H3Z" /><path d="M12 10.5v3.5M12 16.8v.2" /></>,
  cross: <path d="M7 7l10 10M17 7 7 17" />,
  archive: <><path d="M4 7h16M5.5 7v11h13V7M4 7l1.5-2h13L20 7" /><path d="M10 11h4" /></>,
  info: <><circle cx="12" cy="12" r="8" /><path d="M12 11v5M12 8v.2" /></>,
  chevron: <path d="m7 10 5 5 5-5" />,
  forward: <path d="M5 12h14m-6-6 6 6-6 6" />,
}

export function Icon({ name, className }) {
  return (
    <svg className={`${f.icon} ${className || ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  )
}

// While `pending`, the button keeps its width, shows a spinner and says what
// is happening. It cannot be pressed twice.
export function ActionButton({ pending = false, pendingLabel, children, disabled, type = 'button', ...rest }) {
  return (
    <button type={type} {...rest} disabled={disabled || pending} data-busy={pending || undefined} aria-busy={pending || undefined}>
      {pendingLabel
        ? <span className={f.stack}><span data-on={!pending}>{children}</span><span data-on={pending}>{pendingLabel}</span></span>
        : children}
    </button>
  )
}

// A real modal dialog: the page behind cannot be pressed, Escape closes it,
// and focus returns to the button that opened it.
export function ConfirmDialog({ open, title, body, confirmLabel, cancelLabel, pending = false, pendingLabel, onConfirm, onCancel }) {
  const ref = useRef(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])
  return (
    <dialog ref={ref} className={f.dialog} aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); if (!pending) onCancel() }}
      onClick={(e) => { if (e.target === ref.current && !pending) onCancel() }}>
      {open && (
        <div className={f.dialogBody}>
          <h2 id={id} className={s.h2}>{title}</h2>
          <p className={f.dialogText}>{body}</p>
          <div className={f.dialogActions}>
            <button type="button" className={s.secondary} disabled={pending} onClick={onCancel}>{cancelLabel}</button>
            <ActionButton className={s.dangerSolid} pending={pending} pendingLabel={pendingLabel} onClick={onConfirm}>{confirmLabel}</ActionButton>
          </div>
        </div>
      )}
    </dialog>
  )
}

// Grey lines where content is about to appear, so the page does not jump.
export function Skeleton({ label, rows = 3 }) {
  return (
    <div role="status">
      <span className={f.srOnly}>{label}</span>
      <div aria-hidden="true" className={f.skeletonList}>
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className={f.skeletonCard}>
            <span className={f.skeleton} style={{ inlineSize: '72%' }} />
            <span className={f.skeleton} style={{ inlineSize: '44%' }} />
            <span className={f.skeleton} style={{ inlineSize: '58%' }} />
          </div>
        ))}
      </div>
    </div>
  )
}
