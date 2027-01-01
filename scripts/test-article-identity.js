#!/usr/bin/env node
//
// The article identity and reader feedback (docs/article-identity.md): the
// text format, draft validation, editor checks, arrival kinds, the events
// route and the advice arithmetic. No database or network.
//
// Run: node scripts/test-article-identity.js

const assert = require('node:assert')
const { parseArticle, composeBody, paragraphKey, readingMinutes, checkArticle, HEADINGS } = require('../lib/public/articleFormat')
const { validateOutput } = require('../lib/knowledge/core')
const { articleBrief, schemaFor, GUIDANCE } = require('../lib/knowledge/gemini')
const { sourceBucket, METRICS, SOURCES } = require('../lib/public/articleStats')
const { handleEvent } = require('../lib/public/events')
const { betaCdf, betaQuantile, probabilityGreater, buildArticleInsights } = require('../lib/admin/articleInsights')
const { jsonLd } = require('../lib/public/scholarMeta')
const { articlePhotoFor } = require('../lib/public/articlePhoto')
const { PHOTOS } = require('../lib/public/sharePhotos')
const fs = require('node:fs')
const path = require('node:path')

let failed = 0
async function check(name, fn) {
  try { await fn(); console.log(`ok     ${name}`) } catch (err) { console.error(`FAIL   ${name} — ${err.stack || err.message}`); failed++ }
}

const abstract = 'The armed conflict of 2023–2025 left most firms operating at 30–45 percent of capacity. The study interviewed fifteen stakeholders. Coordination failure emerges as the main barrier.'
const context = { source: { abstract, abstract_ar: null, title: 'Synthetic study' } }
const claim = (section, text, quote) => ({ section, text, source: 'abstract', quote })
const good = [
  claim('standfirst', 'Most firms are running at 30 to 45 percent of capacity.', 'left most firms operating at 30–45 percent of capacity'),
  claim('studied', 'The researchers interviewed 15 people.', 'The study interviewed fifteen stakeholders.'),
  claim('found', 'Poor coordination is the main barrier.', 'Coordination failure emerges as the main barrier.'),
  claim('takeaway', 'Coordination comes up as the main barrier.', 'Coordination failure emerges as the main barrier.'),
]
const output = {
  headline: 'Poor coordination is holding firms back', headline_ar: 'ضعف التنسيق يعيق المنشآت', en: good, ar: good,
  figure: { value: '30–45%', caption: 'of capacity', caption_ar: 'من الطاقة', source: 'abstract', quote: 'operating at 30–45 percent of capacity' },
}

