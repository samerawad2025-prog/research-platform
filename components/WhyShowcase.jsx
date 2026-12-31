'use client'

// Home page "Why submit": the four reasons, each shown as a small working
// picture of the feature instead of a paragraph. The search result, the
// citation (built by the same code as the real downloads), the publication
// setting and the read-and-confirm step. It plays through them while on
// screen and stops as soon as the visitor chooses one. CSS motion only: no
// images and no libraries.

import { Fragment, useEffect, useId, useRef, useState } from 'react'
import Confluence from './Confluence'
import { citationText, bibtex, ris } from '../lib/public/citation'
import styles from './WhyShowcase.module.css'

const FORMATS = ['plain', 'bibtex', 'ris']
// Which reference managers read the format being shown.
const APPS = [['Zotero', 'ris'], ['Mendeley', 'ris'], ['EndNote', 'ris'], ['LaTeX', 'bibtex']]
const EXAMPLE_NAMES = ['Your Name', 'Co-author']

export default function WhyShowcase({ locale, reasons, words: d, label, siteUrl = null, year }) {
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(true)
  // Set after mounting, and false for readers who ask for reduced motion:
  // nothing moves by itself for them and there is no play control.
  const [motion, setMotion] = useState(false)
  const [inView, setInView] = useState(false)
  const [seen, setSeen] = useState(false)
  const [hover, setHover] = useState(false)
  const [focus, setFocus] = useState(false)
  const [format, setFormat] = useState('plain')
  const [full, setFull] = useState(false)
  const root = useRef(null)
  const tabs = useRef([])
  const id = useId()

  useEffect(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)')
    const apply = () => setMotion(!q.matches)
    apply()
    q.addEventListener('change', apply)
    return () => q.removeEventListener('change', apply)
  }, [])

  useEffect(() => {
    if (!root.current || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting)
      if (entry.isIntersecting) setSeen(true)
    }, { threshold: 0.3 })
    io.observe(root.current)
    return () => io.disconnect()
  }, [])

  const running = motion && playing && inView && !hover && !focus

  // While it plays, the pictures act out their feature.
  useEffect(() => {
    if (!running) return
    const timers = []
    if (active === 1) timers.push(setTimeout(() => setFormat('bibtex'), 2600), setTimeout(() => setFormat('ris'), 4800))
    if (active === 2) timers.push(setTimeout(() => setFull(true), 2800))
    return () => timers.forEach(clearTimeout)
  }, [running, active])

  function show(i) {
    setActive(i)
    setFormat('plain')
    setFull(false)
  }
  function choose(i) {
    setPlaying(false)
    show(i)
  }
  function onTabKey(e) {
    const rtl = locale === 'ar'
    const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: 1, ArrowUp: -1 }[e.key]
    const i = step ? (active + step + reasons.length) % reasons.length
      : e.key === 'Home' ? 0 : e.key === 'End' ? reasons.length - 1 : null
    if (i === null) return
    e.preventDefault()
    choose(i)
    tabs.current[i]?.focus()
  }

  const host = siteUrl ? new URL(siteUrl).host : null
  const panels = [
    <FoundPicture key="found" d={d} host={host} year={year} />,
    <CitedPicture key="cited" d={d} siteUrl={siteUrl} year={year} format={format} onFormat={(f) => { setPlaying(false); setFormat(f) }} />,
    <ControlPicture key="control" d={d} name={`${id}-setting`} full={full} onFull={(v) => { setPlaying(false); setFull(v) }} />,
    <EffortPicture key="effort" d={d} />,
  ]

  return (
    <div
      ref={root}
      className={styles.showcase}
      data-armed={(motion && 'IntersectionObserver' in window) || undefined}
      data-seen={seen || undefined}
      data-running={running || undefined}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(false)}
      // Only keyboard focus holds the preview; a tap or click does not.
      onFocus={(e) => setFocus(e.target.matches(':focus-visible'))}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false) }}
    >
      <div className={styles.tabs} role="tablist" aria-label={label} onKeyDown={onTabKey}>
        {reasons.map((r, i) => (
          <button
            key={r.heading}
            ref={(el) => { tabs.current[i] = el }}
            type="button"
            role="tab"
            id={`${id}-tab-${i}`}
            aria-controls={`${id}-panel-${i}`}
            aria-selected={i === active}
            aria-labelledby={`${id}-name-${i} ${id}-text-${i}`}
            tabIndex={i === active ? 0 : -1}
            className={styles.tab}
            onClick={() => choose(i)}
          >
            <TabIcon index={i} />
            <span className={styles.tabName} id={`${id}-name-${i}`}>{r.heading}</span>{' '}
            <span className={styles.tabText} id={`${id}-text-${i}`}>{r.text}</span>
            {i === active && (
              motion && playing
                ? <span key={`run-${i}`} className={styles.progress} aria-hidden="true" onAnimationEnd={() => show((i + 1) % reasons.length)} />
                : <span className={styles.underline} aria-hidden="true" />
            )}
          </button>
        ))}
      </div>

      <noscript>
        <ul className={styles.noScript}>
          {reasons.map((r) => <li key={r.heading}><strong>{r.heading}.</strong> {r.text}</li>)}
        </ul>
      </noscript>

      <div className={styles.stage}>
        <Confluence className={styles.art} />
        <span className={styles.example}>{d.example}</span>
        {motion && (
          <button
            type="button"
            className={styles.playPause}
            aria-label={playing ? d.pause : d.play}
            onClick={() => { setPlaying(!playing); setHover(false) }}
          >
            <span>{playing ? <PauseIcon /> : <PlayIcon />}</span>
          </button>
        )}
        <div className={styles.panels}>
          {panels.map((picture, i) => (
            <div
              key={reasons[i].heading}
              role="tabpanel"
              id={`${id}-panel-${i}`}
              aria-labelledby={`${id}-name-${i}`}
              className={styles.panel}
              data-active={i === active || undefined}
              inert={i !== active}
              tabIndex={i === active ? 0 : -1}
            >
              <div className={styles.picture}>{picture}</div>
              <p className={styles.caption}>{reasons[i].text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ---------- the four pictures ----------

function FoundPicture({ d, host, year }) {
  return (
    <>
      <div className={styles.search} aria-hidden="true">
        <SearchIcon />
        <span className={styles.query}>{d.title}</span>
        <span className={styles.caret} />
      </div>
      <div className={`${styles.card} ${styles.result}`} style={{ '--i': 1 }}>
        {host && <p className={styles.crumb}><GlobeIcon /><bdi dir="ltr">{host}</bdi></p>}
        <p className={styles.resultTitle}>{d.title}</p>
        <p className={styles.resultMeta}>{d.authors} · <bdi>{year}</bdi></p>
        <p className={styles.resultMeta}>{d.where}</p>
        <div className={styles.lines} aria-hidden="true"><i /><i /><i /></div>
      </div>
      <ul className={styles.chips}>
        <li style={{ '--i': 3 }}><CheckIcon />{d.inCatalogue}</li>
        <li style={{ '--i': 4 }}><CheckIcon />{d.scholar}</li>
      </ul>
    </>
  )
}

function CitedPicture({ d, siteUrl, year, format, onFormat }) {
  const example = {
    public_id: 'example',
    title: 'Your thesis title',
    authors: EXAMPLE_NAMES.map((name) => ({ name })),
    year,
    document_type: 'thesis',
    degree_type: 'MSc',
    unit: { text: 'Your department' },
    institution: { name_en: 'Your university' },
  }
  const url = siteUrl ? `${siteUrl}/research/…` : null
  // The export files show every field a real download has; only the link is
  // shortened so the lines stay readable on a phone.
  const fileUrl = url && 'https://…/research/…'
  const text = { plain: citationText(example, url), bibtex: bibtex(example, fileUrl).trim(), ris: ris(example, fileUrl).replace(/\r/g, '').trim() }
  const names = { plain: d.plain, bibtex: 'BibTeX', ris: 'RIS' }
  return (
    <>
      <div className={styles.segmented} role="group" aria-label={d.formatLabel} style={{ '--i': 0 }}>
        {FORMATS.map((f) => (
          <button key={f} type="button" aria-pressed={format === f} onClick={() => onFormat(f)}>{names[f]}</button>
        ))}
      </div>
      <div className={`${styles.card} ${styles.citeCard}`} style={{ '--i': 1 }} dir="ltr" lang="en">
        {FORMATS.map((f) => (
          <p key={f} className={f === 'plain' ? styles.citeText : styles.citeCode} data-on={format === f || undefined}>
            <Marked text={text[f]} words={EXAMPLE_NAMES} />
          </p>
        ))}
      </div>
      <ul className={styles.apps} style={{ '--i': 2 }}>
        {APPS.map(([app, reads]) => <li key={app} data-on={reads === format || undefined}>{app}</li>)}
      </ul>
    </>
  )
}

// The names, highlighted: "exactly as you confirmed them".
function Marked({ text, words }) {
  const parts = text.split(new RegExp(`(${words.join('|')})`))
  return parts.map((p, i) => (words.includes(p) ? <mark key={i}>{p}</mark> : <Fragment key={i}>{p}</Fragment>))
}

function ControlPicture({ d, name, full, onFull }) {
  const rows = [[d.rows.record, true], [d.rows.abstract, true], [d.rows.document, full]]
  return (
    <>
      <fieldset className={styles.options} style={{ '--i': 0 }}>
        <legend>{d.settingLabel}</legend>
        {[[false, d.recordOnly], [true, d.fullText]].map(([value, text]) => (
          <label key={text}>
            <input type="radio" name={name} checked={full === value} onChange={() => onFull(value)} />
            <span>{text}</span>
          </label>
        ))}
      </fieldset>
      <div className={styles.card} style={{ '--i': 1 }}>
        <p className={styles.cardNote}>{d.ifApproved}</p>
        <ul className={styles.rows}>
          {rows.map(([row, open]) => (
            <li key={row}>
              <span>{row}</span>
              <span className={styles.state} data-open={open || undefined}>
                {open ? <EyeIcon /> : <LockIcon />}{open ? d.public : d.private}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <ul className={styles.chips}>
        <li style={{ '--i': 3 }}>{d.copyright}</li>
        <li style={{ '--i': 4 }}>{d.withdraw}</li>
      </ul>
    </>
  )
}

function EffortPicture({ d }) {
  const fields = [[d.fields.title, d.title], [d.fields.authors, d.authors], [d.fields.abstract, null]]
  return (
    <>
      <div className={`${styles.card} ${styles.file}`} style={{ '--i': 0 }}>
        <FileIcon />
        <bdi dir="ltr">thesis.pdf</bdi>
        <span className={styles.upload} aria-hidden="true"><i /></span>
      </div>
      <dl className={`${styles.card} ${styles.fields}`} style={{ '--i': 1 }}>
        {fields.map(([field, value], i) => (
          <div key={field} style={{ '--i': i }}>
            <dt>{field}</dt>
            <dd>
              {value ? <span className={styles.filled}>{value}</span> : <span className={`${styles.filled} ${styles.lines}`} aria-hidden="true"><i /><i /></span>}
              <span className={styles.tick} aria-hidden="true"><CheckIcon /></span>
            </dd>
          </div>
        ))}
      </dl>
      <p className={styles.confirmed} style={{ '--i': 0 }}><CheckIcon />{d.confirmed}</p>
      <ul className={styles.chips}>
        <li style={{ '--i': 6 }}>{d.free}</li>
        <li style={{ '--i': 7 }}>{d.noAccount}</li>
        <li style={{ '--i': 8 }}>{d.typeOwn}</li>
      </ul>
    </>
  )
}

// ---------- icons (decorative) ----------

function Icon({ children, ...rest }) {
  return <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>{children}</svg>
}
const SearchIcon = () => <Icon><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></Icon>
const CheckIcon = () => <Icon strokeWidth="2.4"><path d="m5 12.5 4.5 4.5L19 7.5" /></Icon>
const EyeIcon = () => <Icon><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.8" /></Icon>
const LockIcon = () => <Icon><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></Icon>
const FileIcon = () => <Icon><path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" /><path d="M14 3v5h5" /></Icon>
const GlobeIcon = () => <Icon><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9S14.6 18.4 12 21c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3Z" /></Icon>
const PauseIcon = () => <Icon strokeWidth="2.6"><path d="M9 7v10M15 7v10" /></Icon>
const PlayIcon = () => <Icon><path d="M8.5 6.5v11l9-5.5Z" fill="currentColor" /></Icon>

function TabIcon({ index }) {
  const paths = [
    <SearchIcon key="s" />,
    <Icon key="q"><path d="M9.5 7.5H6a1.5 1.5 0 0 0-1.5 1.5v3A1.5 1.5 0 0 0 6 13.5h3.5V12c0 2.5-1.2 4-3.5 4.8M19.5 7.5H16a1.5 1.5 0 0 0-1.5 1.5v3a1.5 1.5 0 0 0 1.5 1.5h3.5V12c0 2.5-1.2 4-3.5 4.8" /></Icon>,
    <Icon key="c"><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8 7.5 9.5 4.3-1.5 7.5-4.9 7.5-9.5V6Z" /><path d="m9 12 2.2 2.2L15.5 10" /></Icon>,
    <Icon key="e"><path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9M4.5 15v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3" /></Icon>,
  ]
  return <span className={styles.tabIcon}>{paths[index]}</span>
}
