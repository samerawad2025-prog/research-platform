// Google Scholar (Highwire) tags and schema.org JSON-LD for public records.
// Pure functions; no network or database.
const assert = require('node:assert/strict')
const { scholarTags, jsonLd, jsonLdText } = require('../lib/public/scholarMeta')

const thesis = {
  public_id: 'abcdefghjkmn', title: 'Water use on Gezira farms', title_ar: 'استخدام المياه في مزارع الجزيرة',
  abstract: 'The study surveyed 40 farms.', abstract_ar: 'شملت الدراسة 40 مزرعة.',
  authors: [{ name: 'Amna Ali' }, { name: 'Omer Hassan' }], year: 2026, document_type: 'thesis',
  degree_type: 'Master of Science', institution: { name_en: 'University of Khartoum', name_ar: 'جامعة الخرطوم' },
}

// 1. A thesis gets every supported tag, authors in confirmed order, one tag each.
const t = scholarTags(thesis)
assert.equal(t.citation_title, 'Water use on Gezira farms')
assert.deepEqual(t.citation_author, ['Amna Ali', 'Omer Hassan'])
assert.equal(t.citation_publication_date, '2026')
assert.equal(t.citation_dissertation_institution, 'University of Khartoum')
assert.equal(t.citation_language, 'en')
assert.equal(t.citation_abstract, 'The study surveyed 40 farms.')
assert.ok(!('citation_pdf_url' in t), 'no PDF link: the file route is off-site and noindex')
assert.ok(!('citation_journal_title' in t) && !('citation_doi' in t), 'nothing invented')

// 2. An article is not labelled a dissertation.
const article = { ...thesis, document_type: 'article', degree_type: null }
assert.ok(!('citation_dissertation_institution' in scholarTags(article)))
assert.equal(jsonLd(article, null)['@type'], 'ScholarlyArticle')

// 3. Arabic-only record: Arabic title and abstract, language ar.
const arOnly = { ...thesis, title: null, abstract: null }
const a = scholarTags(arOnly)
assert.equal(a.citation_title, 'استخدام المياه في مزارع الجزيرة')
assert.equal(a.citation_language, 'ar')
assert.equal(a.citation_abstract, 'شملت الدراسة 40 مزرعة.')

// 4. Scholar needs a title and an author: otherwise no tags at all.
assert.deepEqual(scholarTags({ ...thesis, authors: [] }), {})
assert.deepEqual(scholarTags({ ...thesis, title: '', title_ar: '' }), {})
assert.equal(jsonLd({ ...thesis, authors: [{ name: ' ' }] }, null), null)
assert.deepEqual(scholarTags(null), {})

// 5. A missing or malformed year and a missing abstract are left out, not guessed.
const sparse = scholarTags({ ...thesis, year: 'n.d.', abstract: null, abstract_ar: null })
assert.ok(!('citation_publication_date' in sparse) && !('citation_abstract' in sparse))

// 6. JSON-LD carries the permanent URL, both titles and the institution.
const ld = jsonLd(thesis, 'https://example.org/research/abcdefghjkmn')
assert.equal(ld['@type'], 'Thesis')
assert.equal(ld.url, 'https://example.org/research/abcdefghjkmn')
assert.equal(ld.alternateName, 'استخدام المياه في مزارع الجزيرة')
assert.deepEqual(ld.author, [{ '@type': 'Person', name: 'Amna Ali' }, { '@type': 'Person', name: 'Omer Hassan' }])
assert.equal(ld.sourceOrganization.name, 'University of Khartoum')
assert.equal(ld.datePublished, '2026')

// 7. Record text can never close the script element.
const hostile = jsonLdText(jsonLd({ ...thesis, title: 'A </script><script>alert(1)</script> title' }, null))
assert.ok(!hostile.includes('</script>') && !hostile.includes('<script>'))
assert.equal(JSON.parse(hostile).name, 'A </script><script>alert(1)</script> title', 'still the exact title once parsed')
assert.equal(jsonLdText(null), '')

// 8. Control characters and extra spaces are cleaned like citation exports.
assert.equal(scholarTags({ ...thesis, title: '  Water\u0007   use  ' }).citation_title, 'Water use')

console.log('PASS scholar metadata: Highwire tags, JSON-LD, nothing invented, Arabic, escaping')
