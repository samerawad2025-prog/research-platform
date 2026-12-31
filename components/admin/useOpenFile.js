'use client'

// Opening the private original in a new tab. The tab is opened while the tap
// still counts (a phone blocks one opened after waiting for the server); if
// the browser refuses anyway, a plain link is offered instead.
import { useState } from 'react'
import { api } from '../../lib/admin/adminClient'
import { errorText } from './AdminProvider'

export default function useOpenFile(paperId, t) {
  const [state, setState] = useState({ opening: false, error: '', link: '' })
  async function open() {
    const tab = window.open('', '_blank')
    if (tab) {
      try { tab.document.title = t.review.opening; tab.document.body.textContent = t.review.opening } catch {}
      tab.opener = null
    }
    setState({ opening: true, error: '', link: '' })
    const res = await api('POST', `reviews/${paperId}/files/access`, { versionId: null })
    if (!res.ok) {
      tab?.close()
      setState({ opening: false, error: errorText(t, res), link: '' })
      return
    }
    const shown = !!tab && !tab.closed
    if (shown) tab.location.replace(res.data.url)
    setState({ opening: false, error: '', link: shown ? '' : res.data.url })
  }
  return { ...state, open }
}
