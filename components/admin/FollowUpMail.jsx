'use client'

// The way to write to a sender whose file could not be read. A computer gets
// Gmail's compose page (a mailto: link does nothing there without a mail
// program), with the mail-program link beside it; a phone gets its mail app.
import { gmailUrl, mailtoUrl, isTouchDevice } from '../../lib/admin/mailLinks'
import s from './admin.module.css'

export default function FollowUpMail({ r, email }) {
  const touch = isTouchDevice()
  const mail = { to: email, subject: r.followUpSubject }
  return (
    <p style={{ margin: 'var(--space-2) 0 0' }}>
      {touch
        ? <a className={s.mail} href={mailtoUrl(mail)}>{r.followUpEmail}</a>
        : <>
          <a className={s.mail} href={gmailUrl(mail)} target="_blank" rel="noopener noreferrer">{r.followUpEmail}</a>
          <a className={s.otherMail} href={mailtoUrl(mail)}>{r.tellOtherMail}</a>
        </>}
      <span className={s.address} dir="ltr">{email}</span>
    </p>
  )
}
