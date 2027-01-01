'use client'

// A thin progress line under a link while its page is loading. Place inside
// a next/link. It appears only if the wait passes a short delay, so a fast
// navigation shows nothing.

import { useLinkStatus } from 'next/link'
import styles from './LinkPending.module.css'

export default function LinkPending() {
  const { pending } = useLinkStatus()
  return pending ? <span aria-hidden="true" className={styles.line} data-link-pending="" /> : null
}
