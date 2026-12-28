'use client'

// A ready message for the person who sent a study, shown once its page is
// public. The platform sends nothing: the administrator opens it in their own
// WhatsApp or mail app, or copies it. Only the public address goes in it,
// never the private confirmation link.
import { useState } from 'react'
import { AUTHOR_MESSAGES } from '../../lib/i18nAdmin'
import s from './admin.module.css'

function compose(lang, { name, title, link, submit }) {
  return AUTHOR_MESSAGES[lang].body({ name: (name || '').trim(), title: (title || '').trim(), link, submit })
}

export default function TellAuthor({ r, locale, paper, submitter, publicUrl }) {
  const [lang, setLang] = useState(locale === 'ar' ? 'ar' : 'en')
  // The message is rebuilt from the record unless this language was edited.
  const [edits, setEdits] = useState({})
  const [copiedText, setCopiedText] = useState('')
  const title = lang === 'ar' ? paper.title_ar || paper.title : paper.title || paper.title_ar
  // Rendered only after the review has loaded in the browser, so window exists.
  const link = new URL(publicUrl, window.location.origin).href
  const text = edits[lang] ?? compose(lang, { name: submitter?.name, title, link, submit: new URL('/submit', link).href })
  const copied = copiedText === text

  const phone = (submitter?.whatsapp_number || '').replace(/\D/g, '')
  const email = submitter?.email
  const subject = AUTHOR_MESSAGES[lang].subject

  async function copy() {
    try { await navigator.clipboard.writeText(text); setCopiedText(text) } catch { setCopiedText('') }
  }

  return (
    <section className={s.section} aria-labelledby="tell-h" data-section="tell-h">
      <h2 id="tell-h" className={s.h2}>{r.tellHeading}</h2>
      <div className={s.langPick} role="group" aria-label={r.tellLanguage}>
        {['ar', 'en'].map((l) => (
          <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>{l === 'ar' ? 'العربية' : 'English'}</button>
        ))}
      </div>
      <div className={s.tellActions}>
        {phone && <a className={s.mail} href={`https://wa.me/${phone}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">{r.tellWhatsapp}</a>}
        {email && <a className={phone ? s.filterToggle : s.mail} href={`mailto:${encodeURIComponent(email).replace('%40', '@')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`}>{r.tellEmail}</a>}
        <button type="button" className={s.filterToggle} onClick={copy}>{copied ? r.tellCopied : r.tellCopy}</button>
      </div>
      <details className={s.preview}>
        <summary>{r.tellPreview}</summary>
        <label className={s.field}>
          <textarea className={s.message} aria-label={r.tellMessage} dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang} value={text} onChange={(e) => setEdits({ ...edits, [lang]: e.target.value })} />
        </label>
      </details>
    </section>
  )
}
