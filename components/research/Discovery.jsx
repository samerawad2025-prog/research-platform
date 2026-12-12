'use client'
import Link from 'next/link'
import { useState } from 'react'
import { COMPARISON_MESSAGES } from '../../lib/i18nComparison'
import c from './comparison.module.css'
import CompareTray from './CompareTray'
import { useLocale } from '../LocaleProvider'
import { DISCOVERY_MESSAGES } from '../../lib/i18nDiscovery'
import s from './research.module.css'
import k from './knowledge.module.css'
export default function Discovery({question,result}){
 const {locale}=useLocale(),t=DISCOVERY_MESSAGES[locale],ct=COMPARISON_MESSAGES[locale]
 const [selected,setSelected]=useState([])
 const titleOf=r=>locale==='ar'?r.titleAr||r.title:r.title||r.titleAr
 // Exactly two studies, and only ones still in the current results.
 const visible=selected.filter(x=>result.items.some(r=>r.publicId===x.id))
 const picked=id=>visible.findIndex(x=>x.id===id)
 function toggle(id,title){setSelected(()=>visible.some(x=>x.id===id)?visible.filter(x=>x.id!==id):visible.length<2?[...visible,{id,title}]:visible)}
 return <div className={s.wrap}>
  <p className={s.eyebrow}><Link className={s.link} href="/research">{t.browse}</Link></p>
  <header className={s.catalogueHero}><h1 className={s.h1}>{t.title}</h1><p className={s.lead}>{t.intro}</p></header>
  <form action="/research/discover" method="get" role="search" aria-label={t.title}>
   <label htmlFor="discovery-question">{t.label}</label>
   <div className={s.search}><input id="discovery-question" name="q" type="search" defaultValue={question} placeholder={t.placeholder} maxLength={200} required dir="auto"/><button className={s.button}>{t.search}</button></div>
  </form>
  <p className={k.hint}>{t.scope}</p>
  {!question&&<div><p>{t.examples}</p><ul>{[t.example1,t.example2].map(q=><li key={q}><Link href={'/research/discover?q='+encodeURIComponent(q)} lang="en" dir="ltr">{q}</Link></li>)}</ul></div>}
  {!!question&&<section aria-live="polite">
   {!!result.terms.length&&<p>{t.terms}: <bdi>{result.terms.join(' · ')}</bdi></p>}
   {result.unavailable?<p role="alert">{t.unavailable}</p>:<>
    {!result.terms.length?<p>{t.needed}</p>:<><p>{t.count(result.items.length)}</p>
     {!result.items.length&&<div className={s.empty}><h2>{t.empty}</h2><p>{t.emptyHelp}</p></div>}
     {result.limited&&<p>{t.limited}</p>}
     {result.items.length>1&&<p className={k.hint}>{ct.chooseResults}</p>}
     {result.items.map(r=>{const slot=picked(r.publicId);return <article key={r.publicId} className={k.panel+(slot>=0?' '+c.picked:'')}>
      {result.items.length>1&&<label className={c.choice} data-study={slot>=0?slot:undefined}>
       <input type="checkbox" checked={slot>=0} disabled={visible.length>=2&&slot<0} onChange={()=>toggle(r.publicId,titleOf(r))} aria-label={ct.select+': '+titleOf(r)}/>
       <span>{slot>=0?ct.study(ct.studyLabels[slot]):visible.length>=2?ct.full:ct.select}</span>
      </label>}
      <h2 dir="auto"><Link href={'/research/'+r.publicId}>{titleOf(r)}</Link></h2>
      <p>{r.year?<>{r.year} · </>:null}{t.matched}: <bdi>{r.matched.join(' · ')}</bdi></p>
      {r.excerpts.length?r.excerpts.map(p=><div key={p.field}><h3>{t.passage}</h3><blockquote dir="auto" lang={p.field==='abstract_ar'?'ar':'en'}>{p.before?'…':''}{p.text}{p.after?'…':''}</blockquote>
       <Link href={'/research/'+r.publicId+'#'+(p.field==='abstract_ar'?'abstract-ar':'abstract-en')}>{t.open}</Link></div>):<p>{t.titleOnly}</p>}
     </article>})}
     {result.items.length>1&&<CompareTray selected={visible} question={question} onRemove={id=>setSelected(visible.filter(x=>x.id!==id))} onClear={()=>setSelected([])}/>}
    </>}
   </>}
   <Link className={s.link} href={'/research?q='+encodeURIComponent(result.terms.join(' ')||question)}>{t.fallback}</Link>
  </section>}
 </div>
}
