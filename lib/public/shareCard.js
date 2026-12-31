// lib/public/shareCard.js
//
// Launch plan day 2: what a shared study looks like outside the platform.
// Two pieces, both made only from the allowlisted public record fields
// (public_record(), migration 0016), never from anything private:
//   - cardModel(): the text drawn on the 1200x630 share image served at
//     /research/<id>/share.jpg (WhatsApp, Telegram, LinkedIn, X and
//     Facebook show it as the link preview);
//   - shareText()/shareLinks(): the prefilled message behind the share
//     buttons on a research page, in the reader's language.
// Share links are plain addresses of each service's own share page: no
// third-party script, button widget or tracker is loaded on our pages.
// Plain CommonJS with no Node-only imports, so it can be tested without
// Next.js and used in the browser.

const { clean, titleOf, authorsOf } = require('./citation')
const { shapeArabic } = require('./arabicShape')
const { sharePhotoFor } = require('./sharePhotos')

const OFFICIAL = { en: 'Sudanese Academic Research Platform', ar: 'المنصة السودانية للبحث الأكاديمي' }
const TYPES = { en: { thesis: 'Thesis', article: 'Article' }, ar: { thesis: 'رسالة جامعية', article: 'ورقة بحثية' } }
const ARABIC = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/

// The card is in the language of the record's main title: English when the
// record has an English title, Arabic when it has only an Arabic one. A
// crawler sends no language cookie, so the reader's language is unknown.
function cardLang(r) {
  return clean(r.title) ? 'en' : 'ar'
}

