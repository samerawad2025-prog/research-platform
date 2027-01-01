'use client'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { authClient } from '../../lib/admin/adminClient'
import { useAdmin } from './AdminProvider'
import { useToast } from './Toasts'
import { ActionButton, ConfirmDialog, Skeleton } from './ui'
import { KNOWLEDGE_MESSAGES } from '../../lib/i18nKnowledge'
import { REVIEW_ACTIONS } from '../../lib/i18nReviewActions'
import s from '../research/knowledge.module.css'
import a from './admin.module.css'
import ArticleClosing from '../research/ArticleClosing'
import ArticleBody from '../research/ArticleBody'
import { articleFonts } from '../research/articleFonts'
import { checkArticle, readingMinutes } from '../../lib/public/articleFormat'
import art from '../research/article.module.css'
// What the draft still breaks in the writing identity. Warnings to read, never
// a block: the editor decides.
function Checks({t,form,source}) {
  const found=checkArticle(form,source)
  return <section className={s.panel} aria-labelledby="checks-title">
    <h2 id="checks-title">{t.checksTitle}</h2>
    {found.length===0?<p>{t.checksPass}</p>:<ul>{found.map((c,i)=><li key={i}><bdi>{t.languageName[c.language]}</bdi>: {t.checks[c.id](c.detail)}</li>)}</ul>}
  </section>
}
// The server answers within 75 seconds; past that the button must not keep turning.
const TIMEOUT_MS=90000
export default function ArticleWorkspace({paperId}) {
  const {locale,me,t:admin}=useAdmin(),t=KNOWLEDGE_MESSAGES[locale]
  const toast=useToast()
  const [checking,setChecking]=useState(false)
  const [state,setState]=useState(null),[form,setForm]=useState(null),[dirty,setDirty]=useState(false),[reviewed,setReviewed]=useState(false),[pending,setPending]=useState(''),[message,setMessage]=useState(''),[problem,setProblem]=useState(null),[confirming,setConfirming]=useState(false)
  const busy=!!pending
  const request=useCallback(async body=>{
    const c=authClient(),session=await c?.auth.getSession()
    const token=session?.data?.session?.access_token
    if(!token)throw new Error('unavailable')
    const r=await fetch('/api/knowledge/admin',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({...body,paperId}),cache:'no-store',signal:AbortSignal.timeout?.(TIMEOUT_MS)})
    const data=await r.json()
    if(!r.ok)throw new Error(data.reason||'unavailable')
    return data
  },[paperId])
  const load=useCallback(async()=>{
    setChecking(true);setMessage('')
    try{
      const d=await request({action:'load'});setState(d)
      setForm(d.draft?Object.fromEntries(['headline','headline_ar','body_en','body_ar'].map(k=>[k,d.draft[k]||''])):null)
      setDirty(false);setReviewed(false);return true
    }catch{setState(null);setMessage(t.unavailable);return false}
    finally{setChecking(false)}
  },[request,t.unavailable])
  // eslint-disable-next-line react-hooks/set-state-in-effect -- remote editor state
  useEffect(()=>{load()},[load])
  // The pressed button shows progress; the result floats into view, and a
  // failure is written under that button.
  async function act(action){
    setPending(action);setProblem(null)
    try{
      await request({action,...(action==='save'?{hash:state.source.hash,content:form}:{}),...(action==='publish'?{versionId:state.draft.id,reviewed}: {})})
      if(await load()){
        const publicId=state.source?.public_id
        toast.show({id:'article',text:action==='publish'?admin.feedback.articlePublished:action==='unpublish'?admin.feedback.articleRemoved:t.draftSaved,
          action:action==='publish'&&publicId?{label:REVIEW_ACTIONS[locale].view,href:'/research/'+publicId}:null})
      }
    }catch(e){setProblem({action,text:e.message==='rate_limit'?t.rate:['conflict','source_changed'].includes(e.message)?t.sourceChanged:t.articleErrors?.[e.message]||t.unavailable})}
    finally{setPending('');setConfirming(false)}
  }
  const failed=action=>problem?.action===action&&<p role="alert" className={a.error}>{problem.text}</p>
  if(me.role!=='administrator')return <p>{t.unavailable}</p>
  return <div className={s.editor}>
    <Link href={'/admin/review/'+paperId}>{t.back}</Link><h1>{t.editor}</h1>
    {message&&<p role="status">{message}</p>}
    {!state&&checking&&<Skeleton label={t.working} rows={2}/>}
    {!state&&!checking&&<button className={s.button} disabled={busy} onClick={load}>{t.reload}</button>}
    {state&&!state.source&&<section className={s.panel} aria-labelledby="article-readiness-title">
      <h2 id="article-readiness-title">{t.readinessTitle}</h2>
      <ul>{(state.readiness?.reasons?.length?state.readiness.reasons:['unavailable']).map(reason=><li key={reason}>{t.articleSteps[reason]||t.articleSteps.unavailable}</li>)}</ul>
      <ActionButton className={s.button} pending={checking} pendingLabel={t.working} disabled={busy} onClick={load}>{t.checkReadiness}</ActionButton>
    </section>}
    {state?.source&&<>
      <p>{t.scope}</p>
      <details className={s.panel}><summary>{t.sourceTitle}</summary>
        {['abstract','abstract_ar'].map(k=>state.source.source[k]&&<p key={k} dir="auto" className={s.prose}>{state.source.source[k]}</p>)}
      </details>
      <ActionButton className={s.button} pending={pending==='generate'} pendingLabel={t.working} disabled={busy||dirty} onClick={()=>act('generate')}>{t.generate}</ActionButton>
      {failed('generate')}
      {form?<div>
        <p className={s.hint}>{t.editHint}</p>
        <p className={s.hint}>{t.markupHint}</p>
        <p>{t.version}: {state.draft.version_number}</p>
        {['headline','headline_ar','body_en','body_ar'].map((k,i)=><div className={s.field} key={k}>
          <label htmlFor={'article-'+k}>{[t.headline,t.headlineAr,t.body,t.bodyAr][i]}</label>
          {i<2?<input id={'article-'+k} dir={k.endsWith('_ar')?'rtl':'ltr'} value={form[k]} maxLength={250} onChange={ev=>{setForm({...form,[k]:ev.target.value});setDirty(true);setReviewed(false)}}/>:
          <textarea id={'article-'+k} dir={k.endsWith('_ar')?'rtl':'ltr'} value={form[k]} maxLength={12000} onChange={ev=>{setForm({...form,[k]:ev.target.value});setDirty(true);setReviewed(false)}}/>}
        </div>)}
        <Checks t={t} form={form} source={state.source.source}/>
        <details className={s.panel}><summary>{t.previewArticle}</summary>
          {['en','ar'].map(lang=>{const m=KNOWLEDGE_MESSAGES[lang],body=lang==='ar'?form.body_ar:form.body_en
            return <section key={lang} className={art.article+' '+articleFonts} lang={lang} dir={lang==='ar'?'rtl':'ltr'}>
              <p className={art.time}>{m.article} · {m.readingTime(readingMinutes(body,lang))}</p>
              <h2 className={art.headline}>{lang==='ar'?form.headline_ar:form.headline}</h2>
              <ArticleBody t={m} body={body} evidence={state.draft.source_evidence?.[lang]}/>
            </section>})}
          <p className={s.hint}>{t.previewQuotes}</p>
        </details>
        <details className={s.panel}><summary>{t.endingPreview}</summary><ArticleClosing publicId={state.source.public_id} locale={locale}/></details>
        <ActionButton className={s.secondary} pending={pending==='save'} pendingLabel={t.working} disabled={busy||!dirty} onClick={()=>act('save')}>{t.save}</ActionButton>
        {failed('save')}
        <label className={s.check}><input type="checkbox" checked={reviewed} onChange={ev=>setReviewed(ev.target.checked)}/>{t.review}</label>
        <ActionButton className={s.button} pending={pending==='publish'} pendingLabel={t.working} disabled={busy||dirty||!reviewed||state.draft.source_hash!==state.source.hash} onClick={()=>act('publish')}>{t.publish}</ActionButton>
        {failed('publish')}
      </div>:<p>{t.empty}</p>}
    </>}
    {state?.published_version_id&&<div className={s.actions}><ActionButton className={s.secondary} pending={pending==='unpublish'&&!confirming} pendingLabel={t.working} disabled={busy} onClick={()=>setConfirming(true)}>{t.unpublish}</ActionButton>{failed('unpublish')}</div>}
    <ConfirmDialog open={confirming} title={admin.feedback.unpublishTitle} body={admin.feedback.unpublishBody} confirmLabel={t.unpublish} cancelLabel={admin.cancel}
      pending={pending==='unpublish'} pendingLabel={t.working} onConfirm={()=>act('unpublish')} onCancel={()=>setConfirming(false)}/>
  </div>
}
