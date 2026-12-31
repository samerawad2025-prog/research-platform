'use client'

// A ready message for the person who sent a study, shown once its page is
// public. The platform sends nothing: the administrator opens it in their own
// WhatsApp, Gmail or mail app, or copies it. Only the public address goes in
// it, never the private confirmation link.
import { useState } from 'react'
import { AUTHOR_MESSAGES } from '../../lib/i18nAdmin'
import { gmailUrl, mailAppLink, isTouchDevice } from '../../lib/admin/mailLinks'
import s from './admin.module.css'

// The submitter is an author when they said so, or, for older submissions with
// no stated role, when the confirmed author list includes them. Someone who
// sent another person's work must not be told it is their own.
function isAuthor(submitter, authors) {
  const role = submitter?.claimed_role
  if (role === 'authorized_depositor') return false
  return role === 'author' || role === 'coauthor' || authors.some((a) => a.is_submitter)
}

export default function TellAuthor({ r, locale, paper, submitter, authors = [], publicUrl }) {
  const [lang, setLang] = useState(locale === 'ar' ? 'ar' : 'en')
  // The message is rebuilt from the record unless this language was edited.
  const [edits, setEdits] = useState({})
  const [copiedText, setCopiedText] = useState('')
  const [pasteNote, setPasteNote] = useState(false)
  // Rendered only after the review has loaded in the browser, so window exists.
  const link = new URL(publicUrl, window.location.origin).href
  const context = {
    name: (submitter?.name || '').trim(),
    title: ((lang === 'ar' ? paper.title_ar || paper.title : paper.title || paper.title_ar) || '').trim(),
    link,
    submit: new URL('/submit', link).href,
    type: paper.document_type,
    supervisor: (paper.supervisor_name || '').trim(),
    isAuthor: isAuthor(submitter, authors),
    authors: authors.map((a) => a.name),
  }
  const text = edits[lang] ?? AUTHOR_MESSAGES[lang].body(context)
  const subject = AUTHOR_MESSAGES[lang].subject(context)
  const copied = copiedText === text

  const phone = (submitter?.whatsapp_number || '').replace(/\D/g, '')
  const email = submitter?.email
  const touch = isTouchDevice()
  const mail = email ? mailAppLink({ to: email, subject, body: text }, { touch }) : null
  const emailStyle = phone ? s.tellSecondary : s.mail

  async function copy() {
    try { await navigator.clipboard.writeText(text); setCopiedText(text); return true } catch { setCopiedText(''); return false }
  }
  // The link opens the mail app; the message has to be on the clipboard first.
  async function copyForMailApp() {
    setPasteNote(await copy())
  }

  return (
    <section className={s.section} aria-labelledby="tell-h" data-section="tell-h">
      <h2 id="tell-h" className={s.h2}>{r.tellHeading}</h2>
      <div className={s.langPick} role="group" aria-label={r.tellLanguage}>
        {['ar', 'en'].map((l) => (
          <button key={l} type="button" aria-pressed={lang === l} onClick={() => { setLang(l); setPasteNote(false) }}>{l === 'ar' ? 'العربية' : 'English'}</button>
        ))}
      </div>
      <div className={s.tellActions}>
        {phone && <a className={s.mail} href={`https://wa.me/${phone}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">{r.tellWhatsapp}</a>}
        {email && !touch && <a className={emailStyle} href={gmailUrl({ to: email, subject, body: text })} target="_blank" rel="noopener noreferrer">{r.tellGmail}</a>}
        {email && <a className={touch ? emailStyle : s.tellSecondary} href={mail.href} onClick={mail.copyFirst ? copyForMailApp : undefined}>{touch ? r.tellEmail : r.tellOtherMail}</a>}
        <button type="button" className={s.tellSecondary} onClick={copy}>{copied ? r.tellCopied : r.tellCopy}</button>
      </div>
      {pasteNote && <p className={s.muted} role="status">{r.tellPaste}</p>}
      {email && <p className={s.muted}>{r.tellTo} <span className={s.address} dir="ltr">{email}</span></p>}
      <details className={s.preview}>
        <summary>{r.tellPreview}</summary>
        <label className={s.field}>
          <textarea className={s.message} aria-label={r.tellMessage} dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang} value={text} onChange={(e) => setEdits({ ...edits, [lang]: e.target.value })} />
        </label>
      </details>
    </section>
  )
}