// Cut at a word boundary, never mid-word, and say so with an ellipsis.
function shorten(text, max) {
  const s = clean(text)
  if (s.length <= max) return s
  const cut = s.slice(0, max - 1)
  const space = cut.lastIndexOf(' ')
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.\-–—]+$/, '')}…`
}

// Large enough to read on a phone screen, small enough that a 160-character
// title still leaves room for the authors.
function titleSize(len) {
  if (len <= 55) return 56
  if (len <= 90) return 50
  if (len <= 130) return 44
  return 40
}

// The comma follows the script of the names, not of the page: an Arabic
// comma between English names reads as a mistake, and the other way round.
function nameSeparator(names) {
  return names.some((n) => /\p{Script=Arabic}/u.test(n)) ? '، ' : ', '
}

function authorsLine(names, lang, max = 3) {
  if (names.length === 0) return ''
  const shown = names.slice(0, max)
  const rest = names.length - shown.length
  const and = lang === 'ar' ? ' و' : ' and '
  if (rest > 0) {
    const more = lang === 'ar' ? (rest === 1 ? 'مؤلف آخر' : rest === 2 ? 'مؤلفَين آخرَين' : `${rest} مؤلفين آخرين`)
      : `${rest} ${rest === 1 ? 'other' : 'others'}`
    return `${shown.join(nameSeparator(shown))}${and}${more}`
  }
  if (shown.length === 1) return shown[0]
  return `${shown.slice(0, -1).join(nameSeparator(shown))}${and}${shown[shown.length - 1]}`
}

// Up to three names, fewer when they would not fit on one line of the card.
function cardAuthors(names, lang, width = 68) {
  for (let max = 3; max > 1; max--) {
    const line = authorsLine(names, lang, max)
    if (line.length <= width) return line
  }
  return shorten(authorsLine(names, lang, 1), width)
}

// What a reader finds behind the link, stated as a catalogue would.
const ACCESS = { en: { full: 'Full text available', abstract: 'Abstract and citation' }, ar: { full: 'النص الكامل متاح', abstract: 'الملخص وصيغة الاستشهاد' } }

// Raise this when the card's drawing changes, so services refetch it.
const CARD_DESIGN = 3

function cardModel(r) {
  const lang = cardLang(r)
  const { main } = titleOf(r)
  const title = shorten(lang === 'en' ? clean(r.title) : clean(r.title_ar) || main, 160)
  const type = TYPES[lang][r.document_type] || ''
  const year = /^\d{4}$/.test(String(r.year || '')) ? String(r.year) : ''
  const instEn = clean(r.institution?.name_en)
  const instAr = clean(r.institution?.name_ar)
  return {
    lang,
    dir: lang === 'ar' ? 'rtl' : 'ltr',
    eyebrow: [type, year].filter(Boolean).join(' · '),
    title,
    titleSize: titleSize(title.length),
    authors: cardAuthors(authorsOf(r), lang),
    institution: lang === 'en' ? instEn || instAr : instAr || instEn,
    access: ACCESS[lang][r.fulltext ? 'full' : 'abstract'],
    // A photograph chosen by subject (lib/public/sharePhotos.js).
    photo: sharePhotoFor(r),
    platform: OFFICIAL[lang],
  }
}

// Everything drawn on the image, as one string. The page hashes it into the
// image's address, so a service that keeps an old preview gets a new one
// after a correction. (No hashing here: this file is also used in the browser.)
function cardFingerprint(r) {
  const m = cardModel(r)
  return JSON.stringify([CARD_DESIGN, m.title, m.eyebrow, m.authors, m.institution, m.access, m.photo])
}

// The drawing library lays words out left to right and does not reorder
// right-to-left text. So an Arabic line is drawn as a right-to-left row of
// pieces, one per word, each already in drawing order: joined letter
// shapes (lib/public/arabicShape.js), letters reversed, brackets mirrored.
// A run of consecutive non-Arabic words (a name, "COVID 19", a year range)
// stays one piece, in its own left-to-right order; a lone separator such
// as "·" or "—" belongs to the Arabic line around it and stays apart.
const WORDLIKE = /[\p{L}\p{N}]/u
const MIRROR = { '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '«': '»', '»': '«', '<': '>', '>': '<' }
// Letters are reversed for drawing. A number, in either set of digits, and a
// Latin word inside an Arabic piece keep their own order: "كوفيد-19" must not
// read as 91, nor "٢٠٢٥" as 5202.
const UNITS = /[\p{Script=Latin}0-9](?:[\p{Script=Latin}0-9\-–.,:/'’&+_]*[\p{Script=Latin}0-9])?|\p{Nd}+(?:[.,٫٬]\p{Nd}+)*|[\s\S]/gu
const flip = (x) => (x.match(UNITS) || []).reverse().map((u) => MIRROR[u] || u).join('')
const drawArabic = (word) => flip(shapeArabic(word))

function rtlPieces(text) {
  const words = clean(text).split(' ').filter(Boolean)
  const runs = []
  for (const w of words) {
    const last = runs[runs.length - 1]
    if (last && WORDLIKE.test(w) && WORDLIKE.test(last) && !ARABIC.test(w) && !ARABIC.test(last)) runs[runs.length - 1] = `${last} ${w}`
    else runs.push(w)
  }
  return runs.map((r) => {
    if (ARABIC.test(r)) return drawArabic(r)
    // Punctuation at either end of a left-to-right piece follows the Arabic
    // line: "2021–2025:" is drawn ":2021–2025", "(CAMELS)" stays "(CAMELS)".
    const [, lead, core, trail] = r.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u)
    return `${flip(trail)}${core}${flip(lead)}`
  })
}

function shareParts(r, locale) {
  const ar = locale === 'ar'
  const title = shorten(ar ? clean(r.title_ar) || clean(r.title) : clean(r.title) || clean(r.title_ar), 160)
  const names = authorsOf(r)
  const who = names.length === 0 ? '' : names.length <= 2 ? names.join(ar ? ' و' : ' and ') : ar ? `${names[0]} وآخرين` : `${names[0]} et al.`
  const inst = ar ? clean(r.institution?.name_ar || r.institution?.name_en) : clean(r.institution?.name_en || r.institution?.name_ar)
  const year = /^\d{4}$/.test(String(r.year || '')) ? String(r.year) : ''
  const where = [inst, year].filter(Boolean).join(ar ? '، ' : ', ')
  return { ar, title, who, where }
}

function shareText(r, locale) {
  const { ar, title, who, where } = shareParts(r, locale)
  if (ar) return `«${title}»${who ? `، تأليف ${who}` : ''}${where ? ` (${where})` : ''}، على المنصة السودانية للبحث الأكاديمي:`
  return `“${title}”${who ? ` by ${who}` : ''}${where ? ` (${where})` : ''}, on the Sudanese Academic Research Platform:`
}

// The same facts laid out for a WhatsApp chat: the title in bold on its own
// line (WhatsApp reads *bold*), then who and where, then where to read it.
function whatsappText(r, locale) {
  const { ar, title, who, where } = shareParts(r, locale)
  const by = [who, where].filter(Boolean).join(' · ')
  const on = ar ? 'على المنصة السودانية للبحث الأكاديمي:' : 'On the Sudanese Academic Research Platform:'
  return [`*${title.replace(/\*/g, '')}*`, by, on].filter(Boolean).join('\n')
}

// `whatsapp` is the WhatsApp message when it is laid out differently; the
// address then goes on its own line.
function shareLinks(text, url, whatsapp) {
  const e = encodeURIComponent
  return {
    whatsapp: `https://wa.me/?text=${e(whatsapp ? `${whatsapp}\n${url}` : `${text} ${url}`)}`,
    telegram: `https://t.me/share/url?url=${e(url)}&text=${e(text)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${e(url)}`,
    x: `https://x.com/intent/post?text=${e(text)}&url=${e(url)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${e(url)}`,
  }
}

// Arabic inside an English line (a name, a few words of a title): each run of
// Arabic words is joined and put in right-to-left order, the rest is as it was.
function ltrText(text) {
  if (!ARABIC.test(text)) return text
  const out = []
  let run = []
  for (const w of clean(text).split(' ')) {
    if (ARABIC.test(w)) { run.unshift(drawArabic(w)); continue }
    out.push(...run, w)
    run = []
  }
  return [...out, ...run].join(' ')
}

module.exports = { cardModel, cardFingerprint, rtlPieces, ltrText, shareText, whatsappText, shareLinks, shorten, authorsLine, nameSeparator, OFFICIAL_NAMES: OFFICIAL }
