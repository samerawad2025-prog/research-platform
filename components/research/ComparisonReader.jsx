'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {useLocale} from '../LocaleProvider'
import {SYNTHESIS_MESSAGES} from '../../lib/i18nSynthesis'
import {KNOWLEDGE_MESSAGES} from '../../lib/i18nKnowledge'
import s from './knowledge.module.css'
const studyTitle=(r,locale)=>(locale==='ar'?r?.title_ar||r?.title:r?.title||r?.title_ar)||''
export default function ComparisonReader({records,question}){
  const {locale}=useLocale()
  const ids=records.map(r=>r.public_id)
  return <Session key={JSON.stringify([ids,question,locale])} records={records} question={question} locale={locale}/>
}
function Session({records,question,locale}){
  const t=SYNTHESIS_MESSAGES[locale],k=KNOWLEDGE_MESSAGES[locale]
  const ids=records.map(r=>r.public_id).join(',')
  const [available,setAvailable]=useState(null),[answer,setAnswer]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('')
  const [attempt,setAttempt]=useState(0),[blocked,setBlocked]=useState([])
  const active=useRef(null)
  const titleOf=r=>studyTitle(r,locale)
  const evidence=(items,named)=><details><summary>{t.evidence}</summary>{items.map((e,j)=>
    <div key={j}><blockquote dir="auto">{e.quote}</blockquote>
      <Link href={'/research/'+e.publicId+'#'+(e.source==='abstract_ar'?'abstract-ar':'abstract-en')} dir="auto">{named?titleOf(records.find(r=>r.public_id===e.publicId)):k.source}</Link>
    </div>)}</details>
  useEffect(()=>{
    let live=true;const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),10000)
    fetch('/api/knowledge/compare',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'source',ids:ids.split(','),language:locale}),cache:'no-store',signal:ac.signal})
      .then(async r=>{const data=await r.json();if(live){setAvailable(r.ok&&data.available===true);setBlocked(Array.isArray(data.blocked)?data.blocked:[])}})
      .catch(()=>{if(live)setAvailable(false)}).finally(()=>clearTimeout(timer))
    return()=>{live=false;clearTimeout(timer);ac.abort();if(active.current){clearTimeout(active.current.timer);active.current.ac.abort();active.current=null}}
  },[ids,locale,attempt])
  function cancel(){
    if(!active.current)return
    const request=active.current;active.current=null;clearTimeout(request.timer);request.ac.abort()
    setBusy(false);setError(k.cancelled)
  }
  async function ask(){
    if(!available||active.current||question.trim().length<3)return
    const request={ac:new AbortController(),timer:null,timedOut:false}
    active.current=request;request.timer=setTimeout(()=>{request.timedOut=true;request.ac.abort()},60000)
    setBusy(true);setError('');setAnswer(null)
    try{
      const r=await fetch('/api/knowledge/compare',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'ask',ids:ids.split(','),question,language:locale}),cache:'no-store',signal:request.ac.signal})
      const data=await r.json()
      if(active.current!==request)return
      if(r.ok)setAnswer(data)
      else {setError(r.status===429?k.rate:r.status===409?t.changed:r.status===413?t.large:t.unavailable);if([404,409].includes(r.status))setAvailable(false)}
    }catch{if(active.current===request)setError(request.timedOut?k.timedOut:t.unavailable)}
    finally{clearTimeout(request.timer);if(active.current===request){active.current=null;setBusy(false)}}
  }
  return <section className={s.panel} aria-labelledby="comparison-reader-heading">
    <h2 id="comparison-reader-heading">{t.title}</h2>
    {available===null?<p role="status">{t.checking}</p>:!available?<>
      <p role="status">{error||(blocked.length?t.notPermitted:t.unavailable)}</p>
      {!error&&blocked.length>0&&<details><summary>{t.whichStudies}</summary>
        <ul>{blocked.map(id=>{const r=records.find(x=>x.public_id===id);return <li key={id} dir="auto">{titleOf(r)||id}</li>})}</ul>
        <p className={s.hint}>{t.notPermittedHelp}</p>
      </details>}
      <button type="button" className={s.secondary} onClick={()=>{
        setAvailable(null);setAnswer(null);setError('');setAttempt(n=>n+1)
      }}>{t.retry}</button>
    </>:<>
      <p>{t.scope}</p>
      {blocked.length>0&&<p className={s.hint}>{t.partial(blocked.length,records.length)}</p>}
      <details><summary>{locale==='ar'?'معالجة السؤال والمصادر':'Question and source processing'}</summary><p>{t.privacy} <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noopener noreferrer">{locale==='ar'?'شروط Google':'Google terms'}</a></p></details>
      {question.trim().length<3?<p>{t.needQuestion}</p>:<><p dir="auto">{question}</p><button className={s.button} type="button" disabled={busy} onClick={ask}>{busy?k.working:t.ask}</button></>}
      {busy&&<button className={s.button} type="button" onClick={cancel}>{k.cancel}</button>}
      {error&&<p role="alert">{error}</p>}
    </>}
    {answer&&<div aria-live="polite">
      <p className={s.hint}>{answer.addressed?t.coverage(answer.addressed,answer.count):t.none}</p>
      {answer.addressed>0&&<p>{t.caution}</p>}
      <ul className={s.studyAnswers}>{records.map(r=>{
        const a=answer.answers.find(x=>x.publicId===r.public_id),blockedStudy=!a&&answer.blocked?.includes(r.public_id)
        if(!a&&!blockedStudy)return null
        return <li className={s.claim} key={r.public_id}>
          <h3 dir="auto">{titleOf(r)}</h3>
          <p className={s.status}>{blockedStudy?t.blockedStudy:t[a.addresses]}</p>
          {a&&a.addresses==='no'&&<p className={s.hint}>{t.noAnswer}</p>}
          {a&&a.addresses!=='no'&&<><p dir="auto">{a.text}</p>{evidence(a.evidence)}</>}
        </li>
      })}</ul>
      {answer.relations.length>0&&<><h3>{t.relations}</h3>{answer.relations.map((c,i)=><div className={s.claim} key={i}>
        <p dir="auto">{c.text}</p>{evidence(c.evidence,true)}
      </div>)}</>}
    </div>}
  </section>
}
