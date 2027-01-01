'use client'

// The article's text as the identity lays it out (docs/article-identity.md),
// on the study page and in the editor's preview. A paragraph that still
// matches the one drafted offers the abstract sentence it rests on.

import { useId, useState } from 'react'
import { parseArticle, paragraphKey } from '../../lib/public/articleFormat'
import { QuoteIcon, UpIcon } from './articleIcons'
import s from './article.module.css'

function Paragraph({ t, text, backing, className, onQuote }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  if (!backing) return <p className={className} dir="auto">{text}</p>
  const cut = text.trimEnd().lastIndexOf(' ') + 1
  return <>
    <p className={className} dir="auto">{text.slice(0, cut)}<span className={s.keep}>{text.slice(cut).trimEnd()}
      <button type="button" className={s.chip} aria-expanded={open} aria-controls={id} aria-label={t.showPassage} title={t.showPassage}
        onClick={() => { if (!open) onQuote?.(); setOpen(!open) }}><QuoteIcon /></button></span></p>
    <blockquote id={id} className={s.quote} hidden={!open}>
      <span className={s.quoteFrom}>{t.fromAbstract}</span>
      <span dir="auto">{backing.quote}</span>
      <a className={s.toSource} href={backing.source === 'abstract_ar' ? '#abstract-ar' : '#abstract-en'} aria-label={t.askSee} title={t.askSee}><UpIcon /></a>
    </blockquote>
  </>
}

export default function ArticleBody({ t, body, evidence, onQuote }) {
  const article = parseArticle(body)
  const backingOf = (text) => {
    const key = paragraphKey(text)
    return Array.isArray(evidence) ? evidence.find((e) => e.key === key && typeof e.quote === 'string') : undefined
  }
  const paragraph = (text, className, key) => <Paragraph key={key} t={t} text={text} className={className} backing={backingOf(text)} onQuote={onQuote} />
  return <div className={s.body}>
    {article.standfirst && paragraph(article.standfirst, s.standfirst, 'standfirst')}
    {article.blocks.map((block, i) => {
      if (block.type === 'h') return <h3 key={i} className={s.heading} dir="auto">{block.text}</h3>
      // The key number, drawn out of the text as a pull line.
      if (block.type === 'figure') return <p key={i} className={s.figure} dir="auto"><bdi className={s.figureValue}>{block.value}</bdi> <span>{block.caption}</span></p>
      return paragraph(block.text, undefined, i)
    })}
    {article.takeaway && <div className={s.takeaway}>
      <h3 dir="auto">{article.takeaway.heading}</h3>
      {paragraph(article.takeaway.text, s.takeawayText, 'takeaway')}
    </div>}
  </div>
}
