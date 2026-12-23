'use client'

// Mounted only while the confirmation form shows final details. What it
// sees on arrival is the base; anything typed over it is kept in this tab
// (lib/confirm/draft.js) and put back after a reload.

import { useEffect, useRef, useState } from 'react'
import { readDraft, saveDraft, snapshot } from '../lib/confirm/draft'
import styles from './ConfirmationScreen.module.css'

export default function DraftKeeper({ token, values, researchers, onRestore, onDiscard, t }) {
  const start = useRef(null)
  const [restored, setRestored] = useState(false)

  useEffect(() => {
    if (!start.current) {
      start.current = { values, researchers, base: snapshot(values, researchers) }
      const draft = readDraft(token, start.current.base)
      if (draft) {
        onRestore(draft)
        setRestored(true)
      }
      return
    }
    saveDraft(token, start.current.base, values, researchers)
  }, [token, values, researchers, onRestore])

  if (!restored) return null
  return (
    <div className={styles.draftNotice} role="status">
      <p>{t.restored}</p>
      <button
        type="button"
        className={styles.linkButton}
        onClick={() => {
          onDiscard(start.current)
          setRestored(false)
        }}
      >
        {t.discard}
      </button>
    </div>
  )
}
