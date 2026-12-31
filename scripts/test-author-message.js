// The message sent to the sender of a published study, and the links that open
// it in Gmail or a mail app.
const assert = require('node:assert/strict')
const { AUTHOR_MESSAGES, ADMIN_MESSAGES } = require('../lib/i18nAdmin')
const { MAILTO_LIMIT, gmailUrl, mailtoUrl, mailAppLink } = require('../lib/admin/mailLinks')

const LINK = 'https://example.org/research/abcdefghjkmn'
const SUBMIT = 'https://example.org/submit'
const base = { name: 'Amna Hassan', title: 'A study of small banks', link: LINK, submit: SUBMIT, type: 'thesis', supervisor: 'Dr. Osman', isAuthor: true, authors: ['Amna Hassan'] }
const cases = {
  author: base,
  authorNoNameNoSupervisor: { ...base, name: '', supervisor: '' },
  authorPaper: { ...base, type: 'article' },
  teamThesis: { ...base, authors: ['Amna Hassan', 'Sara Ali', 'Omer Idris'] },
  teamPaper: { ...base, type: 'article', authors: ['Amna Hassan', 'Sara Ali'] },
  sender: { ...base, name: 'Library Desk', isAuthor: false, authors: ['Amna Hassan', 'Sara Ali'] },
  senderManyAuthors: { ...base, isAuthor: false, type: null, authors: ['A', 'B', 'C'] },
}

for (const lang of ['en', 'ar']) {
  for (const [name, c] of Object.entries(cases)) {
    const body = AUTHOR_MESSAGES[lang].body(c)
    const subject = AUTHOR_MESSAGES[lang].subject(c)
    const where = `${lang} ${name}`
    assert.ok(body.includes(c.title) && body.includes(LINK) && body.includes(SUBMIT), `${where}: title and links`)
    assert.ok(!c.name || body.includes(c.name), `${where}: greets by name`)
    assert.ok(!/[–—]|\bAI\b|undefined|null|\[object/.test(body + subject), `${where}: no long dashes, "AI" or gaps`)
  }
}

const en = (c) => AUTHOR_MESSAGES.en.body(c)
assert.match(en(base), /^Congratulations, Amna Hassan\.\n\nYour thesis now has its own page/)
assert.match(en(base), /your supervisor, Dr\. Osman, and your family/)
assert.match(en(cases.authorNoNameNoSupervisor), /^Congratulations\.\n[\s\S]*your supervisor and your family/)
assert.match(en(cases.authorPaper), /Your paper now has[\s\S]*the people who helped you, and your family\./)
assert.match(en(base), /Then send it to your supervisor, Dr\. Osman, and your family\.\n/)
assert.ok(!en(cases.authorPaper).includes('Dr. Osman'))
// Group work: the team's names, and the others who wrote it get told.
assert.match(en(cases.teamThesis), /with your team's names on it:/)
assert.match(en(cases.teamThesis), /send it to the rest of the team and to your supervisor, Dr\. Osman\. Your families/)
assert.match(en(cases.teamPaper), /send it to the rest of the team\. Your families/)
assert.match(AUTHOR_MESSAGES.ar.body(cases.teamThesis), /أسماء فريق البحث[\s\S]*بقية الفريق وإلى Dr\. Osman\. وسيفرح أهلكم/)
// Someone who sent another person's work is never told it is theirs.
for (const c of [cases.sender, cases.senderManyAuthors]) {
  assert.ok(!/your (thesis|paper|study)|your name|Congratulations/.test(en(c)), 'sender is not told it is their study')
  assert.ok(!/مبروك|لبحثك|اسمك/.test(AUTHOR_MESSAGES.ar.body(c)), 'sender is not told it is their study (ar)')
}
assert.match(en(cases.sender), /news to Amna Hassan and Sara Ali\./)
assert.match(en(cases.senderManyAuthors), /The study you sent[\s\S]*news to the authors\./)
assert.match(AUTHOR_MESSAGES.ar.body(cases.sender), /إلى Amna Hassan وSara Ali/)

// The Arabic keeps to forms that fit a man or a woman (no masculine commands).
for (const c of Object.values(cases)) {
  const body = AUTHOR_MESSAGES.ar.body(c)
  assert.ok(!/(^|\s)(افتح|شاركه|شارك|أرسلها|أرسله|أرسل|انظر)(\s|$)/.test(body), 'no gendered commands')
}

// The labels exist in both languages.
for (const k of ['tellEmail', 'tellGmail', 'tellOtherMail', 'tellTo', 'tellPaste']) {
  for (const lang of ['en', 'ar']) assert.ok(ADMIN_MESSAGES[lang].review[k], `${lang}.${k}`)
}

// Gmail: the compose page with everything filled in.
const mail = { to: 'sender+x@example.org', subject: 'Hello, مرحباً & more', body: 'Line one\n\nLine two?#%&' }
const g = new URL(gmailUrl(mail))
assert.equal(g.origin + g.pathname, 'https://mail.google.com/mail/')
assert.equal(g.searchParams.get('tf'), 'cm')
assert.equal(g.searchParams.get('to'), mail.to)
assert.equal(g.searchParams.get('su'), mail.subject)
assert.equal(g.searchParams.get('body'), mail.body)

// Mail links: CR LF line breaks, address kept readable, nothing lost.
const m = mailtoUrl(mail)
assert.ok(m.startsWith('mailto:sender%2Bx@example.org?subject='), m)
assert.equal(decodeURIComponent(m.split('&body=')[1]), 'Line one\r\n\r\nLine two?#%&')
assert.equal(mailtoUrl({ to: 'a@b.co' }), 'mailto:a@b.co')

// A long message is left out of a computer's mail link (and copied instead);
// a phone gets the whole thing.
const long = { to: 'a@b.co', subject: 's', body: AUTHOR_MESSAGES.ar.body(base) }
assert.ok(mailtoUrl(long).length > MAILTO_LIMIT, 'the Arabic message is long enough to matter')
assert.deepEqual(mailAppLink(long, { touch: false }), { href: 'mailto:a@b.co?subject=s', copyFirst: true })
assert.deepEqual(mailAppLink(long, { touch: true }), { href: mailtoUrl(long), copyFirst: false })
const short = { to: 'a@b.co', subject: 's', body: 'b' }
assert.deepEqual(mailAppLink(short, { touch: false }), { href: 'mailto:a@b.co?subject=s&body=b', copyFirst: false })

console.log('Author message and mail links: ok')
