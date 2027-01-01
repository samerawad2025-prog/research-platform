'use client'
import { useEffect, useId, useRef, useState } from 'react'
import { useLocale } from '../LocaleProvider'
import { KNOWLEDGE_MESSAGES } from '../../lib/i18nKnowledge'
import s from './knowledge.module.css'
import ArticleExplainer from './ArticleExplainer'
import { QuoteIcon, UpIcon } from './articleIcons'
// `hasArticle`: the page already shows the article (rendered on the server),
// so it is not shown a second time here.
export default function KnowledgeReader({publicId,canAsk,abstracts,fulltext,hasArticle}) {
  return <ReaderForPaper key={publicId} publicId={publicId} canAsk={canAsk} abstracts={abstracts} fulltext={fulltext} hasArticle={hasArticle}/>
}
function ReaderForPaper({publicId,canAsk,abstracts,fulltext,hasArticle}) {
  const {locale}=useLocale()
  const [question,setQuestion]=useState('')
  // Preserve the typed question on language changes, but never an old answer.
  return <ReaderSession key={locale} publicId={publicId} canAsk={canAsk} abstracts={abstracts} fulltext={fulltext} hasArticle={hasArticle} locale={locale} question={question} setQuestion={setQuestion}/>
}
const problem=(t,status,reason)=>reason==='daily_limit'?t.askDaily:reason==='site_limit'?t.askSite:status===429?t.askBusy:reason==='no_support'?t.askUnsupported:t.askFailed
// The sentence an answer rests on sits behind a small quotation mark at the end
// of the point, so a reader can check it without a line of text under each one.
function Point({t,claim}) {
  const [open,setOpen]=useState(false),id=useId()
  const cut=claim.text.trimEnd().lastIndexOf(' ')+1
  return <div className={s.point}>
    <p dir="auto">{claim.text.slice(0,cut)}<span className={s.keep}>{claim.text.slice(cut).trimEnd()}<button type="button" className={s.sourceChip} aria-expanded={open} aria-controls={id} aria-label={t.askBacked} title={t.askBacked} onClick={()=>setOpen(!open)}><QuoteIcon/></button></span></p>
    <blockquote id={id} dir="auto" hidden={!open}><span>{claim.quote}</span><a className={s.toSource} href={claim.source==='abstract_ar'?'#abstract-ar':'#abstract-en'} aria-label={t.askSee} title={t.askSee}><UpIcon/></a></blockquote>
  </div>
}
function ReaderSession({publicId,canAsk,abstracts,fulltext,hasArticle,locale,question,setQuestion}) {
  const t=KNOWLEDGE_MESSAGES[locale]
  const request=useRef(null),result=useRef(null)
  // The server already said whether this study takes questions, so the panel
  // is there from the first paint. The browser check only confirms it.
  const [available,setAvailable]=useState(canAsk===true),[article,setArticle]=useState(null),[answer,setAnswer]=useState(null),[asked,setAsked]=useState(''),[busy,setBusy]=useState(false),[slow,setSlow]=useState(false),[error,setError]=useState(''),[retry,setRetry]=useState(false)
  useEffect(()=>{
    let live=true;const ac=new AbortController()
    const timer=setTimeout(()=>ac.abort(),10000)
    fetch('/api/knowledge',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'source',publicId,language:locale}),cache:'no-store',signal:ac.signal})
      .then(async r=>{const data=await r.json();if(!live)return
        if(r.ok){setAvailable(true);setArticle(data.article||null)}
        else if(r.status===404){setAvailable(false);setArticle(null)}})
      .catch(()=>{}).finally(()=>clearTimeout(timer))
    return()=>{
      live=false;clearTimeout(timer);ac.abort()
      if(request.current){clearTimeout(request.current.timer);clearTimeout(request.current.slow);request.current.controller.abort();request.current=null}
    }
  },[publicId,locale])
  useEffect(()=>{
    if(!busy&&(answer||error))result.current?.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})
  },[busy,answer,error])
  function cancel(){
    const active=request.current
    if(!active)return
    request.current=null;clearTimeout(active.timer);clearTimeout(active.slow);active.controller.abort()
    setBusy(false);setError(t.cancelled);setRetry(false)
  }
  async function ask(text){
    const q=text.trim()
    if(request.current||!available||q.length<3)return
    const active={controller:new AbortController(),timer:null,slow:null,timedOut:false}
    request.current=active
    active.timer=setTimeout(()=>{active.timedOut=true;active.controller.abort()},35000)
    active.slow=setTimeout(()=>setSlow(true),7000)
    setBusy(true);setSlow(false);setError('');setAnswer(null);setAsked(q)
    try{
      const r=await fetch('/api/knowledge',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'ask',publicId,language:locale,question:q}),cache:'no-store',signal:active.controller.signal})
      const data=await r.json()
      if(request.current!==active)return
      if(r.ok)setAnswer(data)
      else if([404,409].includes(r.status)){setArticle(null);setAvailable(false);setError(t.unavailable);setRetry(false)}
      else{setError(problem(t,r.status,data.reason));setRetry(!['daily_limit','site_limit'].includes(data.reason))}
    }catch{
      if(request.current===active){setError(active.timedOut?t.timedOut:t.askFailed);setRetry(true)}
    }finally{
      clearTimeout(active.timer);clearTimeout(active.slow)
      if(request.current===active){request.current=null;setBusy(false)}
    }
  }
  // Enter sends, as in a chat; Shift+Enter still starts a new line.
  function keys(e){if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();ask(question)}}
  if(!available&&!error)return null
  return <>
    <section id="ask" className={s.ask} aria-labelledby="reader-heading">
      <h2 id="reader-heading">{t.reader}</h2><p className={s.askScope}>{t.askScope}</p>
      <div className={s.presets} role="group" aria-label={t.presetsLabel}>
        {t.presets.map(q=><button type="button" key={q} className={s.preset} aria-pressed={asked===q&&(busy||!!answer)} disabled={busy||!available} onClick={()=>ask(q)}>{q}</button>)}
      </div>
      <form className={s.composer} onSubmit={e=>{e.preventDefault();ask(question)}} aria-busy={busy}>
        <label className={s.hidden} htmlFor="research-question">{t.question}</label>
        <textarea id="research-question" dir="auto" rows={1} placeholder={t.askPlaceholder} enterKeyHint="send" value={question} onChange={e=>setQuestion(e.target.value)} onKeyDown={keys} maxLength={600} required minLength={3}/>
        <button className={s.button} disabled={busy||!available||question.trim().length<3}>{t.ask}</button>
      </form>
      <div ref={result} className={s.result} aria-live="polite">
        {busy&&<div className={s.working}>
          <p role="status"><strong>{t.askWorking}</strong>{slow&&<span> {t.askSlow}</span>}</p>
          <span className={s.skeleton}/><span className={s.skeleton}/><span className={s.skeleton}/>
          <button className={s.quiet} type="button" onClick={cancel}>{t.cancel}</button>
        </div>}
        {error&&<div className={s.problem}><p role="alert">{error}</p>{retry&&<button type="button" className={s.quiet} onClick={()=>ask(asked||question)}>{t.askRetry}</button>}</div>}
        {answer&&<div className={s.answer}>
          <p className={s.asked} dir="auto">{asked}</p>
          {answer.insufficient?<p>{t.askInsufficient}</p>:<>{answer.claims.map((c,i)=><Point key={i} t={t} claim={c}/>)}<p className={s.hint}>{t.askCaution}</p></>}
        </div>}
      </div>
      <p className={s.privacy}>{t.askPrivacy} <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noopener noreferrer">{locale==='ar'?'شروط Google':'Google terms'}</a></p>
    </section>
    {article&&!hasArticle&&<ArticleExplainer article={article} locale={locale} publicId={publicId} abstracts={abstracts} fulltext={fulltext}/>}
  </>
}
