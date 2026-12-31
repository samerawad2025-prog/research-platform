'use client'

import { useState } from 'react'
import { authClient } from '../../lib/admin/adminClient'
import { ActionButton } from './ui'
import s from './admin.module.css'

const MIN = 10

// Staff accounts are created by an administrator with a first password; this
// is where the person replaces it. The current password is checked again so
// an unattended signed-in screen is not enough to take the account over.
export default function ChangePassword({ t, email, onClose }) {
  const [form, setForm] = useState({ current: '', next: '', again: '' })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const p = t.password
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const fail = (text) => setMsg({ ok: false, text })

  async function submit(e) {
    e.preventDefault()
    setMsg(null)
    if (form.next.length < MIN) return fail(p.tooShort(MIN))
    if (form.next !== form.again) return fail(p.mismatch)
    if (form.next === form.current) return fail(p.same)
    const c = authClient()
    if (!c) return fail(p.failed)
    setBusy(true)
    const check = await c.auth.signInWithPassword({ email, password: form.current })
    if (check.error) { setBusy(false); return fail(check.error.status === 400 ? p.wrongCurrent : p.failed) }
    const { error } = await c.auth.updateUser({ password: form.next })
    setBusy(false)
    if (error) return fail(error.code === 'weak_password' ? p.weak : p.failed)
    setForm({ current: '', next: '', again: '' })
    setMsg({ ok: true, text: p.done })
  }

  const field = (k, label, auto) => (
    <label className={s.field}><span>{label}</span>
      <input type="password" dir="ltr" required autoComplete={auto} value={form[k]} onChange={set(k)} />
    </label>
  )
  return (
    <section className={s.card} aria-labelledby="password-h">
      <h2 id="password-h" className={s.h2}>{p.heading}</h2>
      <form className={s.form} onSubmit={submit} noValidate>
        {field('current', p.current, 'current-password')}
        {field('next', p.next(MIN), 'new-password')}
        {field('again', p.again, 'new-password')}
        {msg && <p role={msg.ok ? 'status' : 'alert'} className={msg.ok ? s.ok : s.error}>{msg.text}</p>}
        <div className={s.row}>
          <ActionButton type="submit" className={s.primary} pending={busy} pendingLabel={p.working} disabled={!form.current || !form.next || !form.again}>{p.submit}</ActionButton>
          <button className={s.secondary} type="button" onClick={onClose}>{p.close}</button>
        </div>
      </form>
    </section>
  )
}
