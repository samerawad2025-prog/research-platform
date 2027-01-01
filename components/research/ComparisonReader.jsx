'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {useLocale} from '../LocaleProvider'
import {SYNTHESIS_MESSAGES} from '../../lib/i18nSynthesis'
import {KNOWLEDGE_MESSAGES} from '../../lib/i18nKnowledge'
import {COMPARISON_MESSAGES} from '../../lib/i18nComparison'
import {sharedQuestions} from '../../lib/public/comparisonQuestions'
import StudyBadge from './StudyBadge'
import c from './comparison.module.css'
const studyTitle=(r,locale)=>(locale==='ar'?r?.title_ar||r?.title:r?.title||r?.title_ar)||''
const anchor=field=>field==='abstract_ar'?'abstract-ar':'abstract-en'
const lang=field=>field==='abstract_ar'?'ar':'en'
// Prepared questions only, never free text: each one is offered because both
// abstracts address it, and is answered at once by quoting them. The AI is an
// optional second step, one request per click, and a repeated click reuses
// the answer already on the page rather than spending another request.
export default function ComparisonReader({records,question}){
  const {locale}=useLocale()
  return <Session key={JSON.stringify([records.map(r=>r.public_id),question,locale])} records={records} question={question} locale={locale}/>
}
function Session({records,question,locale}){
  const t=SYNTHESIS_MESSAGES[locale],k=KNOWLEDGE_MESSAGES[locale],ct=COMPARISON_MESSAGES[locale]
  const ids=records.map(r=>r.public_id).join(',')
  const {offered,skipped}=sharedQuestions(records,locale,question)
  const [available,setAvailable]=useState(null),[blocked,setBlocked]=useState([]),[attempt,setAttempt]=useState(0)
  const [answers,setAnswers]=useState({}),[busy,setBusy]=useState(''),[errors,setErrors]=useState({})
  const active=useRef(null)
  const indexOf=id=>records.findIndex(r=>r.public_id===id)
  const label=i=>ct.study(ct.studyLabels[i])
  const questionText=key=>key==='search'?question:t.questions[key]
  const heading=key=>key==='search'?t.search(question):t.questions[key]
  useEffect(()=>{
    let live=true;const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),10000)
    fetch('/api/knowledge/compare',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'source',ids:ids.split(','),language:locale}),cache:'no-store',signal:ac.signal})
      .then(async r=>{const data=await r.json();if(live){setAvailable(r.ok&&data.available===true);setBlocked(Array.isArray(data.blocked)?data.blocked:[])}})
      .catch(()=>{if(live)setAvailable(false)}).finally(()=>clearTimeout(timer))
    return()=>{live=false;clearTimeout(timer);ac.abort();if(active.current){clearTimeout(active.current.timer);active.current.ac.abort();active.current=null}}
  },[ids,locale,attempt])
  const fail=(key,message)=>setErrors(e=>({...e,[key]:message}))
  function cancel(){
    if(!active.current)return
    const request=active.current;active.current=null;clearTimeout(request.timer);request.ac.abort()
    setBusy('');fail(request.key,k.cancelled)
  }
  async function explain(key){
    if(!available||active.current||answers[key])return
    const request={key,ac:new AbortController(),timer:null,timedOut:false}
    active.current=request;request.timer=setTimeout(()=>{request.timedOut=true;request.ac.abort()},60000)
    setBusy(key);fail(key,'')
    try{
      const r=await fetch('/api/knowledge/compare',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'ask',ids:ids.split(','),question:questionText(key),language:locale}),cache:'no-store',signal:request.ac.signal})
      const data=await r.json()
      if(active.current!==request)return
      if(r.ok)setAnswers(a=>({...a,[key]:data}))
      else {fail(key,r.status===429?k.rate:r.status===409?t.changed:r.status===413?t.large:data.reason==='no_support'?t.unverified:t.failed);if([404,409].includes(r.status))setAvailable(false)}
    }catch{if(active.current===request)fail(key,request.timedOut?k.timedOut:t.failed)}
    finally{clearTimeout(request.timer);if(active.current===request){active.current=null;setBusy('')}}
  }
  const aiOn=available===true
  const partial=aiOn&&blocked.length>0&&blocked.length<records.length
  const blockedIndex=partial?indexOf(blocked[0]):-1
  const clip=e=>(e.before?'…':'')+e.text+(e.after?'…':'')
  const rowName=key=>key==='search'?t.searchShort:ct[key]
  const skippedList=skipped.map(x=>rowName(x.key)).join(locale==='ar'?'، ':', ')
  const aiQuote=e=><figure className={c.evidence} data-study={indexOf(e.publicId)} key={e.publicId+e.source+e.quote}>
    <blockquote dir="auto" lang={lang(e.source)}>{e.quote}</blockquote>
    <figcaption><StudyBadge index={indexOf(e.publicId)}/><span className={c.evidenceStudy}>{label(indexOf(e.publicId))}</span>
      <Link href={'/research/'+e.publicId+'#'+anchor(e.source)}>{t.openSource}</Link></figcaption>
  </figure>
  function aiBlock(key){
    const answer=answers[key]
    if(busy===key)return <div className={c.loading} role="status" aria-live="polite">
      <div className={c.loadingText}><p><strong>{t.working}</strong> <span>{t.workingHint}</span></p>
        <button type="button" className={c.quiet} onClick={cancel}>{k.cancel}</button></div>
      <div className={c.aiGrid} aria-hidden="true">{records.map((r,i)=><div key={r.public_id} className={c.aiStudy} data-skeleton="true"><span className={c.skeleton}/><span className={c.skeleton}/><span className={c.skeleton}/></div>)}</div>
    </div>
    if(!answer)return <>
      {errors[key]&&<p role="alert" className={c.error}>{errors[key]}</p>}
      {aiOn&&<button type="button" className={c.explain} disabled={!!busy} onClick={()=>explain(key)} aria-describedby="compare-ai-notice">
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false"><path d="M10 2.5l1.6 4.3 4.4 1.7-4.4 1.6L10 14.5l-1.6-4.4L4 8.5l4.4-1.7zM15.5 13l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" fill="currentColor"/></svg>
        {t.explain}</button>}
    </>
    return <div className={c.ai} aria-live="polite">
      <p className={c.aiLabel}>{t.aiLabel}<span className={c.aiCoverage}>{answer.addressed?t.coverage(answer.addressed,answer.count):t.none}</span></p>
      <ul className={c.aiGrid}>{records.map((r,i)=>{
        const a=answer.answers.find(x=>x.publicId===r.public_id),blockedStudy=!a&&answer.blocked?.includes(r.public_id)
        if(!a&&!blockedStudy)return null
        const state=blockedStudy?'blocked':a.addresses
        return <li className={c.aiStudy} key={r.public_id}>
          <div className={c.answerHead}><StudyBadge index={i}/><span className={c.answerStudy}>{label(i)}</span>
            {!blockedStudy&&<span className={c.pill} data-state={state}>{t[state]}</span>}</div>
          {blockedStudy&&<p className={c.answerMuted}>{t.blockedStudy}</p>}
          {a&&a.addresses==='no'&&<p className={c.answerMuted}>{t.noAnswer}</p>}
          {a&&a.addresses!=='no'&&<><p className={c.answerText} dir="auto">{a.text}</p>
            <details className={c.aiQuotes}><summary>{t.evidence}</summary>{a.evidence.map(aiQuote)}</details></>}
        </li>
      })}</ul>
      {answer.relations.length>0&&<div className={c.relations}>
        <h4 className={c.relationsTitle}>{t.relations}</h4>
        <ul>{answer.relations.map((x,i)=><li key={i}><p className={c.answerText} dir="auto">{x.text}</p>
          <details className={c.aiQuotes}><summary>{t.evidence}</summary><div className={c.relationEvidence}>{x.evidence.map(aiQuote)}</div></details></li>)}</ul>
      </div>}
      {answer.addressed>0&&<p className={c.caution}>{t.caution}</p>}
    </div>
  }
  return <section className={c.section} aria-labelledby="comparison-reader-heading">
    <div className={c.sectionHead}>
      <h2 id="comparison-reader-heading" className={c.sectionTitle}>{t.title}</h2>
      <p className={c.sectionLead}>{t.lead}</p>
    </div>
    {offered.length>1&&<nav className={c.jump} aria-label={t.jump}>{offered.map((x,n)=><a key={x.key} href={'#q-'+x.key}><span aria-hidden="true">{n+1}</span>{rowName(x.key)}</a>)}</nav>}
    <div className={c.aiStatus}>
      {available===null&&<p role="status" className={c.state}>{t.checking}</p>}
      {/* Retrying helps only when the service failed, not when authors said no. */}
      {available===false&&(blocked.length>=records.length?<p role="status" className={c.state}>{t.notPermitted}</p>
        :<div className={c.state}><p role="status">{t.unavailable}</p>
          <button type="button" className={c.quiet} onClick={()=>{setAvailable(null);setAttempt(n=>n+1)}}>{t.retry}</button></div>)}
      {partial&&blockedIndex>=0&&<p className={c.state} data-tone="partial">{t.partial(ct.studyLabels[blockedIndex],ct.studyLabels[1-blockedIndex])}</p>}
      {aiOn&&offered.length>0&&<p id="compare-ai-notice" className={c.notice}>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.4"/><path d="M8 7.2v4M8 4.8v.1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
        <span>{t.notice} <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noopener noreferrer">{t.terms}</a></span></p>}
    </div>
    {!offered.length&&<p className={c.empty}>{t.nothingShared}</p>}
    <ol className={c.questionList}>{offered.map((topic,n)=><li key={topic.key} id={'q-'+topic.key} className={c.question}>
      <article aria-labelledby={'q-'+topic.key+'-title'}>
        <h3 id={'q-'+topic.key+'-title'} className={c.questionTitle}><span className={c.questionNumber} aria-hidden="true">{n+1}</span><span dir="auto">{heading(topic.key)}</span></h3>
        <div className={c.quoteGrid}>{records.map((p,i)=><div key={p.public_id} className={c.quoteColumn} data-study={i}>
          <p className={c.quoteHead}><StudyBadge index={i}/><span>{label(i)}</span><span className={c.quoteSource}>{t.quoted}</span></p>
          {topic.items[i].map((e,j)=><blockquote key={j} className={c.quote} dir="auto" lang={lang(e.field)}>{clip(e)}</blockquote>)}
          <Link className={c.quoteLink} href={'/research/'+p.public_id+'#'+anchor(topic.items[i][0].field)}>{t.openSource}</Link>
        </div>)}</div>
        <div className={c.aiArea}>{aiBlock(topic.key)}</div>
      </article>
    </li>)}</ol>
    {skipped.length>0&&<p className={c.skipped}>{t.skipped(skippedList)}</p>}
  </section>
}
