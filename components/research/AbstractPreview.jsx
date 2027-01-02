'use client'

// The abstract on a browse-page card: the first three lines, and the rest in
// place when a reader asks for it. The catalogue only sends the opening of
// each abstract, so the page stays light; "Read more" fetches the full text.

import { useId, useRef, useState } from 'react'
import { previewOf, directionOf, loadAbstract } from '../../lib/public/abstractPreview'
import s from './research.module.css'

export default function AbstractPreview({ publicId, snippet, lang, title, t, retryLabel, locale }) {
  const { text, cut } = previewOf(snippet)
  const [full, setFull] = useState(null)
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState('idle') // idle | loading | error | gone
  const box = useRef(null)
  const textId = useId()

  async function more() {
    if (status === 'loading') return
    if (full !== null) return setOpen(true)
    setStatus('loading')
    const r = await loadAbstract(publicId, lang)
    if (r.status === 'ok') {
      setFull(r.text)
      setOpen(true)
      setStatus('idle')
    } else setStatus(r.status)
  }

  function less() {
    setOpen(false)
    // A long abstract closed from its end would leave the reader far below
    // the card, so bring the card back into view.
    requestAnimationFrame(() => {
      const card = box.current?.closest('li')
      // scroll-padding is the room the sticky header takes.
      const clear = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
      if (card && card.getBoundingClientRect().top < clear) card.scrollIntoView({ block: 'start' })
    })
  }

  const label = open ? t.showLess : status === 'loading' ? t.abstractLoading : status === 'error' ? retryLabel : t.readMore
  const problem = status === 'error' ? t.abstractError : status === 'gone' ? t.abstractGone : ''

  return (
    // aria-live off: the results list around this card is a live region, and
    // opening an abstract should not read all of it out unasked.
    <div ref={box} className={open ? s.previewOpen : s.preview} dir={directionOf(text)} aria-live="off">
      <p id={textId} className={open ? s.abstractFull : cut ? s.abstractCut : undefined} lang={lang || undefined}>{open ? full : text}</p>
      {cut && status !== 'gone' && (
        <span className={s.moreSlot}>
          <button type="button" className={s.more} onClick={open ? less : more} aria-expanded={open} aria-controls={textId}
            aria-disabled={status === 'loading'} aria-label={t.abstractOf(label, title)} dir={locale === 'ar' ? 'rtl' : 'ltr'}>
            {label}
          </button>
        </span>
      )}
      <p className={s.previewProblem} role="status" lang={locale} dir="auto">{problem}</p>
    </div>
  )
}