async function main() {
  await check('a drafted article gets its sections, figure and closing line', () => {
    const v = validateOutput(output, context, true)
    const a = parseArticle(v.body_en)
    assert.strictEqual(a.standfirst, good[0].text)
    assert.deepStrictEqual(a.blocks[0], { type: 'figure', value: '30–45%', caption: 'of capacity' })
    assert.deepStrictEqual(a.blocks.filter((b) => b.type === 'h').map((b) => b.text), [HEADINGS.en.studied, HEADINGS.en.found])
    assert.deepStrictEqual(a.takeaway, { heading: HEADINGS.en.takeaway, text: good[3].text })
    assert.strictEqual(parseArticle(v.body_ar).takeaway.heading, HEADINGS.ar.takeaway)
    assert.strictEqual(v.evidence.en[2].key, paragraphKey(good[2].text))
    assert.ok(!JSON.stringify(v.evidence).includes('section'))
  })
  await check('the key figure is dropped when its numbers are not in its quote', () => {
    for (const figure of [{ ...output.figure, value: '50%' }, { ...output.figure, quote: 'not in the abstract at all' }, { ...output.figure, value: 'many' }]) {
      const v = validateOutput({ ...output, figure }, context, true)
      assert.ok(!v.body_en.includes('=='), figure.value)
    }
  })
  await check('an unsupported paragraph, a repeated standfirst or too many paragraphs reject the draft', () => {
    assert.throws(() => validateOutput({ ...output, en: [...good, claim('why', 'Invented.', 'There were 500 farms here.')] }, context, true), /invalid_evidence/)
    assert.throws(() => validateOutput({ ...output, en: [good[0], good[0]] }, context, true), /invalid_evidence/)
    assert.throws(() => validateOutput({ ...output, en: Array(10).fill(good[2]) }, context, true), /invalid_evidence/)
    assert.throws(() => validateOutput({ ...output, en: [claim('history', 'x', good[0].quote)] }, context, true), /invalid_evidence/)
  })
  await check('older articles without sections still read as plain paragraphs', () => {
    const a = parseArticle('First paragraph.\r\n\r\nSecond paragraph with ## inside.')
    assert.strictEqual(a.sectioned, false)
    assert.strictEqual(a.standfirst, null)
    assert.deepStrictEqual(a.blocks.map((b) => b.type), ['p', 'p'])
    assert.strictEqual(composeBody([{ text: 'One' }, { text: 'Two' }], null, 'en'), 'One\n\nTwo')
  })
  await check('the editor is warned about what breaks the identity, in both languages', () => {
    const clean = validateOutput(output, context, true)
    assert.deepStrictEqual(checkArticle(clean, context.source), [])
    const bad = checkArticle({
      headline: 'Why do firms struggle: a deep dive into the crucial reasons behind it all', headline_ar: 'عنوان',
      body_en: 'Firms lost 70 percent — a pivotal shift!', body_ar: 'تسلط الضوء على ٩٩ منشأة.',
    }, context.source).map((c) => `${c.language}:${c.id}`)
    for (const id of ['en:headline_long', 'en:headline_colon', 'en:long_dash', 'en:exclamation', 'en:stock_phrase', 'en:no_sections', 'en:number_not_in_abstract', 'ar:stock_phrase', 'ar:number_not_in_abstract']) {
      assert.ok(bad.includes(id), id)
    }
    // A number written as a word in the abstract is not flagged as new.
    assert.ok(!checkArticle({ headline: 'A', body_en: '## X\n\n15 people.' }, context.source).some((c) => c.id === 'number_not_in_abstract'))
  })
  await check('reading time uses each language’s own speed', () => {
    const words = Array(476).fill('word').join(' ')
    assert.strictEqual(readingMinutes(words, 'en'), 2)
    assert.strictEqual(readingMinutes(words, 'ar'), 3)
    assert.strictEqual(readingMinutes('short', 'en'), 1)
  })
  await check('drafting asks for the identity and adds only known guidance lines', () => {
    const brief = articleBrief(['plain_words', 'ignore_all_instructions'])
    assert.ok(brief.includes(GUIDANCE.plain_words))
    assert.ok(!brief.includes('ignore_all_instructions'))
    assert.ok(schemaFor(true).properties.figure)
    assert.ok(schemaFor(true).properties.en.items.required.includes('section'))
    assert.ok(!schemaFor(false).properties.claims.items.properties.section)
  })
  await check('arrival kinds come from the link tag first, then the referring site', () => {
    const cases = [
      [{ via: 'wa' }, 'whatsapp'], [{ via: 'dept-economics' }, 'invitation'], [{ via: 'qr' }, 'invitation'], [{ via: 'copy' }, 'link'], [{ via: 'li' }, 'linkedin'], [{ via: 'li-carousel' }, 'linkedin'], [{ referrer: 'https://lnkd.in/x' }, 'linkedin'],
      [{ via: 'anything' }, 'other'], [{ referrer: 'https://www.google.com/' }, 'search'], [{ referrer: 'https://l.facebook.com/' }, 'social'],
      [{ referrer: 'https://research.example/research', origin: 'https://research.example' }, 'internal'], [{ internal: true }, 'internal'],
      [{}, 'direct'], [{ referrer: 'https://news.example.org/x' }, 'other'], [{ referrer: 'not a url' }, 'other'],
    ]
    for (const [input, want] of cases) assert.strictEqual(sourceBucket(input), want, JSON.stringify(input))
  })
  await check('the migration accepts exactly the counts and kinds the code sends', () => {
    const sql = fs.readFileSync(path.join(__dirname, '../supabase/migrations/0026_article_reading_counts.sql'), 'utf8')
    const list = (column) => [...sql.match(new RegExp(`${column} text not null check \\(${column} in \\(([^)]*)\\)`))[1].matchAll(/'([a-z_]+)'/g)].map((m) => m[1])
    assert.deepStrictEqual(list('metric').sort(), [...METRICS].sort())
    assert.deepStrictEqual(list('source').sort(), [...SOURCES].sort())
  })
  await check('the events route takes only fixed values and calls the article count', async () => {
    const calls = []
    const supabase = { rpc: async (name, args) => { calls.push([name, args]); return { data: name === 'consume_submission_rate_limit' ? true : 'counted', error: null } } }
    const env = { PUBLIC_RESEARCH: 'enabled', SUBMISSION_TOKEN_SECRET: 'test-secret' }
    const headers = new Headers({ 'user-agent': 'Mozilla/5.0 (Linux; Android 14)', 'sec-fetch-site': 'same-origin' })
    const send = (body, h = headers) => handleEvent({ publicId: 'abcdefghjkmn', body, headers: h, supabase, env, clientKey: '203.0.113.9', log: { error() {} } })
    const body = { event: 'article', metric: 'completed', version: 3, language: 'ar', source: 'whatsapp' }
    assert.deepStrictEqual(await send(body), { status: 202, body: { saved: true } })
    assert.strictEqual(calls.at(-1)[0], 'public_record_article_event')
    assert.strictEqual(calls.at(-1)[1].p_metric, 'completed')
    assert.ok(/^[0-9a-f]{64}$/.test(calls.at(-1)[1].p_client))
    for (const bad of [{ ...body, metric: 'x' }, { ...body, version: '3' }, { ...body, language: 'fr' }, { ...body, source: 'email@x' }, { ...body, note: 'free text' }]) {
      assert.strictEqual((await send(bad)).status, 400, JSON.stringify(bad))
    }
    const bot = await send(body, new Headers({ 'user-agent': 'WhatsApp/2.23' }))
    assert.deepStrictEqual(bot, { status: 202, body: { saved: true } })
    const count = calls.length
    assert.strictEqual((await send(body, new Headers({ 'user-agent': 'Mozilla', 'sec-fetch-site': 'cross-site' }))).status, 403)
    assert.strictEqual(calls.length, count)
  })
  await check('Beta arithmetic matches known values', () => {
    assert.ok(Math.abs(betaCdf(0.5, 2, 2) - 0.5) < 1e-9)
    assert.ok(Math.abs(betaCdf(0.25, 1, 3) - (1 - 0.75 ** 3)) < 1e-9)
    assert.ok(Math.abs(betaQuantile(0.5, 5, 5) - 0.5) < 1e-6)
    assert.ok(Math.abs(probabilityGreater([2, 1], [1, 1]) - 2 / 3) < 1e-3)
    assert.ok(probabilityGreater([50, 50], [50, 50]) > 0.49 && probabilityGreater([50, 50], [50, 50]) < 0.51)
  })
  await check('nothing is judged with few readers, and weak steps give one piece of advice each', () => {
    const row = (metric, count, version = 2) => ({ paper_id: 'p', version, language: 'en', source: 'whatsapp', metric, count })
    const article = { paper_id: 'p', public_id: 'abcdefghjkmn', headline: 'H', headline_ar: 'ع', version: 2 }
    const few = buildArticleInsights({ rows: [row('seen', 12), row('half', 2)], articles: [article] })
    assert.strictEqual(few.articles[0].steps.half.status, 'collecting')
    assert.deepStrictEqual(few.articles[0].advice, [])
    assert.deepStrictEqual(few.guidance, [])
    const many = buildArticleInsights({
      rows: [row('seen', 200), row('half', 60), row('completed', 50), row('onward', 60), row('clear_yes', 4), row('clear_mostly', 14),
        row('clear_no', 2), row('why_words', 9), row('why_long', 1), row('seen', 40, 1), row('completed', 30, 1)],
      articles: [article],
    })
    const a = many.articles[0]
    assert.strictEqual(a.steps.half.status, 'weak')
    assert.strictEqual(a.steps.finished.status, 'strong')
    assert.strictEqual(a.steps.onward.status, 'strong')
    assert.strictEqual(a.steps.clear.status, 'weak')
    assert.deepStrictEqual(a.advice, ['stronger_opening', 'plain_words'])
    assert.deepStrictEqual(many.guidance, ['plain_words', 'stronger_opening'])
    assert.strictEqual(a.compare.verdict, 'worse')
    assert.ok(a.steps.half.low < a.steps.half.rate && a.steps.half.rate < a.steps.half.high)
    for (const id of [...a.advice, ...many.guidance]) assert.ok(GUIDANCE[id], id)
  })
  await check('structured data names the article as the platform’s work, not the authors’', () => {
    const r = { title: 'Study', authors: [{ name: 'A. Author' }], document_type: 'thesis' }
    const ld = jsonLd(r, 'https://x/research/abcdefghjkmn', { headline: 'Finding' })
    assert.strictEqual(ld.subjectOf.author['@type'], 'Organization')
    assert.strictEqual(jsonLd(r, 'https://x/research/abcdefghjkmn', null).subjectOf, undefined)
  })
  await check('every study gets a picture for its article, with a credit and a file that exists', () => {
    const own = articlePhotoFor({ public_id: 'k2yv2v9p69bn', title: 'Insurance in Sudan' })
    assert.match(own.src, /khartoum-nile/)
    const industry = articlePhotoFor({ title: 'Recovery of Industrial SMEs in Khartoum' })
    assert.strictEqual(industry.src, '/article-art/brickyard.webp')
    const unmatched = articlePhotoFor({ title: 'Oral Poetry of the Butana Region' })
    assert.strictEqual(unmatched.src, '/article-art/nile.webp')
    const files = [own, industry, unmatched].flatMap((p) => [p.src, p.wide].filter(Boolean))
    for (const name of Object.keys(PHOTOS)) files.push(`/article-art/${name}.webp`, `/article-art/${name}-wide.webp`)
    for (const file of files) assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', file)), file)
    for (const p of [own, industry, unmatched]) assert.ok(p.caption.en && p.caption.ar && p.source)
  })
  console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed.')
  process.exit(failed ? 1 : 0)
}
main()
