// lib/admin/articleInsights.js
//
// Reading counts for published articles (migration 0026) turned into advice.
// Pure apart from loadArticleInsights. Aggregates only: no reader exists in
// the data.
//
// Method (docs/article-identity.md, "How the counts become advice"):
//   - each step of reading is a proportion: halfway of those who saw it,
//     finished of those who reached halfway, went on of those who saw it,
//     "Yes, it was clear" of those who answered;
//   - with few readers a raw percentage misleads, so each rate is a Beta
//     estimate that starts from the average of all articles (worth 10
//     readers) and moves with its own counts, shown with an 80% range;
//   - nothing is judged before 30 readers (10 answers);
//   - a step is "weak" only when there is at least an 80% chance its true rate
//     is below the target; the targets are starting points to revise with
//     data, not research findings;
//   - a new version is compared with the previous one, and called better or
//     worse only at 90% probability. Readers are not split at random, so this
//     is a signal, not a proof;
//   - advice that recurs across articles is passed into new drafts as fixed
//     sentences (lib/knowledge/gemini.js GUIDANCE), never reader text.

const { METRICS, SOURCES, REASON_METRICS, CLARITY_METRICS } = require('../public/articleStats')

const RULES = {
  minReaders: 30, minAnswers: 10, priorWeight: 10, weakAt: 0.8, decideAt: 0.9,
  targets: { half: 0.6, finished: 0.6, onward: 0.15, clear: 0.7 },
  reasonMin: 3, reasonShare: 0.3, guidanceReasons: 5, guidanceReaders: 60,
}
const REASON_ADVICE = { why_words: 'plain_words', why_long: 'shorter', why_finding: 'finding_first', why_detail: 'more_substance' }
const STEP_ADVICE = { half: 'stronger_opening', finished: 'shorter', onward: 'clearer_ending', clear: 'plain_words' }

/* ---------- Beta distribution ---------- */

function logGamma(x) {
  const c = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x)
  let sum = 0.99999999999980993
  for (let i = 0; i < 8; i++) sum += c[i] / (x - 1 + i + 1)
  const t = x - 1 + 7.5
  return 0.5 * Math.log(2 * Math.PI) + (x - 0.5) * Math.log(t) - t + Math.log(sum)
}
function continuedFraction(x, a, b) {
  const tiny = 1e-300
  let c = 1
  let d = 1 - ((a + b) * x) / (a + 1)
  d = 1 / (Math.abs(d) < tiny ? tiny : d)
  let h = d
  for (let m = 1; m <= 500; m++) {
    for (const aa of [(m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m)), (-(a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1))]) {
      d = 1 + aa * d
      d = 1 / (Math.abs(d) < tiny ? tiny : d)
      c = 1 + aa / c
      if (Math.abs(c) < tiny) c = tiny
      h *= d * c
    }
    if (Math.abs(d * c - 1) < 1e-12) break
  }
  return h
}
// P(rate <= x) for Beta(a, b).
function betaCdf(x, a, b) {
  if (x <= 0) return 0
  if (x >= 1) return 1
  const front = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x))
  return x < (a + 1) / (a + b + 2) ? (front * continuedFraction(x, a, b)) / a : 1 - (front * continuedFraction(1 - x, b, a)) / b
}
function betaQuantile(p, a, b) {
  let low = 0
  let high = 1
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2
    if (betaCdf(mid, a, b) < p) low = mid
    else high = mid
  }
  return (low + high) / 2
}
// P(first > second) for two independent Beta rates, by the midpoint rule.
function probabilityGreater([a1, b1], [a2, b2]) {
  const steps = 2000
  const norm = logGamma(a2 + b2) - logGamma(a2) - logGamma(b2)
  let sum = 0
  for (let i = 0; i < steps; i++) {
    const x = (i + 0.5) / steps
    sum += Math.exp(norm + (a2 - 1) * Math.log(x) + (b2 - 1) * Math.log(1 - x)) * (1 - betaCdf(x, a1, b1))
  }
  return Math.min(1, Math.max(0, sum / steps))
}

/* ---------- the counts ---------- */

