'use client'

// The public catalogue. Rendered on the server with the results already in
// it; the search and filters are an ordinary GET form, so the URL holds the
// whole state and everything works by keyboard and without scripts. Only
// the wording follows the reader's language choice.

import {useState, ViewTransition} from 'react'
import { useRouter } from 'next/navigation'
import LinkPending from '../ui/LinkPending'
import { nameSeparator } from '../../lib/public/shareCard'
import {COMPARISON_MESSAGES} from '../../lib/i18nComparison'
import comparisonStyles from './comparison.module.css'
import CompareTray from './CompareTray'
import Link from 'next/link'
import Confluence from '../Confluence'
import { DISCOVERY_MESSAGES } from '../../lib/i18nDiscovery'
import { DIRECTIONS_MESSAGES } from '../../lib/i18nDirections'
import { DATA_MESSAGES } from '../../lib/i18nData'
import { KNOWLEDGE_MESSAGES } from '../../lib/i18nKnowledge'
import { useLocale } from '../LocaleProvider'
import { messagesFor } from '../../lib/i18n'
import { titles, named } from './format'
import AskIcon from './AskIcon'
import AbstractPreview from './AbstractPreview'
import s from './research.module.css'

// The same filters as the page, without the page number: an export is
// every matching record, not one page of them.
function exportHref(filters, format) {
  const p = new URLSearchParams({ format })
  for (const [k, v] of Object.entries(filters)) if (k !== 'page' && v !== undefined && v !== null && v !== '') p.set(k, String(v))
  return `/research/export?${p}`
}

function hrefWith(filters, change) {
  const next = { ...filters, ...change }
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(next)) if (v !== undefined && v !== null && v !== '' && !(k === 'page' && v === 1)) p.set(k, String(v))
  const q = p.toString()
  return q ? `/research?${q}` : '/research'
}

