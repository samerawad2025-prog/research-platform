'use client'

// The private link is the only way back to a submission, and on a phone
// (above all inside a chat app's browser) the address bar is hard to copy
// from. Copy only: the link goes to the clipboard and nowhere else.

import { useState } from 'react'
import styles from './ConfirmationScreen.module.css'

export default function KeepLink({ token, text, t }) {
  const [state, setState] = useState(null)

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/confirm/${token}`)
      setState('copied')
    } catch {
      setState('failed')
    }
  }

  return (
    <div className={styles.keepLink} data-keep-link>
      <p className={styles.keepLinkText}>{text}</p>
      <button type="button" className={styles.keepLinkButton} onClick={copy}>{t.button}</button>
      <p role="status" aria-live="polite" className={styles.keepLinkStatus}>
        {state === 'copied' ? t.copied : state === 'failed' ? t.failed : ''}
      </p>
    </div>
  )
}