const empty = () => Object.fromEntries(METRICS.map((m) => [m, 0]))
const add = (into, metric, count) => { into[metric] += count }
const answersOf = (m) => CLARITY_METRICS.reduce((n, k) => n + m[k], 0)
const STEPS = {
  half: (m) => [m.half, m.seen],
  finished: (m) => [m.completed, m.half],
  onward: (m) => [m.onward, m.seen],
  clear: (m) => [m.clear_yes, answersOf(m)],
}
// Counts of a step can drift past the step before it (a reader can arrive
// half way); a rate never exceeds 1.
const bounded = ([k, n]) => [Math.min(k, n), n]

function step(name, metrics, pooled) {
  const [k, n] = bounded(STEPS[name](metrics))
  const target = RULES.targets[name]
  const [pk, pn] = bounded(STEPS[name](pooled))
  const mean0 = (pk + target * 20) / (pn + 20)
  const a = mean0 * RULES.priorWeight + k
  const b = (1 - mean0) * RULES.priorWeight + (n - k)
  const need = name === 'clear' ? RULES.minAnswers : RULES.minReaders
  const out = { n, k, target, rate: a / (a + b), low: betaQuantile(0.1, a, b), high: betaQuantile(0.9, a, b), status: 'collecting', needed: need }
  // "finished" is judged only once enough readers reached halfway.
  if (n < (name === 'finished' ? Math.ceil(need / 2) : need)) return out
  const below = betaCdf(target, a, b)
  out.status = below >= RULES.weakAt ? 'weak' : 1 - below >= RULES.weakAt ? 'strong' : 'unclear'
  return out
}

function reasonAdvice(metrics, minTotal) {
  const total = REASON_METRICS.reduce((n, k) => n + metrics[k], 0)
  if (total < minTotal) return []
  return REASON_METRICS.filter((k) => metrics[k] >= RULES.reasonMin && metrics[k] / total >= RULES.reasonShare)
    .sort((a, b) => metrics[b] - metrics[a]).map((k) => REASON_ADVICE[k])
}

function compare(current, previous) {
  const rate = (m) => bounded([m.completed, m.seen])
  const [k1, n1] = rate(current)
  const [k0, n0] = rate(previous)
  if (n1 < RULES.minReaders || n0 < RULES.minReaders) return { verdict: 'collecting' }
  const p = probabilityGreater([1 + k1, 1 + n1 - k1], [1 + k0, 1 + n0 - k0])
  return { verdict: p >= RULES.decideAt ? 'better' : p <= 1 - RULES.decideAt ? 'worse' : 'no_clear_difference', probability: p }
}

