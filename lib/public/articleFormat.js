// The article identity in code (docs/article-identity.md). An article stays
// plain text in article_versions, so editors can change any word, with three
// marks the page understands:
//   ## Heading              a section heading
//   == 30–45% | caption     the one key figure
//   first paragraph         the standfirst, when the article has sections
// The paragraph under the takeaway heading closes the article. Older articles
// without marks render as plain paragraphs.
// Shared by the page, the admin editor and the drafting step. Plain CommonJS.

const SECTIONS = ['why', 'studied', 'found', 'proposed', 'recommend', 'limits', 'takeaway']
const HEADINGS = {
  en: {
    why: 'Why it matters', studied: 'How it was studied', found: 'What the study found', proposed: 'What it proposes',
    recommend: 'What it recommends', limits: 'What the study does not show', takeaway: 'If you remember one thing',
  },
  ar: {
    why: 'لماذا يهم هذا', studied: 'كيف أجريت الدراسة', found: 'ماذا وجدت الدراسة', proposed: 'ما الذي تقترحه',
    recommend: 'ما الذي توصي به', limits: 'ما لا تبينه الدراسة', takeaway: 'خلاصة واحدة',
  },
}
// Silent reading speeds, words a minute: English non-fiction (Brysbaert 2019),
// Arabic (Alshehri et al. 2024, 171).
const WORDS_PER_MINUTE = { en: 238, ar: 170 }

const clean = (text) => String(text || '').replace(/\r/g, '').trim()

function blocksOf(body) {
  const out = []
  for (const chunk of clean(body).split(/\n[ \t]*\n+/)) {
    let rest = chunk.trim()
    if (!rest) continue
    const heading = /^##[ \t]+([^\n]+)\n?/.exec(rest)
    if (heading) {
      out.push({ type: 'h', text: heading[1].trim() })
      rest = rest.slice(heading[0].length).trim()
      if (!rest) continue
    }
    const figure = /^==[ \t]*([^|\n]+)\|([^\n]+)$/.exec(rest)
    if (figure && figure[1].trim() && figure[2].trim()) out.push({ type: 'figure', value: figure[1].trim(), caption: figure[2].trim() })
    else out.push({ type: 'p', text: rest })
  }
  return out
}

function parseArticle(body) {
  const blocks = blocksOf(body)
  const sectioned = blocks.some((b) => b.type === 'h')
  let standfirst = null
  let takeaway = null
  if (sectioned && blocks[0]?.type === 'p') standfirst = blocks.shift().text
  if (sectioned) {
    const closing = [HEADINGS.en.takeaway, HEADINGS.ar.takeaway]
    const at = blocks.findIndex((b) => b.type === 'h' && closing.includes(b.text))
    if (at >= 0 && blocks[at + 1]?.type === 'p') {
      takeaway = { heading: blocks[at].text, text: blocks[at + 1].text }
      blocks.splice(at, 2)
    }
  }
  return { sectioned, standfirst, blocks, takeaway }
}

// claims: [{ section, text }], figure: { value, caption } | null
function composeBody(claims, figure, language) {
  const headings = HEADINGS[language === 'ar' ? 'ar' : 'en']
  const opening = claims.filter((c) => c.section === 'standfirst')
  const closing = claims.filter((c) => c.section === 'takeaway')
  const middle = claims.filter((c) => c.section !== 'standfirst' && c.section !== 'takeaway')
  const line = (text) => String(text).replace(/\s*\n\s*/g, ' ').trim()
  const out = opening.map((c) => line(c.text))
  if (figure) out.push(`== ${line(figure.value).replace(/\|/g, ' ')} | ${line(figure.caption)}`)
  let last = null
  for (const c of middle.concat(closing)) {
    if (c.section && c.section !== last && headings[c.section]) out.push(`## ${headings[c.section]}`)
    last = c.section
    out.push(line(c.text))
  }
  return out.join('\n\n')
}

// A short fingerprint of one paragraph, so the quote behind it is offered only
// while the paragraph is still the one the quote was checked against.
function paragraphKey(text) {
  const value = clean(text).replace(/\s+/g, ' ')
  let hash = 0x811c9dc5
  for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 0x01000193) >>> 0
  return hash.toString(16).padStart(8, '0') + '-' + value.length
}

function plainText(body) {
  const { standfirst, blocks, takeaway } = parseArticle(body)
  return [standfirst, ...blocks.map((b) => (b.type === 'figure' ? `${b.value} ${b.caption}` : b.text)), takeaway?.heading, takeaway?.text]
    .filter(Boolean).join('\n')
}
const countWords = (text) => (String(text).match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}’'.,%–-]*/gu) || []).length
function readingSeconds(body, language) {
  return Math.round((countWords(plainText(body)) / WORDS_PER_MINUTE[language === 'ar' ? 'ar' : 'en']) * 60)
}
const readingMinutes = (body, language) => Math.max(1, Math.round(readingSeconds(body, language) / 60))

