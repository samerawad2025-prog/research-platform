'use client'
import Link from 'next/link'
import ResearchPlan from './ResearchPlan'
import ComparisonReader from './ComparisonReader'
import StudyBadge from './StudyBadge'
import {named} from './format'
import {useLocale} from '../LocaleProvider'
import {COMPARISON_MESSAGES} from '../../lib/i18nComparison'
import s from './research.module.css'
import c from './comparison.module.css'
// Two studies, labelled A and B, read side by side. The order on the page is
// the order of use: who the two studies are, the prepared questions both
// abstracts answer (quoted, with an optional AI explanation), the record
// details, then what to take away.
export default function Comparison({records,state,question='',terms=[]}) {
 const {locale}=useLocale(),t=COMPARISON_MESSAGES[locale]
 const title=p=>(locale==='ar'?p.title_ar||p.title:p.title||p.title_ar)||t.absent
 return <div className={s.wrap}>
  <p className={s.eyebrow}><Link className={s.link} href="/research">{t.browse}</Link>
   {question&&<><span aria-hidden="true" className={c.dot}>·</span><Link className={s.link} href={'/research/discover?q='+encodeURIComponent(question)}>{t.backToQuestion}</Link></>}</p>
  {state==='ready'?<Ready records={records} question={question} terms={terms} t={t} locale={locale} title={title}/>
   :state==='pick'?<Pick records={records} question={question} t={t} title={title}/>
   :<header className={c.hero}>
     <h1 className={c.h1}>{state==='choose'?t.chooseTitle:t.title}</h1>
     <p role="status" className={c.lead}>{t[state]}</p>
     <p className={c.heroAction}><Link className={c.heroButton} href="/research">{t.browse}</Link></p>
    </header>}
 </div>
}
// Links made before comparisons held two studies: offer each possible pair.
function Pick({records,question,t,title}){
 const pairs=[[0,1],[0,2],[1,2]]
 const href=pair=>'/research/compare?'+new URLSearchParams({ids:pair.map(i=>records[i].public_id).join(','),...(question?{q:question}:{})})
 return <>
  <header className={c.hero}><h1 className={c.h1}>{t.pickTitle}</h1><p className={c.lead}>{t.pick}</p></header>
  <ul className={c.pairs}>{pairs.map(pair=><li key={pair.join()} className={c.pairOption}>
   <ol className={c.pairStudies}>{pair.map((i,slot)=><li key={i}><StudyBadge index={slot}/><span dir="auto">{title(records[i])}</span>{records[i].year&&<span className={c.year}>{records[i].year}</span>}</li>)}</ol>
   <Link className={s.buttonSecondary} href={href(pair)}>{t.comparePair}</Link>
  </li>)}</ul>
 </>
}
function Ready({records,question,terms,t,locale,title}){
 // Shared with the paper page: a unit typed by the submitter is stored as
 // {text}, not as a named unit, and must not read as "not reported".
 const name=x=>named(x,locale)||''
 const ids=records.map(p=>p.public_id).join(',')
 const briefHref='/api/public/reading-brief?'+new URLSearchParams({ids,q:question,lang:locale}).toString()
 const lang=field=>field==='abstract_ar'?'ar':'en'
 const anchor=field=>field==='abstract_ar'?'abstract-ar':'abstract-en'
 const absent=text=><p className={c.absent}>{text}</p>
 // Every body cell carries its study's marker, shown when the table stacks on a phone.
 const cell=(p,i,content,props={})=><td role="cell" key={p.public_id} {...props}><span className={c.cellTag} aria-hidden="true"><StudyBadge index={i}/>{t.study(t.studyLabels[i])}</span>{content}</td>
 const row=(key,label,render,className)=><tr role="row" key={key} className={className}><th role="rowheader" scope="row">{label}</th>{records.map((p,i)=>cell(p,i,render(p,i)))}</tr>
 const details=[['year',p=>p.year],['institution',p=>name(p.institution)],['unit',p=>name(p.unit)],['type',p=>t[p.document_type]||p.document_type],['degree',p=>p.degree_type]]
 return <>
  <header className={c.hero}>
   <h1 className={c.h1}>{t.title}</h1>
   <p className={c.lead}>{t.intro}</p>
   <ol className={c.pair}>{records.map((p,i)=><li key={p.public_id} className={c.studyCard} data-study={i}>
    <StudyBadge index={i}/>
    <div className={c.studyBody}>
     <p className={c.studyName}>{t.study(t.studyLabels[i])}</p>
     <h2 className={c.studyTitle}><Link href={`/research/${p.public_id}`} dir="auto">{title(p)}</Link></h2>
     <p className={c.studyMeta}>{[p.year,name(p.institution),t[p.document_type]].filter(Boolean).map((v,j)=><span key={j}><bdi>{v}</bdi></span>)}</p>
    </div>
   </li>)}</ol>
  </header>
  <div className={c.toolbar}>
   {/* The one caveat the removed question list carried is kept here. */}
   <p className={c.scope}><span>{t.scope}</span> <span>{t.narrow}</span></p>
   <Link className={s.link} href="/research">{t.change}</Link>
  </div>
  <ComparisonReader records={records} question={terms.length?question:''}/>
  <section className={c.section} aria-labelledby="side-by-side-heading">
   <div className={c.sectionHead}><h2 id="side-by-side-heading" className={c.sectionTitle}>{t.groupRecord}</h2></div>
   <div className={c.scroll} role="region" aria-label={t.scroll} tabIndex={0}>
    <table className={c.table} role="table">
     <caption className={s.srOnly}>{t.title}</caption>
     <thead role="rowgroup"><tr role="row"><td role="cell" className={c.corner}/>{records.map((p,i)=><th role="columnheader" scope="col" key={p.public_id}>
      <span className={c.colHead}><StudyBadge index={i}/><span className={s.srOnly}>{t.study(t.studyLabels[i])}: </span><span className={c.colTitle} dir="auto">{title(p)}</span></span>
     </th>)}</tr></thead>
     <tbody role="rowgroup" className={c.compact}>
      {details.map(([key,value])=>row(key,t[key],p=>value(p)?<p dir="auto" className={c.value}>{value(p)}</p>:absent(t.absent)))}
      {row('abstract',t.abstract,p=>{
       const text=locale==='ar'?p.abstract_ar||p.abstract:p.abstract||p.abstract_ar
       if(!text)return absent(t.absent)
       const field=text===p.abstract_ar?'abstract_ar':'abstract'
       return <details className={c.full}><summary>{t.showAbstract}</summary><p dir="auto" lang={lang(field)}>{text}</p><Link href={`/research/${p.public_id}#${anchor(field)}`}>{t.source}</Link></details>
      },c.stack)}
     </tbody>
    </table>
   </div>
  </section>
  <section className={c.section} aria-labelledby="further-heading">
   <h2 id="further-heading" className={c.sectionTitle}>{t.further}</h2>
   <div className={c.briefCard}>
    <div><h3 className={c.briefTitle}>{t.briefTitle}</h3><p className={c.briefHelp}>{t.briefHelp}</p></div>
    <a className={s.buttonSecondary+' '+c.download} href={briefHref} download>
     <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false"><path d="M10 3v9m0 0l-3.5-3.5M10 12l3.5-3.5M4 15.5h12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
     {t.downloadBrief}
    </a>
   </div>
   <ResearchPlan records={records} question={question}/>
  </section>
 </>
}