// rows: article_stats; articles: [{ paper_id, public_id, headline,
// headline_ar, version }] for the published version of each article.
function buildArticleInsights({ rows = [], articles = [], truncated = false }) {
  const byVersion = new Map()
  for (const r of rows) {
    const count = Number(r.count) || 0
    if (!METRICS.includes(r.metric) || count <= 0) continue
    const key = `${r.paper_id}:${r.version}`
    if (!byVersion.has(key)) byVersion.set(key, { all: empty(), en: empty(), ar: empty(), sources: {} })
    const v = byVersion.get(key)
    add(v.all, r.metric, count)
    if (r.language === 'en' || r.language === 'ar') add(v[r.language], r.metric, count)
    if (SOURCES.includes(r.source) && (r.metric === 'seen' || r.metric === 'completed')) {
      v.sources[r.source] = v.sources[r.source] || { source: r.source, seen: 0, completed: 0 }
      v.sources[r.source][r.metric] += count
    }
  }
  const pooled = empty()
  for (const v of byVersion.values()) for (const m of METRICS) pooled[m] += v.all[m]

  const out = articles.map((a) => {
    const data = byVersion.get(`${a.paper_id}:${a.version}`) || { all: empty(), en: empty(), ar: empty(), sources: {} }
    const m = data.all
    const steps = Object.fromEntries(Object.keys(STEPS).map((name) => [name, step(name, m, pooled)]))
    const advice = [...new Set([
      ...Object.keys(STEPS).filter((name) => steps[name].status === 'weak').map((name) => STEP_ADVICE[name]),
      ...reasonAdvice(m, RULES.guidanceReasons),
    ])]
    const earlier = [...byVersion.keys()].filter((k) => k.startsWith(`${a.paper_id}:`))
      .map((k) => Number(k.split(':').pop())).filter((n) => n < a.version).sort((x, y) => y - x)[0]
    return {
      public_id: a.public_id, paper_id: a.paper_id, headline: a.headline, headline_ar: a.headline_ar, version: a.version,
      seen: m.seen, completed: m.completed, onward: m.onward, answers: answersOf(m),
      steps,
      clarity: { yes: m.clear_yes, mostly: m.clear_mostly, no: m.clear_no },
      reasons: Object.fromEntries(REASON_METRICS.map((k) => [k, m[k]])),
      actions: { to_study: m.to_study, share: m.share, submit: m.submit, next: m.next, quote: m.quote, abstract: m.abstract },
      languages: { en: { seen: data.en.seen, completed: data.en.completed }, ar: { seen: data.ar.seen, completed: data.ar.completed } },
      sources: Object.values(data.sources).sort((x, y) => y.seen - x.seen),
      advice,
      compare: earlier ? { previous: earlier, ...compare(m, byVersion.get(`${a.paper_id}:${earlier}`).all) } : null,
    }
  }).sort((a, b) => b.seen - a.seen)

  return {
    articles: out,
    totals: { seen: pooled.seen, completed: pooled.completed, onward: pooled.onward, answers: answersOf(pooled) },
    guidance: guidanceFrom(pooled),
    rules: { minReaders: RULES.minReaders, minAnswers: RULES.minAnswers },
    truncated,
  }
}

// Across all articles and versions: what new drafts should do differently.
function guidanceFrom(pooled) {
  const out = reasonAdvice(pooled, RULES.guidanceReasons)
  for (const name of ['half', 'finished', 'onward']) {
    if (pooled.seen < RULES.guidanceReaders) break
    if (step(name, pooled, empty()).status === 'weak') out.push(STEP_ADVICE[name])
  }
  return [...new Set(out)]
}

const PAGE = 1000
const MAX_PAGES = 20
async function readAll(supabase, table, columns, filter) {
  const rows = []
  for (let page = 0; page < MAX_PAGES; page++) {
    let q = supabase.from(table).select(columns)
    if (filter) q = filter(q)
    const { data, error } = await q.range(page * PAGE, page * PAGE + PAGE - 1)
    if (error) throw Object.assign(new Error('insights_read_failed'), { table, pgCode: error.code ?? null })
    rows.push(...(data || []))
    if ((data || []).length < PAGE) return { rows, full: false }
  }
  return { rows, full: true }
}

// Reads with the service role, after the route has confirmed an
// administrator. Only article headlines, public ids and counts are returned.
async function loadArticleInsights(supabase) {
  const stats = await readAll(supabase, 'article_stats', 'paper_id, version, language, source, metric, count')
  const published = (await readAll(supabase, 'articles', 'paper_id, published_version_id')).rows.filter((a) => a.published_version_id)
  const articles = []
  if (published.length) {
    const ids = published.map((a) => a.published_version_id)
    const versions = await readAll(supabase, 'article_versions', 'id, version_number, headline, headline_ar', (q) => q.in('id', ids))
    const records = await readAll(supabase, 'public_records', 'paper_id, public_id', (q) => q.in('paper_id', published.map((a) => a.paper_id)))
    const versionOf = new Map(versions.rows.map((v) => [v.id, v]))
    const publicOf = new Map(records.rows.map((r) => [r.paper_id, r.public_id]))
    for (const a of published) {
      const v = versionOf.get(a.published_version_id)
      if (v) articles.push({ paper_id: a.paper_id, public_id: publicOf.get(a.paper_id) || null, headline: v.headline, headline_ar: v.headline_ar, version: v.version_number })
    }
  }
  return buildArticleInsights({ rows: stats.rows, articles, truncated: stats.full })
}

module.exports = { RULES, betaCdf, betaQuantile, probabilityGreater, buildArticleInsights, guidanceFrom, loadArticleInsights }
