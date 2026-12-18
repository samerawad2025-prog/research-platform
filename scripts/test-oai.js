// OAI-PMH 2.0 data provider at /oai (lib/public/oai.js): every verb, every
// error code the protocol defines for it, paging with resumption tokens,
// date filtering, and schema validation of each response against the
// published OAI-PMH, oai_dc and oai-identifier schemas (local copies in
// scripts/fixtures/oai, so no network). Run: node scripts/test-oai.js
// Needs xmllint for the schema checks; without it they are skipped locally
// and fail in CI.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { handleOai, dc, esc, parseDate, encodeToken, decodeToken, thesisLevel, PAGE_SIZE } = require('../lib/public/oai')

let passed = 0
async function check(name, fn) {
  await fn()
  passed++
  console.log(`ok     ${name}`)
}

const env = { PUBLIC_RESEARCH: 'enabled', PUBLIC_SITE_ORIGIN: 'https://example.org', ACTIVITY_HASH_SECRET: 'synthetic-test-secret' }
const HOST = 'example.org'
const oaiId = (id) => `oai:${HOST}:${id}`

// Three records shaped like the real public_record() output, plus
// synthetic ones for paging.
function realRecords() {
  const base = {
    unit: { text: 'School of Management Studies' },
    year: 2026,
    setting: 'record_abstract_fulltext',
    institution: { name_en: 'University of Khartoum', name_ar: 'جامعة الخرطوم' },
    document_type: 'thesis',
    supervisor_name: 'PRIVATE-SUPERVISOR-NAME',
    title_ar: null,
    abstract_ar: null,
  }
  return [
    { ...base, public_id: 'k2yv2v9p69bn', title: 'A Comparative Study of Financial Performance Stability in Selected Sudanese Insurance Companies 2021–2025', authors: ['Mohamed Arbab', 'Abubakr Abdelwahab', 'Abdelrahman Salah'].map((name) => ({ name, linkedin_url: 'https://www.linkedin.com/in/private-profile' })), abstract: 'Studying financial performance in fragile states is critical.\n\nSecond paragraph.', fulltext: { size: 552767, format: 'pdf' }, approved_at: '2026-12-12T12:05:01.10657+00:00', degree_type: 'Bachelor of Science (B.Sc.) in Accounting and Finance' },
    { ...base, public_id: 'frsp3vfhk6zq', title: 'Small and medium enterprises in Khartoum', authors: [{ name: 'Author One' }], abstract: 'SME abstract.', fulltext: { size: 1854755, format: 'pdf' }, approved_at: '2026-11-16T22:59:05.31498+00:00', degree_type: 'Bachelor of Business Administration & Finance' },
    { ...base, public_id: '3tgtqz6e69bf', title: 'Financial Dynamics', title_ar: 'الديناميكيات المالية', abstract_ar: 'ملخص عربي.', authors: [{ name: 'مؤلف ثانٍ' }], abstract: 'Dynamics abstract.', fulltext: { size: 3770589, format: 'docx' }, approved_at: '2026-11-16T23:08:06.389712+00:00', degree_type: 'Bachelor’s Degree in Business Administration' },
  ]
}
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789'
function synthetic(n) {
  return Array.from({ length: n }, (_, i) => ({
    public_id: `syn${LETTERS[Math.floor(i / 31) % 31]}${LETTERS[i % 31]}aaaaaaa`,
    title: `Synthetic study ${i}`,
    authors: [{ name: `Author ${i}` }],
    abstract: `Abstract ${i}.`,
    year: 2020 + (i % 6),
    document_type: i % 2 ? 'article' : 'thesis',
    degree_type: i % 2 ? null : 'Master of Science (M.Sc.) in Hydrology',
    institution: { name_en: 'University of Khartoum', name_ar: 'جامعة الخرطوم' },
    fulltext: i % 3 ? null : { format: 'pdf', size: 1000 },
    approved_at: new Date(Date.UTC(2026, 9, 1) + i * 3600e3).toISOString(),
  }))
}

