// lib/admin/mailLinks.js
//
// Links that open a ready email in the administrator's own mail. The platform
// sends nothing itself.
//
// A mailto: link does nothing at all on a computer with no mail program set up,
// which is usual for someone who reads Gmail in the browser. So desktop admins
// get Gmail's own compose page, and mailto: stays for phones (it opens their
// mail app) and as a second choice on a computer.

// Windows can cut or drop a longer mail link, so it is kept under this.
const MAILTO_LIMIT = 1900

const query = (pairs) => pairs.filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')

function gmailUrl({ to, subject, body }) {
  return `https://mail.google.com/mail/?view=cm&fs=1&tf=cm&${query([['to', to], ['su', subject], ['body', body]])}`
}

function mailtoUrl({ to, subject, body }) {
  // Mail links break lines with CR LF (RFC 6068).
  const q = query([['subject', subject], ['body', body && body.replace(/\r?\n/g, '\r\n')]])
  return `mailto:${encodeURIComponent(to).replace('%40', '@')}${q ? `?${q}` : ''}`
}

// The mail-program link. On a computer a message too long for a mail link is
// left out of it, and `copyFirst` says to put it on the clipboard instead.
function mailAppLink(mail, { touch }) {
  const full = mailtoUrl(mail)
  if (touch || full.length <= MAILTO_LIMIT) return { href: full, copyFirst: false }
  return { href: mailtoUrl({ to: mail.to, subject: mail.subject }), copyFirst: true }
}

// A phone or tablet: its mail links open the mail app, and Gmail's compose
// page does not work in a phone browser.
function isTouchDevice() {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches
}

module.exports = { MAILTO_LIMIT, gmailUrl, mailtoUrl, mailAppLink, isTouchDevice }
