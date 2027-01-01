// lib/public/scholarMeta.js
//
// Machine-readable bibliographic metadata for a public record page:
//   - Highwire Press citation_* tags, which Google Scholar reads to index a
//     paper (https://scholar.google.com/intl/en/scholar/inclusion.html#indexing);
//   - a schema.org JSON-LD object for general search engines.
// Built only from the allowlisted public_record() fields, with the same rules
// as citation.js: names exactly as confirmed, nothing invented (no journal,
// publisher, DOI or page numbers), a missing value is left out.
// The values never depend on the reader's interface language, so every
// crawler sees the same record.
// No citation_pdf_url: the public file route answers with a short-lived
// signed link on another host and is marked noindex, which Scholar's
// same-site full-text rule does not accept. Scholar can index the record
// from the complete abstract on the page.
// Plain CommonJS so it can be tested without Next.js.

const { clean, titleOf, authorsOf, institutionName, workType } = require('./citation')

const YEAR = /^\d{4}$/

function abstractOf(r) {
  return clean(r.abstract) || clean(r.abstract_ar)
}
function languageOf(r) {
  // The language of the record's main title, which citation_title carries.
  return clean(r.title) ? 'en' : clean(r.title_ar) ? 'ar' : ''
}

// The `other` object for Next.js metadata: arrays become repeated tags.
function scholarTags(r) {
  if (!r) return {}
  const { main } = titleOf(r)
  const authors = authorsOf(r)
  // Scholar needs at least a title and one author to index a record.
  if (!main || !authors.length) return {}
  const tags = { citation_title: main, citation_author: authors }
  const year = clean(r.year)
  if (YEAR.test(year)) tags.citation_publication_date = year
  const inst = institutionName(r)
  const kind = workType(r)
  if (inst && (kind === 'phd' || kind === 'masters' || kind === 'thesis')) tags.citation_dissertation_institution = inst
  const lang = languageOf(r)
  if (lang) tags.citation_language = lang
  const abs = abstractOf(r)
  if (abs) tags.citation_abstract = abs
  return tags
}

function jsonLd(r, url, article) {
  if (!r) return null
  const { main, other } = titleOf(r)
  const authors = authorsOf(r)
  if (!main || !authors.length) return null
  const kind = workType(r)
  const thesis = kind === 'phd' || kind === 'masters' || kind === 'thesis'
  const obj = {
    '@context': 'https://schema.org',
    '@type': thesis ? 'Thesis' : 'ScholarlyArticle',
    name: main,
    headline: main.length > 110 ? `${main.slice(0, 109).trimEnd()}…` : main,
    author: authors.map((name) => ({ '@type': 'Person', name })),
  }
  if (other) obj.alternateName = other
  const year = clean(r.year)
  if (YEAR.test(year)) obj.datePublished = year
  const abs = abstractOf(r)
  if (abs) obj.abstract = abs
  const lang = languageOf(r)
  if (lang) obj.inLanguage = lang
  const inst = institutionName(r)
  if (inst) obj.sourceOrganization = { '@type': 'CollegeOrUniversity', name: inst }
  if (url) { obj.url = url; obj.mainEntityOfPage = url }
  obj.isAccessibleForFree = true
  // The plain-language article is a separate work about the study, by the
  // platform: never attributed to the study's authors.
  if (article?.headline && url) {
    obj.subjectOf = {
      '@type': 'Article', headline: article.headline, url: `${url}#explained`,
      author: { '@type': 'Organization', name: 'Sudanese Academic Research Platform' },
    }
  }
  return obj
}

// JSON for a <script type="application/ld+json"> element: escape "<" so no
// record text can close the script element.
function jsonLdText(obj) {
  return obj ? JSON.stringify(obj).replace(/</g, '\\u003c') : ''
}

module.exports = { scholarTags, jsonLd, jsonLdText }