// A stub of the three database functions the provider uses. Records are
// listed in "newest first" order like the real catalogue, without abstracts.
function db({ records = realRecords(), limited = false, rateError = false, catalogueError = false, recordError = false, withdrawn = [] } = {}) {
  const calls = []
  const listed = [...records].sort((a, b) => String(b.approved_at).localeCompare(String(a.approved_at)))
  return {
    calls,
    rpc: async (name, args) => {
      calls.push(name)
      if (name === 'consume_submission_rate_limit') {
        assert.match(args.p_key, /^public_oai:[0-9a-f]{32}$/)
        return rateError ? { data: null, error: { message: 'down' } } : { data: !limited, error: null }
      }
      if (name === 'public_catalogue') {
        if (catalogueError) return { data: null, error: { message: 'down' } }
        const { page, limit } = args.p
        const items = listed.slice((page - 1) * limit, page * limit)
          .map(({ abstract, abstract_ar, supervisor_name, ...rest }) => rest)
        return { data: { ok: true, total: listed.length, page, limit, items }, error: null }
      }
      if (name === 'public_record') {
        if (recordError) return { data: null, error: { message: 'down' } }
        const r = records.find((x) => x.public_id === args.p_public_id)
        return { data: r && !withdrawn.includes(r.public_id) ? r : null, error: null }
      }
      return { data: null, error: { message: `unexpected ${name}` } }
    },
  }
}

const NOW = new Date('2026-12-16T10:41:00.000Z')
const run = (query, opts = {}) => handleOai({ query, env, headers: { 'user-agent': 'harvester' }, clientKey: '203.0.113.9', now: NOW, supabase: db(), ...opts })

