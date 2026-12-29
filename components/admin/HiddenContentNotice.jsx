'use client'

// A full-text file is published as it is, so a supervisor's comments or
// tracked changes would go public with it. Shown above the decision.
import { useEffect, useState } from 'react'
import { api } from '../../lib/admin/adminClient'
import s from './admin.module.css'

export default function HiddenContentNotice({ r, paperId }) {
  const [result, setResult] = useState(null)

  useEffect(() => {
    let live = true
    api('GET', `reviews/${paperId}/files/check`).then((x) => { if (live && x.ok) setResult(x.data) })
    return () => { live = false }
  }, [paperId])

  if (!result) return null
  if (!result.checked) return <p className={s.muted} role="status">{r.hiddenUnchecked}</p>
  if (!result.comments && !result.tracked) return null
  const found = [result.comments ? r.hiddenComments(result.comments) : null, result.tracked ? r.hiddenTracked : null].filter(Boolean)
  return (
    <div className={s.banner} role="status" data-hidden-content>
      <p className={s.bannerTitle}>{r.hiddenTitle}</p>
      <p className={s.bannerText}>{r.hiddenBody(found.join(r.hiddenJoin))}</p>
    </div>
  )
}
