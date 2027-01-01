'use client'

// "Share this research" (launch plan day 2). Plain links to each service's
// own share page, plus the device's share sheet where the browser has one
// and a copy-link button. No third-party script, widget or tracker is
// loaded, and nothing is counted: the platform does not learn who shared.

import { useState, useSyncExternalStore } from 'react'
import { useLocale } from '../LocaleProvider'
import { messagesFor } from '../../lib/i18n'
import { shareText, whatsappText, shareLinks } from '../../lib/public/shareCard'
import s from './research.module.css'

// Ordered by how widely each is used for sharing in Sudan.
const SERVICES = [
  ['whatsapp', { en: 'WhatsApp', ar: 'واتساب' }],
  ['telegram', { en: 'Telegram', ar: 'تيليجرام' }],
  ['facebook', { en: 'Facebook', ar: 'فيسبوك' }],
  ['linkedin', { en: 'LinkedIn', ar: 'لينكدإن' }],
  ['x', { en: 'X', ar: 'إكس' }],
]

// Values that exist only in the browser: null/false while rendering on the
// server, the real value after hydration. Neither changes while the page
// is open, so there is nothing to subscribe to.
const noSubscription = () => () => {}
const useBrowserValue = (read, serverValue) => useSyncExternalStore(noSubscription, read, () => serverValue)

export default function ShareStudy({ record, url: permanentUrl, title }) {
  const { locale } = useLocale()
  const t = messagesFor(locale).research.record.share
  // Without a permanent address the page's own address is shared; it is
  // known only in the browser, so the links appear after hydration.
  const origin = useBrowserValue(() => window.location.origin, null)
  const canNative = useBrowserValue(() => typeof navigator.share === 'function', false)
  const [state, setState] = useState(null) // 'copied' | 'failed'
  const url = permanentUrl || (origin ? `${origin}/research/${record.public_id}` : null)
  if (!url) return null
  const text = shareText(record, locale)
  const links = shareLinks(text, url, whatsappText(record, locale))

  async function nativeShare() {
    try { await navigator.share({ title: record.title || record.title_ar || '', text, url }) } catch { /* closed by the reader */ }
  }
  async function copy() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('no clipboard')
      await navigator.clipboard.writeText(url)
      setState('copied')
    } catch {
      setState('failed')
    }
  }

  return (
    <section className={s.share} aria-labelledby="share-h">
      <h2 id="share-h" className={s.shareTitle}>{title || t.title}</h2>
      <div className={s.shareRow}>
        {canNative && <button type="button" className={s.button} onClick={nativeShare}>{t.native}</button>}
        {SERVICES.map(([key, name]) => (
          <a key={key} className={s.shareLink} href={links[key]} target="_blank" rel="noopener noreferrer nofollow" aria-label={t.on(name[locale] || name.en)} data-share={key}>
            {name[locale] || name.en}
          </a>
        ))}
        <button type="button" className={s.shareLink} onClick={copy}>{t.copyLink}</button>
      </div>
      <p role="status" aria-live="polite" className={state === 'failed' ? s.error : s.muted}>{state === 'copied' ? t.copied : state === 'failed' ? t.copyFailed : ''}</p>
      <p className={s.muted}>{t.note}</p>
    </section>
  )
}
