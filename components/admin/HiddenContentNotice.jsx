'use client'

// A full-text file is published as it is, so a supervisor's comments or
// tracked changes would go public with it. Shown above the decision, with its
// line held from the start so the buttons do not move when the answer arrives.
import { useEffect, useState } from 'react'
import { api } from '../../lib/admin/adminClient'
import { Icon } from './ui'
import s from './admin.module.css'
import f from './feedback.module.css'

export default function HiddenContentNotice({ t, paperId }) {
  const r = t.review
  const [result, setResult] = useState(null)

  useEffect(() => {
    let live = true
    api('GET', `reviews/${paperId}/files/check`).then((x) => { if (live) setResult(x.ok ? x.data : { checked: false }) })
    return () => { live = false }
  }, [paperId])

  if (!result) return <p className={f.checking} role="status"><span className={f.spinner} aria-hidden="true" />{t.feedback.checkingFile}</p>
  if (!result.checked) return <p className={s.muted} role="status">{r.hiddenUnchecked}</p>
  if (!result.comments && !result.tracked) return <p className={f.clean} role="status"><Icon name="check" />{t.feedback.fileClean}</p>
  const found = [result.comments ? r.hiddenComments(result.comments) : null, result.tracked ? r.hiddenTracked : null].filter(Boolean)
  return (
    <div className={s.banner} role="status" data-hidden-content>
      <p className={s.bannerTitle}>{r.hiddenTitle}</p>
      <p className={s.bannerText}>{r.hiddenBody(found.join(r.hiddenJoin))}</p>
    </div>
  )
}
