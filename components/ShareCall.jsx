'use client'

// "Share the call": invite others to submit, with the submission page's
// address. The same kind of plain links as "Share this research"
// (components/research/ShareStudy.jsx): each service's own share page, the
// device's share sheet where the browser has one, and Copy link. No
// third-party script, widget or tracker is loaded, and nothing is counted.

import { useState, useSyncExternalStore } from 'react'
import { useLocale } from './LocaleProvider'
import { messagesFor } from '../lib/i18n'
import { INVITE_MESSAGES } from '../lib/i18nInvite'
import { shareLinks } from '../lib/public/shareCard'
import s from './research/research.module.css'

// Groups in Sudan share mostly on WhatsApp, Telegram and Facebook; a call
// for submissions also travels on LinkedIn.
const SERVICES = [
  ['whatsapp', { en: 'WhatsApp', ar: 'واتساب' }],
  ['telegram', { en: 'Telegram', ar: 'تيليجرام' }],
  ['facebook', { en: 'Facebook', ar: 'فيسبوك' }],
  ['linkedin', { en: 'LinkedIn', ar: 'لينكدإن' }],
]

const noSubscription = () => () => {}
const useBrowserValue = (read, serverValue) => useSyncExternalStore(noSubscription, read, () => serverValue)

export default function ShareCall({ origin: permanentOrigin, headingId = 'share-call-h', level = 2, title, lead }) {
  const H = level === 3 ? 'h3' : 'h2'
  const { locale } = useLocale()
  const t = INVITE_MESSAGES[locale]
  const common = messagesFor(locale).research.record.share
  // Without a permanent address the page's own origin is used; it is
  // known only in the browser, so the links appear after hydration.
  const origin = useBrowserValue(() => window.location.origin, null)
  const canNative = useBrowserValue(() => typeof navigator.share === 'function', false)
  const [state, setState] = useState(null) // 'copied' | 'failed'
  const base = permanentOrigin || origin
  if (!base) return null
  const url = `${base}/submit`
  const links = shareLinks(t.shareText, url, t.whatsappText)

  async function nativeShare() {
    try { await navigator.share({ title: t.heading, text: t.shareText, url }) } catch { /* closed by the reader */ }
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
    <section className={s.share} aria-labelledby={headingId} data-share-call>
      <H id={headingId} className={s.shareTitle}>{title || t.shareTitle}</H>
      {lead && <p className={s.shareLead}>{lead}</p>}
      <div className={s.shareRow}>
        {canNative && <button type="button" className={s.button} onClick={nativeShare}>{common.native}</button>}
        {SERVICES.map(([key, name]) => (
          <a key={key} className={s.shareLink} href={links[key]} target="_blank" rel="noopener noreferrer nofollow" aria-label={common.on(name[locale] || name.en)} data-share={key}>
            {name[locale] || name.en}
          </a>
        ))}
        <button type="button" className={s.shareLink} onClick={copy}>{common.copyLink}</button>
      </div>
      <p role="status" aria-live="polite" className={state === 'failed' ? s.error : s.muted}>{state === 'copied' ? common.copied : state === 'failed' ? common.copyFailed : ''}</p>
      <p className={s.muted}>{common.note}</p>
    </section>
  )
}