/* ---------- draft checks: warnings for the editor, never a block ---------- */

const LIMITS = { headlineWords: 12, standfirstWords: 45, sentenceWords: 30, paragraphWords: 60 }
const STOCK_PHRASES = {
  en: ['in today’s', "in today's", 'delve', 'shed light', 'sheds light', 'crucial', 'pivotal', 'tapestry', 'landscape', 'groundbreaking', 'game-changer', 'unlock', 'paradigm', 'not only', 'it is important to note', 'at the heart of', 'in conclusion', 'fosters', 'leverage', 'underscores', 'cutting-edge', 'stands as a testament', 'navigating'],
  ar: ['في عالم اليوم', 'تسلط الضوء', 'يسلط الضوء', 'من الجدير بالذكر', 'تجدر الإشارة', 'في ظل التطورات المتسارعة', 'دور محوري', 'دوراً محورياً', 'دورا محوريا', 'مما لا شك فيه', 'لا يقتصر', 'في الختام', 'نقلة نوعية'],
}
const westernDigits = (text) => String(text)
  .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
  .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
const NUMBER_WORDS = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
  thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
}
function numbersIn(text) {
  const value = westernDigits(text).replace(/(\d)[,\u066C](?=\d{3}\b)/g, '$1').replace(/\u066B/g, '.')
  return (value.match(/\d+(?:\.\d+)?/g) || []).map((n) => String(Number(n)))
}
// Numbers the source states, whether written as digits or as English words.
function sourceNumbers(text) {
  const words = (String(text).toLowerCase().match(/[a-z]+/g) || []).filter((w) => Object.hasOwn(NUMBER_WORDS, w)).map((w) => String(NUMBER_WORDS[w]))
  return new Set([...numbersIn(text), ...words])
}
const sentencesOf = (text) => String(text).split(/(?<=[.!?؟])\s+/).filter(Boolean)

// -> [{ id, language, detail? }]
function checkArticle(form, sources = {}) {
  const out = []
  const known = sourceNumbers([sources.abstract, sources.abstract_ar, sources.title, sources.title_ar].filter(Boolean).join(' '))
  for (const language of ['en', 'ar']) {
    const headline = clean(form?.[language === 'ar' ? 'headline_ar' : 'headline'])
    const body = clean(form?.[language === 'ar' ? 'body_ar' : 'body_en'])
    if (!headline && !body) continue
    const add = (id, detail) => out.push({ id, language, ...(detail === undefined ? {} : { detail }) })
    if (countWords(headline) > LIMITS.headlineWords) add('headline_long', countWords(headline))
    if (/[?؟]/.test(headline)) add('headline_question')
    if (/:/.test(headline)) add('headline_colon')
    const article = parseArticle(body)
    if (!article.sectioned) add('no_sections')
    else if (!article.standfirst) add('no_standfirst')
    else if (countWords(article.standfirst) > LIMITS.standfirstWords) add('standfirst_long', countWords(article.standfirst))
    if (article.sectioned && !article.takeaway) add('no_takeaway')
    const paragraphs = [article.standfirst, ...article.blocks.filter((b) => b.type === 'p').map((b) => b.text), article.takeaway?.text].filter(Boolean)
    const long = paragraphs.filter((p) => countWords(p) > LIMITS.paragraphWords)
    if (long.length) add('paragraph_long', long.length)
    const sentences = paragraphs.flatMap(sentencesOf).filter((s) => countWords(s) > LIMITS.sentenceWords)
    if (sentences.length) add('sentence_long', sentences[0])
    const whole = `${headline}\n${plainText(body)}`
    const lower = whole.toLowerCase()
    for (const phrase of STOCK_PHRASES[language]) if (lower.includes(phrase)) add('stock_phrase', phrase)
    if (/—|\s--\s/.test(whole)) add('long_dash')
    if (/!/.test(whole)) add('exclamation')
    const unknown = [...new Set(numbersIn(whole))].filter((n) => !known.has(n))
    if (unknown.length) add('number_not_in_abstract', unknown.join(', '))
  }
  return out
}

module.exports = {
  SECTIONS, HEADINGS, WORDS_PER_MINUTE, LIMITS, parseArticle, composeBody, paragraphKey, plainText, countWords,
  readingSeconds, readingMinutes, numbersIn, sourceNumbers, checkArticle,
}
