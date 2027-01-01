'use client'

// Session, role and the confidentiality gate for the whole review area.
// Nothing here grants anything: the server re-checks every request.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useLocale } from '../LocaleProvider'
import { ADMIN_MESSAGES } from '../../lib/i18nAdmin'
import { api, authClient, onSessionEnded } from '../../lib/admin/adminClient'
import { clearAdminCache } from '../../lib/admin/adminCache'
import s from './admin.module.css'
import AgreementText from '../AgreementText'
import ChangePassword from './ChangePassword'
import { ToastProvider, useToast } from './Toasts'
import { ActionButton, Skeleton } from './ui'

const Ctx = createContext(null)
export function useAdmin() { return useContext(Ctx) }

export function errorText(t, res) {
  const r = res?.data?.reason
  return t.errors[r] || t.errors.generic
}

// Says once that the server stopped accepting this session, with the way back.
function SessionWatch({ t, active, onSignIn }) {
  const toast = useToast()
  useEffect(() => {
    if (!active) { toast.dismiss('session'); return }
    return onSessionEnded(() => toast.show({ id: 'session', tone: 'error', text: t.sessionEnded, action: { label: t.feedback.signInAgain, onClick: onSignIn } }))
  }, [active, toast, t, onSignIn])
  return null
}

function SignIn({ t, onDone }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  async function submit(e) {
    e.preventDefault()
    const c = authClient()
    if (!c) { setMsg(t.signIn.unavailable); return }
    setBusy(true); setMsg('')
    const { error } = await c.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (error) { setMsg(!error.status || error.status >= 500 ? t.signIn.unavailable : t.signIn.failed); return }
    setPassword('')
    onDone()
  }
  return (
    <section className={s.card} aria-labelledby="signin-h">
      <h1 id="signin-h" className={s.h1}>{t.signIn.heading}</h1>
      <p className={s.lead}>{t.signIn.intro}</p>
      <form onSubmit={submit} className={s.form} noValidate>
        <label className={s.field}><span>{t.signIn.email}</span>
          <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" />
        </label>
        <label className={s.field}><span>{t.signIn.password}</span>
          <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" />
        </label>
        {msg && <p role="alert" className={s.error}>{msg}</p>}
        <ActionButton type="submit" className={s.primary} pending={busy} pendingLabel={t.signIn.working} disabled={!email || !password}>{t.signIn.submit}</ActionButton>
      </form>
    </section>
  )
}

function Gate({ t, locale, onDone, signOut }) {
  const [state, setState] = useState({ loading: true })
  const [lang, setLang] = useState(locale)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  useEffect(() => {
    let live = true
    api('GET', 'confidentiality').then((r) => { if (live) setState({ loading: false, res: r }) })
    return () => { live = false }
  }, [])
  if (state.loading) return <Skeleton label={t.loading} rows={1} />
  const v = state.res?.data?.version
  if (!state.res.ok) return <section className={s.card}><p role="alert" className={s.error}>{errorText(t, state.res)}</p></section>
  if (!v) {
    return (
      <section className={s.card}><h1 className={s.h1}>{t.confidentiality.heading}</h1>
        <p>{t.confidentiality.none}</p>
        <button className={s.secondary} onClick={signOut}>{t.confidentiality.signOut}</button>
      </section>
    )
  }
  const text = v.texts?.[lang]?.text || ''
  async function agree() {
    setBusy(true); setMsg('')
    const r = await api('POST', 'confidentiality/acknowledge', { versionId: v.id, language: lang })
    setBusy(false)
    if (!r.ok) { setMsg(errorText(t, r)); return }
    onDone()
  }
  return (
    <section className={s.card} aria-labelledby="conf-h">
      <h1 id="conf-h" className={s.h1}>{t.confidentiality.heading}</h1>
      <p className={s.lead}>{t.confidentiality.intro}</p>
      <div role="group" aria-label={t.confidentiality.readIn} className={s.row}>
        {['en', 'ar'].map((l) => (
          <button key={l} type="button" className={l === lang ? s.tabOn : s.tab} aria-pressed={l === lang} onClick={() => setLang(l)}>
            {l === 'en' ? t.confidentiality.languageEn : t.confidentiality.languageAr}
          </button>
        ))}
      </div>
      <div className={s.commitment} role="region" aria-label={t.confidentiality.textRegion} lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <AgreementText text={text} headingOffset={1} />
      </div>
      {msg && <p role="alert" className={s.error}>{msg}</p>}
      <div className={s.row}>
        <ActionButton className={s.primary} pending={busy} pendingLabel={t.confidentiality.working} onClick={agree}>{t.confidentiality.submit}</ActionButton>
        <button className={s.secondary} onClick={signOut}>{t.confidentiality.signOut}</button>
      </div>
    </section>
  )
}

