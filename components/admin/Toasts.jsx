'use client'

// Short confirmations that float above the page, so the result of a press is
// visible wherever the reader has scrolled. Success messages leave on their
// own; errors stay until dismissed. Nothing important lives only here: the
// page itself also shows the new state.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { Icon } from './ui'
import f from './feedback.module.css'

const Ctx = createContext(null)
export function useToast() { return useContext(Ctx) }

let seq = 0

export function ToastProvider({ t, children }) {
  const [items, setItems] = useState([])
  const show = useCallback((toast) => {
    const id = toast.id || `toast-${++seq}`
    const next = { tone: 'success', ...toast, id, version: ++seq }
    // The same id replaces its message in place (for example, once the server
    // has said whether the page is public).
    setItems((list) => (list.some((x) => x.id === id) ? list.map((x) => (x.id === id ? next : x)) : [...list, next].slice(-3)))
    return id
  }, [])
  const dismiss = useCallback((id) => setItems((list) => list.filter((x) => x.id !== id)), [])
  const value = useMemo(() => ({ show, dismiss }), [show, dismiss])

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className={f.toasts} role="region" aria-label={t.feedback.notifications}>
        <ol aria-live="polite">
          {items.map((x) => <Toast key={x.id} toast={x} t={t} onDismiss={dismiss} />)}
        </ol>
      </div>
    </Ctx.Provider>
  )
}

function Toast({ toast, t, onDismiss }) {
  const [held, setHeld] = useState(false)
  const { id, version, sticky, tone, action } = toast
  const error = tone === 'error'
  useEffect(() => {
    if (sticky || error || held) return
    const timer = setTimeout(() => onDismiss(id), action ? 8000 : 5000)
    return () => clearTimeout(timer)
  }, [id, version, sticky, error, held, action, onDismiss])

  return (
    <li className={f.toast} data-tone={tone} role={error ? 'alert' : undefined}
      onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false) }}>
      <span key={version} className={f.toastIcon}><Icon name={error ? 'alert' : tone === 'info' ? 'info' : 'check'} /></span>
      <div className={f.toastText}>
        <p>{toast.text}</p>
        {toast.detail && <p className={f.toastDetail}>{toast.detail}</p>}
      </div>
      {action && (action.href
        ? <a className={f.toastAction} href={action.href} target="_blank" rel="noopener noreferrer">{action.label}</a>
        : <button type="button" className={f.toastAction} onClick={() => { onDismiss(id); action.onClick() }}>{action.label}</button>)}
      <button type="button" className={f.toastClose} aria-label={t.feedback.dismiss} onClick={() => onDismiss(id)}><Icon name="cross" /></button>
    </li>
  )
}
