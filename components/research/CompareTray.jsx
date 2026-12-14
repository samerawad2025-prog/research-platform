'use client'
// The selection tray shared by the catalogue and question search. It sits
// after the results and sticks to the bottom of the screen while the reader
// scrolls, so the two chosen studies and the Compare action stay in view.
import Link from 'next/link'
import {useLocale} from '../LocaleProvider'
import {COMPARISON_MESSAGES} from '../../lib/i18nComparison'
import StudyBadge from './StudyBadge'
import s from './research.module.css'
import c from './comparison.module.css'
export default function CompareTray({selected,question='',onRemove,onClear,onCancel}){
  const {locale}=useLocale(),t=COMPARISON_MESSAGES[locale]
  const params=new URLSearchParams({ids:selected.map(x=>x.id).join(',')})
  if(question)params.set('q',question)
  return <div className={c.tray} role="group" aria-label={t.title}>
    <p className={c.trayStatus} role="status">{t.count(selected.length)}</p>
    <ol className={c.slots}>{[0,1].map(i=>{
      const x=selected[i]
      return <li key={i} className={c.slot} data-filled={x?'true':'false'}>
        <StudyBadge index={i}/>
        {x?<>
          <span className={c.slotTitle} dir="auto">{x.title}</span>
          <button type="button" className={c.slotRemove} onClick={()=>onRemove(x.id)} aria-label={t.remove(x.title)}>
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
          </button>
        </>:<span className={c.slotEmpty}>{t.slotEmpty}</span>}
      </li>
    })}</ol>
    <div className={c.trayActions}>
      {selected.length===2
        ?<Link className={s.button+' '+c.trayCompare} href={'/research/compare?'+params}>{t.compareNow}</Link>
        :<button type="button" className={s.button+' '+c.trayCompare} disabled>{t.compareNow}</button>}
      {onCancel
        ?<button type="button" className={c.quiet} onClick={onCancel}>{t.cancel}</button>
        :selected.length>0&&<button type="button" className={c.quiet} onClick={onClear}>{t.clear}</button>}
    </div>
  </div>
}
