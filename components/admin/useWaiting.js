'use client'

// The submissions waiting for a decision, read beside the one on screen so the
// reviewer can go on to the next. The page waits for the list only briefly, so
// its buttons do not move once shown: if the list is slow or cannot be read,
// the review works as before and offers a retry.
import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../../lib/admin/adminClient'
import { readQueue, writeQueue } from '../../lib/admin/adminCache'
import { nextWaiting, waitingOthers } from '../../lib/admin/waiting'

const WAIT_MS = 1500

export default function useWaiting(paperId, submittedAt, enabled) {
  // The list read on the screen before this one is used until the new one comes.
  const [list, setList] = useState(() => readQueue('waiting')?.items || null)
  const [failed, setFailed] = useState(false)
  const [late, setLate] = useState(false)
  const latest = useRef(0)

  const refresh = useCallback(async () => {
    const turn = ++latest.current
    const res = await api('GET', 'queue?status=pending&confirmed=yes&limit=100')
    if (turn !== latest.current) return
    if (!res.ok) { setFailed(true); return }
    // Also fills the cache, so the next submission shows its title at once.
    writeQueue('waiting', res.data)
    setList(res.data.items || [])
    setFailed(false)
  }, [])
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the server on mount
  useEffect(() => { if (enabled) refresh() }, [enabled, refresh])
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), WAIT_MS)
    return () => clearTimeout(timer)
  }, [])

  return {
    // True once the page need not wait any longer.
    settled: !enabled || list !== null || failed || late,
    known: list !== null,
    failed,
    refresh,
    count: list ? waitingOthers(list, paperId).length : 0,
    next: list ? nextWaiting(list, paperId, submittedAt) : null,
  }
}