export default function Catalogue({ data, filters, error, askable = [], children }) {
  const { locale } = useLocale()
  const router = useRouter()
  // Up to 20 studies on a page, so each is fetched only when pointed at,
  // touched or focused, not all at once.
  const warm = (href) => {
    const fetchNow = () => router.prefetch(href, { kind: 'full' })
    return { onPointerEnter: fetchNow, onTouchStart: fetchNow, onFocus: fetchNow }
  }
  const [selected,setSelected]=useState([]),[comparing,setComparing]=useState(false)
  const comparison=COMPARISON_MESSAGES[locale]
  // Exactly two studies. Titles are kept with the ids so the tray can name a
  // study chosen on another page of results.
  const picked=id=>selected.findIndex(x=>x.id===id)
  function toggle(id,title){setSelected(list=>list.some(x=>x.id===id)?list.filter(x=>x.id!==id):list.length<2?[...list,{id,title}]:list)}
  const t = messagesFor(locale).research
  const c = t.catalogue
  const facets = data?.facets || { unit: [], year: [], degree: [], type: [] }
  const hasFacets = ['unit', 'year', 'degree', 'type'].some((key) => facets[key].length > 1 || filters[key] !== undefined)
  const total = data?.total || 0
  const page = data?.page || 1
  const pages = Math.max(1, Math.ceil(total / (data?.limit || 20)))
  const anyFilter = Object.keys(filters).some((k) => k !== 'page')
  const withCount = (label, n) => `${label} (${n})`

  // A filter is offered only when public records give it a real choice.
  const select = (name, label, options, current) => (options.length > 1 || current !== undefined) && (
    <label className={s.field}>
      <span>{label}</span>
      <select name={name} defaultValue={current ?? ''}>
        <option value="">{c.any}</option>
        {options}
      </select>
    </label>
  )

  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
    <div className={s.wrap} data-vt-page="">
      <header className={s.catalogueHero}>
        <Confluence className={s.confluence} />
        <h1 className={s.h1}>{c.title}</h1>
        <p className={s.lead}>{c.intro}</p>
        <div className={s.filterActions}><Link className={s.link} href="/research/discover">{DISCOVERY_MESSAGES[locale].title}</Link><Link className={s.link} href="/research/directions">{DIRECTIONS_MESSAGES[locale].title}</Link><Link className={s.link} href="/research/data">{DATA_MESSAGES[locale].nav}</Link></div>
      </header>

      {children}

      <form action="/research" method="get" role="search" aria-label={c.searchLabel}>
        <div className={s.search}>
          <label htmlFor="research-q" className={s.srOnly}>{c.searchLabel}</label>
          <input id="research-q" type="search" name="q" defaultValue={filters.q || ''} placeholder={c.searchPlaceholder} maxLength={200} dir="auto" />
          <button className={s.button} type="submit">{c.submit}</button>
        </div>
        <div className={hasFacets ? s.layout : s.resultsOnly}>
          {(() => {
            const selects = [
              select('unit', c.unit, facets.unit.map((u) => <option key={u.id} value={u.id}>{withCount(named(u, locale), u.count)}</option>), filters.unit),
              select('year', c.year, facets.year.map((y) => <option key={y.value} value={y.value}>{withCount(y.value, y.count)}</option>), filters.year),
              select('degree', c.degree, facets.degree.map((d) => <option key={d.value} value={d.value}>{withCount(d.value, d.count)}</option>), filters.degree),
              select('type', c.type, facets.type.map((d) => <option key={d.value} value={d.value}>{withCount(c.types[d.value] || d.value, d.count)}</option>), filters.type),
            ].filter(Boolean)
            // No panel when the public records offer no real choice.
            if (selects.length === 0) return anyFilter ? <p><Link className={s.link} href="/research">{c.clear}</Link></p> : null
            return (
              <fieldset className={s.filters}>
                <legend>{c.filters}</legend>
                {selects.map((el, i) => <div key={i}>{el}</div>)}
                <div className={s.filterActions}>
                  <button className={s.buttonSecondary} type="submit">{c.apply}</button>
                  {anyFilter && <Link className={s.link} href="/research">{c.clear}</Link>}
                </div>
              </fieldset>
            )
          })()}

          <section aria-live="polite" aria-busy="false">
            {error && <p role="alert" className={s.error}>{c.error} <Link className={s.link} href={hrefWith(filters, {})}>{c.retry}</Link></p>}
            {!error && <div className={s.resultsHead}>
              <p className={s.count}>{filters.q ? c.countFor(total, filters.q) : c.count(total)}</p>
              {/* Comparison sits with the results it acts on, and is opt-in. */}
              {total>1&&!comparing&&<button className={s.buttonSecondary} type="button" onClick={()=>setComparing(true)}>{comparison.start}</button>}
            </div>}
            {!error && total > 0 && (
              <p className={s.muted}>
                {DATA_MESSAGES[locale].resultsDownload}{' '}
                {['csv', 'ris', 'bibtex'].map((f, i) => (
                  <span key={f}>{i > 0 && ' · '}<a className={s.link} href={exportHref(filters, f)} download aria-label={DATA_MESSAGES[locale].resultsDownloadAs(DATA_MESSAGES[locale][f])}>{DATA_MESSAGES[locale][f]}</a></span>
                ))}
              </p>
            )}
            {!error && total === 0 && (
              <div className={s.empty}>
                <h2 className={s.h2}>{c.emptyTitle}</h2>
                <p>{anyFilter ? c.emptyFiltered : c.emptyCatalogue}</p>
              </div>
            )}
            <ul className={s.results}>
              {(data?.items || []).map((r) => {
                const { main, other } = titles(r, locale)
                const slot = picked(r.public_id)
                return (
                  <li key={r.public_id} className={s.result + (slot >= 0 ? ' ' + comparisonStyles.picked : '')}>
                    {total>1&&comparing&&<label className={comparisonStyles.choice} data-study={slot >= 0 ? slot : undefined}>
                      <input type="checkbox" checked={slot>=0} disabled={selected.length>=2&&slot<0} onChange={()=>toggle(r.public_id,main?.text||r.public_id)} aria-label={comparison.select+': '+(main?.text||r.public_id)}/>
                      <span>{slot>=0?comparison.study(comparison.studyLabels[slot]):selected.length>=2?comparison.full:comparison.select}</span>
                    </label>}
                    <h2 className={s.resultTitle} lang={main?.lang} dir="auto"><Link href={`/research/${r.public_id}`} {...warm(`/research/${r.public_id}`)}>{main?.text}<LinkPending /></Link></h2>
                    {other && <p className={s.altTitle} lang={other.lang} dir="auto">{other.text}</p>}
                    {r.authors.length > 0 && <p className={s.byline} dir="auto">{r.authors.map((a) => a.name).join(nameSeparator(r.authors.map((a) => a.name)))}</p>}
                    {r.snippet && <AbstractPreview publicId={r.public_id} snippet={r.snippet} lang={r.snippet_lang} title={main?.text || r.public_id} t={c} retryLabel={c.retry} locale={locale} />}
                    <ul className={s.meta}>
                      {r.year && <li>{r.year}</li>}
                      {named(r.unit, locale) && <li><bdi>{named(r.unit, locale)}</bdi></li>}
                      {r.degree_type && <li><bdi>{r.degree_type}</bdi></li>}
                      {r.document_type && <li>{c.types[r.document_type]}</li>}
                      <li><span className={s.badge}>{r.fulltext ? c.fullText : c.recordOnly}</span></li>
                    </ul>
                    {askable.includes(r.public_id) && <Link className={s.askCard} href={`/research/${r.public_id}#ask`} aria-label={`${KNOWLEDGE_MESSAGES[locale].reader}: ${main?.text || r.public_id}`}>
                      <AskIcon />{KNOWLEDGE_MESSAGES[locale].reader}
                    </Link>}
                  </li>
                )
              })}
            </ul>
            {!error && pages > 1 && (
              <nav className={s.pager} aria-label={c.pagination}>
                {page > 1 ? <Link className={s.buttonSecondary} href={hrefWith(filters, { page: page - 1 })} rel="prev">{c.previous}</Link> : <span />}
                <span className={s.muted}>{c.pageOf(page, pages)}</span>
                {page < pages ? <Link className={s.buttonSecondary} href={hrefWith(filters, { page: page + 1 })} rel="next">{c.next}</Link> : <span />}
              </nav>
            )}
            {total>1&&comparing&&<CompareTray selected={selected} onRemove={id=>setSelected(list=>list.filter(x=>x.id!==id))} onCancel={()=>{setSelected([]);setComparing(false)}}/>}
          </section>
        </div>
      </form>
    </div>
    </ViewTransition>
  )
}