export default function AdminProvider({ children }) {
  const { locale } = useLocale()
  const t = ADMIN_MESSAGES[locale === 'ar' ? 'ar' : 'en']
  const [phase, setPhase] = useState('loading')
  const [me, setMe] = useState(null)
  const [account, setAccount] = useState(null)
  const [changing, setChanging] = useState(false)
  const owner = useRef(null)

  const load = useCallback(async () => {
    const c = authClient()
    if (!c) { setPhase('unavailable'); return }
    const { data } = await c.auth.getSession()
    if (!data?.session) { setPhase('signedout'); return }
    const email = data.session.user?.email || null
    if (owner.current && owner.current !== email) clearAdminCache()
    owner.current = email
    setAccount(email)
    const r = await api('GET', 'me')
    if (r.status === 401) { await c.auth.signOut(); setPhase('signedout'); return }
    if (r.status === 404) { setPhase('unavailable'); return }
    if (r.status === 403) { setPhase('forbidden'); return }
    if (!r.ok) { setPhase('unavailable'); return }
    setMe(r.data)
    // Keep this browser's visits out of the public activity counts.
    api('POST', 'metrics-exclusion', {}).catch(() => {})
    setPhase(r.data.confidentiality_required && !r.data.acknowledged ? 'gate' : 'ready')
  }, [])
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the server on mount
  useEffect(() => { load() }, [load])

  const signOut = useCallback(async () => {
    const c = authClient()
    if (c) await c.auth.signOut()
    clearAdminCache()
    setMe(null); setChanging(false); setPhase('signedout')
  }, [])

  const value = useMemo(() => ({ me, t, locale, signOut, reload: load }), [me, t, locale, signOut, load])

  const pathname = usePathname()
  let body
  if (phase === 'loading') body = <Skeleton label={t.loading} rows={2} />
  else if (phase === 'signedout') body = <SignIn t={t} onDone={load} />
  else if (phase === 'unavailable') body = <section className={s.card}><h1 className={s.h1}>{t.unavailable.heading}</h1><p>{t.unavailable.body}</p></section>
  else if (phase === 'forbidden') body = <section className={s.card}><h1 className={s.h1}>{t.forbidden.heading}</h1><p>{t.forbidden.body}</p><button className={s.secondary} onClick={signOut}>{t.nav.signOut}</button></section>
  else if (phase === 'gate') body = <Gate t={t} locale={locale} onDone={load} signOut={signOut} />
  else body = children

  return (
    <Ctx.Provider value={value}>
      <ToastProvider t={t}>
      <SessionWatch t={t} active={phase === 'ready'} onSignIn={signOut} />
      <div className={s.wrap} data-admin-area>
        {phase === 'ready' && me && (
          <nav className={s.nav} aria-label={t.areaName}>
            <Link href="/admin" aria-current={pathname === '/admin' ? 'page' : pathname?.startsWith('/admin/review') ? 'true' : undefined}>{t.nav.queue}</Link>
            {me.role === 'administrator' && <Link href="/admin/scorecard" aria-current={pathname === '/admin/scorecard' ? 'page' : undefined}>{t.nav.scorecard}</Link>}
            {me.role === 'administrator' && <Link href="/admin/insights" aria-current={pathname === '/admin/insights' ? 'page' : undefined}>{t.nav.insights}</Link>}
            {me.role === 'administrator' && <Link href="/admin/settings" aria-current={pathname === '/admin/settings' ? 'page' : undefined}>{t.nav.settings}</Link>}
            <span className={s.spacer} />
            <span className={s.muted}>{t.nav.signedInAs(t.roles[me.role])}</span>
            {account && <button className={s.link} aria-expanded={changing} onClick={() => setChanging(!changing)}>{t.password.heading}</button>}
            <button className={s.link} onClick={signOut}>{t.nav.signOut}</button>
          </nav>
        )}
        {phase === 'ready' && changing && <ChangePassword t={t} email={account} onClose={() => setChanging(false)} />}
        {body}
      </div>
      </ToastProvider>
    </Ctx.Provider>
  )
}
