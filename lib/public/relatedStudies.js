// Related public studies for one research page, found without AI.
// The page's own title and abstract give a few distinctive words; the public
// catalogue (the same search anyone can run) says which other public studies
// use each word in their title or abstract. A study is related when it shares
// at least two words that are not used by every public study, and the words
// it shares are shown as the reason. Shared words say nothing about whether
// two studies agree, or about their quality, and the page says so.
const { getCatalogue, PUBLIC_ID } = require('./server')
const { normalize, words, stop } = require('./discovery')

const LIMITS = { terms: 6, perTerm: 20, results: 3, minShared: 2, minLength: 4 }
// Words common to almost any study here, which would relate everything to
// everything. English and Arabic; compared after normalize().
const GENERIC = new Set(('also among analysis analyses analysed analyzed approach based between both but data during each effect effects examine examined examines finding findings has have however impact into its key may more most new not other over paper period results result role showed shows significant such than thesis through towards under used uses using well were which while within without sudan sudanese khartoum university africa african country countries case factors level levels main method methods model provide provides related relationship sample selected several three two one four five various across'
  + ' السودان السودانية الخرطوم جامعة الدراسة النتائج نتائج خلال بين ذات التي الذي على إلى الى وقد كما ايضا أيضا عدة عدد اهم أهم').split(/\s+/).map(normalize))
const AR_PREFIX = /^(?:وال|بال|كال|فال|لل|ال)(?=[ء-ي]{3,})/

// A word folded to the form the catalogue search finds as a substring:
// "companies" finds "company" and "companies", "التأمين" finds "تأمين".
function stem(term) {
  if (/^[a-z]+$/.test(term)) {
    if (term.length > 5 && term.endsWith('ies')) return term.slice(0, -3)
    if (term.length > 4 && term.endsWith('s') && !term.endsWith('ss') && !term.endsWith('us') && !term.endsWith('is')) return term.slice(0, -1)
    return term
  }
  return term.replace(AR_PREFIX, '')
}

// A word as shown to readers: lower case unless it is an acronym (SMEs).
function label(word) {
  return /^\p{Lu}[\p{Ll}\p{M}]+$/u.test(word) ? word.toLocaleLowerCase('en') : word
}

// Up to six distinctive words of a record: title words count three times,
// abstract words once; a word must be in the title or appear twice.
function recordTerms(record, limit = LIMITS.terms) {
  const seen = new Map()
  const add = (text, weight) => {
    for (const w of words(text)) {
      if (w.term.length < LIMITS.minLength || stop.has(w.term) || GENERIC.has(w.term) || /^\d+$/.test(w.term)) continue
      const key = stem(w.term)
      if (key.length < LIMITS.minLength - 1 || GENERIC.has(key)) continue
      const entry = seen.get(key) || { key, label: label(String(text).slice(w.start, w.end)), weight: 0, order: seen.size }
      entry.weight += weight
      seen.set(key, entry)
    }
  }
  add([record?.title, record?.title_ar].filter(Boolean).join(' '), 3)
  add([record?.abstract, record?.abstract_ar].filter(Boolean).join(' '), 1)
  return [...seen.values()].filter((e) => e.weight >= 2)
    .sort((a, b) => b.weight - a.weight || a.order - b.order).slice(0, limit)
    .map(({ key, label }) => ({ key, label }))
}

// batches: [{ term, total, items }] from one catalogue search per term;
// all: number of public studies. Returns the best-scoring other studies.
function rankRelated({ selfId, terms, batches, all }) {
  const candidates = new Map()
  batches.forEach((b, i) => {
    const df = b.total
    // A word every public study uses relates nothing to anything.
    if (!(df > 1) || df >= all) return
    const weight = Math.log((all + 1) / df)
    for (const item of b.items) {
      if (!PUBLIC_ID.test(String(item?.public_id || '')) || item.public_id === selfId) continue
      const c = candidates.get(item.public_id) || { item, shared: [], score: 0 }
      c.shared.push(terms[i].label)
      c.score += weight
      candidates.set(item.public_id, c)
    }
  })
  return [...candidates.values()].filter((c) => c.shared.length >= LIMITS.minShared)
    .sort((a, b) => b.score - a.score || b.shared.length - a.shared.length || a.item.public_id.localeCompare(b.item.public_id))
    .slice(0, LIMITS.results)
    .map(({ item, shared }) => ({
      publicId: item.public_id,
      title: item.title || null,
      titleAr: item.title_ar || null,
      year: item.year || null,
      authors: (item.authors || []).map((a) => a?.name).filter(Boolean).slice(0, 3),
      moreAuthors: Math.max(0, (item.authors || []).length - 3),
      shared,
    }))
}

// { items, unavailable }. Any failed search hides the section rather than
// showing a partial, misleading list.
async function loadRelated(sb, record) {
  const terms = recordTerms(record)
  if (!sb || !record?.public_id) return { items: [], unavailable: true }
  if (!terms.length) return { items: [], unavailable: false }
  const [count, ...batches] = await Promise.all([
    getCatalogue(sb, { page: 1 }, 1),
    ...terms.map((t) => getCatalogue(sb, { q: t.key, page: 1 }, LIMITS.perTerm)),
  ])
  if (count.error || batches.some((b) => b.error)) return { items: [], unavailable: true }
  const items = rankRelated({
    selfId: record.public_id, terms, all: Number(count.data.total) || 0,
    batches: batches.map((b) => ({ total: Number(b.data.total) || 0, items: b.data.items || [] })),
  })
  return { items, unavailable: false }
}

module.exports = { LIMITS, stem, recordTerms, rankRelated, loadRelated }