// Schema validation with xmllint against the local schema copies.
const FIXTURES = path.join(__dirname, 'fixtures', 'oai')
let xmllint = null
try { execFileSync('xmllint', ['--version'], { stdio: 'ignore' }); xmllint = 'xmllint' } catch { /* not installed */ }
if (!xmllint && process.env.CI) throw new Error('xmllint is required in CI (apt-get install libxml2-utils)')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'oai-test-'))
let validated = 0
function validate(body) {
  if (!xmllint) return
  const file = path.join(tmp, `r${validated}.xml`)
  fs.writeFileSync(file, body)
  try {
    execFileSync(xmllint, ['--nonet', '--noout', '--schema', path.join(FIXTURES, 'all.xsd'), file], {
      env: { ...process.env, XML_CATALOG_FILES: path.join(FIXTURES, 'catalog.xml') },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
  } catch (e) {
    throw new Error(`Schema validation failed:\n${e.stderr}\n${body}`)
  }
  validated++
}
async function ok(query, opts) {
  const r = await run(query, opts)
  assert.equal(r.status, 200, r.body)
  assert.match(r.headers['Content-Type'], /^text\/xml; charset=utf-8$/)
  assert.equal(r.headers['X-Robots-Tag'], 'noindex')
  validate(r.body)
  return r.body
}
const errorCode = (body) => (body.match(/<error code="([A-Za-z]+)">/) || [])[1]
const tokenOf = (body) => (body.match(/<resumptionToken[^>]*>([^<]*)<\/resumptionToken>/) || [])[1]

;(async () => {
  await check('No endpoint while public research is off or no site origin is set (identifiers need a fixed host)', async () => {
    for (const e of [{ ...env, PUBLIC_RESEARCH: 'disabled' }, { ...env, PUBLIC_SITE_ORIGIN: '' }, { ...env, PUBLIC_SITE_ORIGIN: 'http://example.org' }]) {
      const s = db()
      const r = await run({ verb: 'Identify' }, { env: e, supabase: s })
      assert.equal(r.status, 404)
      assert.equal(s.calls.length, 0)
    }
  })

  await check('Identify: name, base URL, protocol 2.0, contact, earliest approval, no deletions, seconds granularity, oai-identifier', async () => {
    const b = await ok({ verb: 'Identify' })
    assert.match(b, /<responseDate>2026-12-16T10:41:00Z<\/responseDate>/)
    assert.match(b, /<request verb="Identify">https:\/\/example.org\/oai<\/request>/)
    assert.match(b, /<repositoryName>Sudanese Academic Research Platform<\/repositoryName>/)
    assert.match(b, /<baseURL>https:\/\/example.org\/oai<\/baseURL>/)
    assert.match(b, /<protocolVersion>2.0<\/protocolVersion>/)
    assert.match(b, /<adminEmail>sarpcontact2026@gmail.com<\/adminEmail>/)
    assert.match(b, /<earliestDatestamp>2026-11-16T22:59:05Z<\/earliestDatestamp>/)
    assert.match(b, /<deletedRecord>no<\/deletedRecord><granularity>YYYY-MM-DDThh:mm:ssZ<\/granularity>/)
    assert.match(b, /<repositoryIdentifier>example.org<\/repositoryIdentifier>/)
  })

  await check('A local or IP origin: identifiers use the host name without the port, and Identify still validates', async () => {
    const local = { ...env, PUBLIC_SITE_ORIGIN: 'http://127.0.0.1:3000' }
    const b = await ok({ verb: 'Identify' }, { env: local })
    assert.match(b, /<baseURL>http:\/\/127.0.0.1:3000\/oai<\/baseURL>/)
    assert.doesNotMatch(b, /oai-identifier/) // its schema allows only a domain name
    const g = await ok({ verb: 'GetRecord', identifier: 'oai:127.0.0.1:k2yv2v9p69bn', metadataPrefix: 'oai_dc' }, { env: local })
    assert.match(g, /<dc:identifier>http:\/\/127.0.0.1:3000\/research\/k2yv2v9p69bn<\/dc:identifier>/)
  })

  await check('ListMetadataFormats: oai_dc only; for a known identifier too; unknown or foreign identifier is idDoesNotExist', async () => {
    const all = await ok({ verb: 'ListMetadataFormats' })
    assert.equal((all.match(/<metadataPrefix>/g) || []).length, 1)
    assert.match(all, /<metadataPrefix>oai_dc<\/metadataPrefix>/)
    assert.match(await ok({ verb: 'ListMetadataFormats', identifier: oaiId('k2yv2v9p69bn') }), /<metadataPrefix>oai_dc/)
    for (const identifier of [oaiId('zzzzzzzzzzzz'), 'oai:other.org:k2yv2v9p69bn', 'k2yv2v9p69bn', oaiId('../../etc')]) {
      assert.equal(errorCode(await ok({ verb: 'ListMetadataFormats', identifier })), 'idDoesNotExist')
    }
  })

  await check('ListSets and set arguments: noSetHierarchy', async () => {
    assert.equal(errorCode(await ok({ verb: 'ListSets' })), 'noSetHierarchy')
    assert.equal(errorCode(await ok({ verb: 'ListRecords', metadataPrefix: 'oai_dc', set: 'theses' })), 'noSetHierarchy')
  })

  await check('badVerb and badArgument: request element carries no attributes, nothing is read from the database', async () => {
    const cases = [
      [{}, 'badVerb'],
      [{ verb: 'ListEverything' }, 'badVerb'],
      [{ verb: ['Identify', 'Identify'] }, 'badArgument'],
      [{ verb: 'Identify', extra: '1' }, 'badArgument'],
      [{ verb: 'GetRecord', identifier: oaiId('k2yv2v9p69bn') }, 'badArgument'],
      [{ verb: 'ListRecords' }, 'badArgument'],
      [{ verb: 'ListRecords', metadataPrefix: 'oai_dc', resumptionToken: encodeToken({ o: 25, p: 'oai_dc', f: null, u: null }) }, 'badArgument'],
      [{ verb: 'ListIdentifiers', metadataPrefix: ['oai_dc', 'oai_dc'] }, 'badArgument'],
    ]
    for (const [query, code] of cases) {
      const s = db()
      const b = await ok(query, { supabase: s })
      assert.equal(errorCode(b), code, JSON.stringify(query))
      assert.match(b, /<request>https:\/\/example.org\/oai<\/request>/)
      assert.equal(s.calls.length, 0)
    }
  })

  await check('cannotDisseminateFormat for any prefix but oai_dc', async () => {
    assert.equal(errorCode(await ok({ verb: 'GetRecord', identifier: oaiId('k2yv2v9p69bn'), metadataPrefix: 'marc21' })), 'cannotDisseminateFormat')
    assert.equal(errorCode(await ok({ verb: 'ListIdentifiers', metadataPrefix: 'mods' })), 'cannotDisseminateFormat')
  })

  await check('GetRecord: Dublin Core from the public record; no supervisor, no LinkedIn, thesis level and access in info:eu-repo terms', async () => {
    const b = await ok({ verb: 'GetRecord', identifier: oaiId('k2yv2v9p69bn'), metadataPrefix: 'oai_dc' })
    assert.match(b, /<header><identifier>oai:example.org:k2yv2v9p69bn<\/identifier><datestamp>2026-12-12T12:05:01Z<\/datestamp><\/header>/)
    assert.match(b, /<dc:title xml:lang="en">A Comparative Study .*2021–2025<\/dc:title>/)
    assert.equal((b.match(/<dc:creator>/g) || []).length, 3)
    assert.match(b, /<dc:description xml:lang="en">Studying financial performance in fragile states is critical.\n\nSecond paragraph.<\/dc:description>/)
    assert.match(b, /<dc:publisher xml:lang="en">University of Khartoum<\/dc:publisher><dc:publisher xml:lang="ar">جامعة الخرطوم<\/dc:publisher>/)
    assert.match(b, /<dc:date>2026<\/dc:date>/)
    assert.match(b, /<dc:type>Text<\/dc:type><dc:type>Thesis<\/dc:type><dc:type>info:eu-repo\/semantics\/bachelorThesis<\/dc:type>/)
    assert.match(b, /<dc:format>application\/pdf<\/dc:format>/)
    assert.match(b, /<dc:identifier>https:\/\/example.org\/research\/k2yv2v9p69bn<\/dc:identifier>/)
    assert.match(b, /<dc:rights>info:eu-repo\/semantics\/openAccess<\/dc:rights>/)
    assert.match(b, /<dc:language>en<\/dc:language>/)
    assert.doesNotMatch(b, /PRIVATE-SUPERVISOR-NAME|linkedin|<dc:title xml:lang="ar">/)
  })

  await check('GetRecord: Arabic title and abstract, DOCX full text, withdrawn record is idDoesNotExist', async () => {
    const b = await ok({ verb: 'GetRecord', identifier: oaiId('3tgtqz6e69bf'), metadataPrefix: 'oai_dc' })
    assert.match(b, /<dc:title xml:lang="ar">الديناميكيات المالية<\/dc:title>/)
    assert.match(b, /<dc:description xml:lang="ar">ملخص عربي.<\/dc:description>/)
    assert.match(b, /<dc:format>application\/vnd.openxmlformats-officedocument.wordprocessingml.document<\/dc:format>/)
    assert.match(b, /<dc:language>ar<\/dc:language>/)
    const gone = await ok({ verb: 'GetRecord', identifier: oaiId('3tgtqz6e69bf'), metadataPrefix: 'oai_dc' }, { supabase: db({ withdrawn: ['3tgtqz6e69bf'] }) })
    assert.equal(errorCode(gone), 'idDoesNotExist')
  })

  await check('ListIdentifiers: oldest approval first; three records fit one response with no resumption token', async () => {
    const b = await ok({ verb: 'ListIdentifiers', metadataPrefix: 'oai_dc' })
    const ids = [...b.matchAll(/<identifier>oai:example.org:([a-z0-9]{12})<\/identifier>/g)].map((m) => m[1])
    assert.deepEqual(ids, ['frsp3vfhk6zq', '3tgtqz6e69bf', 'k2yv2v9p69bn'])
    assert.doesNotMatch(b, /resumptionToken|<metadata>/)
  })

  await check(`Paging: ${PAGE_SIZE} per response, tokens carry the request on, last token empty, every record exactly once`, async () => {
    const records = [...realRecords(), ...synthetic(57)]
    const opts = { supabase: db({ records }) }
    for (const verb of ['ListIdentifiers', 'ListRecords']) {
      const seen = []
      let b = await ok({ verb, metadataPrefix: 'oai_dc' }, opts)
      for (let i = 0; ; i++) {
        assert.match(b, new RegExp(`<resumptionToken completeListSize="60" cursor="${i * PAGE_SIZE}">`))
        seen.push(...[...b.matchAll(/<header><identifier>oai:example.org:([a-z0-9]{12})</g)].map((m) => m[1]))
        const t = tokenOf(b)
        if (!t) break
        b = await ok({ verb, resumptionToken: t }, opts)
      }
      assert.equal(seen.length, 60, verb)
      assert.equal(new Set(seen).size, 60)
      if (verb === 'ListRecords') assert.match(b, /<metadata><oai_dc:dc /)
    }
  })

  await check('from/until: day and seconds granularity, inclusive bounds, noRecordsMatch, and the filter survives paging', async () => {
    const ids = (b) => [...b.matchAll(/<header><identifier>oai:example.org:([a-z0-9]{12})</g)].map((m) => m[1])
    assert.deepEqual(ids(await ok({ verb: 'ListIdentifiers', metadataPrefix: 'oai_dc', from: '2026-12-01' })), ['k2yv2v9p69bn'])
    assert.deepEqual(ids(await ok({ verb: 'ListIdentifiers', metadataPrefix: 'oai_dc', until: '2026-11-16' })), ['frsp3vfhk6zq', '3tgtqz6e69bf'])
    assert.deepEqual(ids(await ok({ verb: 'ListIdentifiers', metadataPrefix: 'oai_dc', from: '2026-11-16T23:00:00Z', until: '2026-12-12T12:05:01Z' })), ['3tgtqz6e69bf', 'k2yv2v9p69bn'])
    assert.equal(errorCode(await ok({ verb: 'ListRecords', metadataPrefix: 'oai_dc', from: '2027-01-01' })), 'noRecordsMatch')
    const records = [...realRecords(), ...synthetic(57)]
    const first = await ok({ verb: 'ListIdentifiers', metadataPrefix: 'oai_dc', until: '2026-10-02' }, { supabase: db({ records }) })
    assert.match(first, /completeListSize="48" cursor="0"/) // 48 synthetic records approved hourly from 1 Oct 00:00
    const second = await ok({ verb: 'ListIdentifiers', resumptionToken: tokenOf(first) }, { supabase: db({ records }) })
    assert.match(second, /completeListSize="48" cursor="25"><\/resumptionToken>/)
  })

  await check('Dates: malformed, impossible, mixed granularity, or from after until are badArgument', async () => {
    for (const q of [{ from: '2026-1-01' }, { from: '2026-02-30' }, { until: '2026-12-16T10:41:00.000Z' }, { from: '2026-12-01', until: '2026-12-02T00:00:00Z' }, { from: '2026-12-02', until: '2026-12-01' }]) {
      assert.equal(errorCode(await ok({ verb: 'ListRecords', metadataPrefix: 'oai_dc', ...q })), 'badArgument', JSON.stringify(q))
    }
    assert.deepEqual(parseDate('2026-12-16', true), { ms: Date.UTC(2026, 11, 16, 23, 59, 59), day: true })
    assert.equal(parseDate('2026-13-01'), null)
  })

  await check('badResumptionToken: garbage, a tampered prefix, or an offset past the end', async () => {
    for (const t of ['not-a-token', encodeToken({ o: 25, p: 'mods' }), encodeToken({ o: -1, p: 'oai_dc' }), encodeToken({ o: 500, p: 'oai_dc', f: null, u: null })]) {
      assert.equal(errorCode(await ok({ verb: 'ListIdentifiers', resumptionToken: t })), 'badResumptionToken', t)
    }
    assert.equal(decodeToken(encodeToken({ o: 25, p: 'oai_dc', f: 1, u: null })).o, 25)
  })

  await check('A record withdrawn between listing and reading is left out of ListRecords', async () => {
    const b = await ok({ verb: 'ListRecords', metadataPrefix: 'oai_dc' }, { supabase: db({ withdrawn: ['frsp3vfhk6zq'] }) })
    assert.equal((b.match(/<record>/g) || []).length, 2)
    assert.doesNotMatch(b, /frsp3vfhk6zq/)
    const none = await ok({ verb: 'ListRecords', metadataPrefix: 'oai_dc' }, { supabase: db({ records: realRecords().slice(0, 1), withdrawn: ['k2yv2v9p69bn'] }) })
    assert.equal(errorCode(none), 'noRecordsMatch')
  })

  await check('Rate limit, a database failure or no database: 503 with Retry-After, never a partial list', async () => {
    for (const opts of [{ supabase: db({ limited: true }) }, { supabase: db({ rateError: true }) }, { supabase: db({ catalogueError: true }) }, { supabase: db({ recordError: true }) }, { supabase: null }]) {
      const r = await run({ verb: 'ListRecords', metadataPrefix: 'oai_dc' }, opts)
      assert.equal(r.status, 503)
      assert.equal(r.headers['Retry-After'], '600')
      assert.doesNotMatch(r.body, /<record>/)
    }
  })

  await check('Escaping: markup in titles and names is text, characters XML forbids are dropped, output still validates', async () => {
    const evil = { ...realRecords()[0], title: 'Ratios <b>& "returns"</b>\u0001￾ end', authors: [{ name: '<script>x</script>' }], abstract: 'a ]]> b' }
    const b = await ok({ verb: 'GetRecord', identifier: oaiId('k2yv2v9p69bn'), metadataPrefix: 'oai_dc' }, { supabase: db({ records: [evil] }) })
    assert.match(b, /<dc:title xml:lang="en">Ratios &lt;b&gt;&amp; &quot;returns&quot;&lt;\/b&gt; end<\/dc:title>/)
    assert.match(b, /<dc:creator>&lt;script&gt;x&lt;\/script&gt;<\/dc:creator>/)
    assert.match(b, /a \]\]&gt; b/)
    assert.equal(esc('a\u0000b\uD800c😀'), 'abc😀')
    const attr = await ok({ verb: 'GetRecord', identifier: 'oai:example.org:"><x>', metadataPrefix: 'oai_dc' })
    assert.match(attr, /identifier="oai:example.org:&quot;&gt;&lt;x&gt;"/)
  })

  await check('Thesis level is named only when the degree says it plainly (EN and AR)', async () => {
    assert.equal(thesisLevel('Master of Science (M.Sc.) in Hydrology'), 'masterThesis')
    assert.equal(thesisLevel('Doctor of Philosophy'), 'doctoralThesis')
    assert.equal(thesisLevel('Bachelor’s Degree in Business Administration'), 'bachelorThesis')
    assert.equal(thesisLevel('ماجستير في المحاسبة'), 'masterThesis')
    assert.equal(thesisLevel('Mathematics'), '')
    assert.equal(thesisLevel('Diploma'), '')
    const art = dc({ ...synthetic(2)[1] }, env)
    assert.match(art, /<dc:type>Article<\/dc:type><dc:type>info:eu-repo\/semantics\/article<\/dc:type>/)
    assert.match(art, /info:eu-repo\/semantics\/metadataOnlyAccess/)
    assert.doesNotMatch(art, /<dc:format>/)
  })

  fs.rmSync(tmp, { recursive: true, force: true })
  console.log(`\n${passed} OAI-PMH checks passed${xmllint ? `, ${validated} responses valid against the OAI-PMH schemas` : ' (schema validation SKIPPED: xmllint not installed)'}.`)
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
