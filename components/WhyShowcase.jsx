'use client'

// Home page "Why submit": the four reasons, each shown as a small working
// picture of the feature instead of a paragraph. The search result, the
// citation (built by the same code as the real downloads), the publication
// setting and the read-and-confirm step.
//
// Scrolling moves through them once a visit: the reasons and the picture are
// held on screen while the page scrolls past, one reason per stretch of scroll.
// After that, and where holding cannot work (reduced motion, a screen too short
// for the whole picture, very large text, no script), they are ordinary tabs.
// CSS motion only: no images and no libraries.

import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Confluence from './Confluence'
import { citationText, bibtex, ris } from '../lib/public/citation'
import { WHY_PLAYED_COOKIE } from '../lib/whyPlayed'
import styles from './WhyShowcase.module.css'

const FORMATS = ['plain', 'bibtex', 'ris']
// Which reference managers read the format being shown.
const APPS = [['Zotero', 'ris'], ['Mendeley', 'ris'], ['EndNote', 'ris'], ['LaTeX', 'bibtex']]
const EXAMPLE_NAMES = ['Your Name', 'Co-author']

// Remembered here for moves between pages, and in a session cookie so that the
// server lays out a reload to match.
let playedThisVisit = false
function rememberPlayed() {
  playedThisVisit = true
  const secure = window.location.protocol === 'https:' ? '; secure' : ''
  try { document.cookie = `${WHY_PLAYED_COOKIE}=1; path=/; samesite=lax${secure}` } catch { /* cookies blocked */ }
}

export default function WhyShowcase({ locale, reasons, words: d, label, siteUrl = null, year, played = false }) {
  // The scroll-through has had its one turn.
  const [over, setOver] = useState(() => played || playedThisVisit)
  const [active, setActive] = useState(0)
  // Unknown until mounted, then false for readers who ask for reduced motion:
  // nothing moves by itself for them and the tabs do not follow the scroll.
  const [motion, setMotion] = useState(null)
  // Whether the reasons and the picture fit on the screen, once measured.
  const [fits, setFits] = useState(null)
  const [inView, setInView] = useState(false)
  const [seen, setSeen] = useState(false)
  // The visitor has used a control inside a picture: its own demo stops.
  const [touched, setTouched] = useState(false)
  const [format, setFormat] = useState('plain')
  const [full, setFull] = useState(false)
  const root = useRef(null)
  const pin = useRef(null)
  const tabs = useRef([])
  const pinTop = useRef(0)
  const headerHeight = useRef(0)
  // `active`, readable by the scroll handler, and the reason a chosen tab is
  // scrolling to.
  const current = useRef(0)
  const target = useRef(null)
  const settle = useRef(null)
  // The page is moving because a tab was chosen.
  const driving = useRef(false)
  // Back to the first reason once it has left the screen.
  const rewind = useRef(false)
  const id = useId()
  const count = reasons.length
  // Until both are known the style sheet decides, so that the page already has
  // its full length when a reload or a returning tab restores the position.
  const hold = over || motion === false || fits === false ? 'no' : motion && fits ? 'yes' : undefined
  const held = hold === 'yes'

  const show = useCallback((i) => {
    current.current = i
    setActive(i)
    setFormat('plain')
    setFull(false)
    setTouched(false)
  }, [])

  useLayoutEffect(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)')
    const apply = () => setMotion(!q.matches)
    apply()
    q.addEventListener('change', apply)
    return () => q.removeEventListener('change', apply)
  }, [])

  useLayoutEffect(() => {
    if (!motion || over) return
    const el = pin.current
    const measure = () => {
      const header = document.querySelector('header')
      // On phones part of the header scrolls away (a negative sticky top).
      const covered = header ? header.offsetHeight + Math.min(0, parseFloat(getComputedStyle(header).top) || 0) : 0
      headerHeight.current = covered
      // The layout viewport does not change as a phone's address bar hides.
      const room = document.documentElement.clientHeight - covered
      const height = el.offsetHeight
      pinTop.current = Math.round(covered + Math.max(0, (room - height) / 2))
      el.style.top = `${pinTop.current}px`
      setFits(height + 16 <= room)
    }
    measure()
    // Text size, fonts and language all change the height.
    const observer = 'ResizeObserver' in window ? new ResizeObserver(measure) : null
    observer?.observe(el)
    window.addEventListener('resize', measure)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', measure)
      el.style.top = ''
    }
  }, [motion, over])

  // While held, the distance scrolled picks the reason and fills its line. Once
  // the reader is past it, or turns back after the first reason, the held
  // stretch is taken away without moving what they are looking at.
  useEffect(() => {
    if (!held) return
    const box = root.current
    const el = pin.current
    // The lines under the tabs are all that follows the scroll continuously.
    const lines = tabs.current[0]?.parentElement
    // With scroll anchoring the browser keeps the page still by itself when
    // something above the screen gets shorter (Safari only from version 27).
    const anchoring = window.CSS?.supports?.('overflow-anchor', 'auto')
    let frame = 0
    let rest = 0
    let touching = false
    let wheeled = -Infinity
    // How far the reader has got, down the page and through the reasons, and
    // where the section sat on the page when last looked at.
    let furthest = 0
    let place = null
    let deepest = 0
    let due = false

    const finish = () => {
      // What is on screen stays put: the page below once the section is above
      // it, otherwise the reasons themselves.
      const past = box.getBoundingClientRect().bottom <= headerHeight.current
      const edge = () => (past ? box.getBoundingClientRect().bottom : el.getBoundingClientRect().top)
      const byBrowser = past && anchoring
      const page = document.documentElement
      if (!byBrowser) page.style.overflowAnchor = 'none'
      const before = edge()
      rememberPlayed()
      rewind.current = true
      flushSync(() => setOver(true))
      if (byBrowser) return
      const shift = edge() - before
      if (shift) window.scrollBy({ top: shift, behavior: 'instant' })
      requestAnimationFrame(() => { page.style.overflowAnchor = '' })
    }

    const update = () => {
      frame = 0
      // A finger is back on the page: nothing left to wait for.
      if (due) { if (touching) finish(); return }
      // Zero once the page has been left, so a late scroll event does nothing.
      const runway = box.offsetHeight - el.offsetHeight
      if (runway <= 0) return
      // Turning back is the reader's own doing: not a chosen tab's scrolling,
      // and not the page re-flowing above (language, fonts, rotation).
      const at = box.getBoundingClientRect().top + window.scrollY
      furthest = driving.current || Math.abs(at - place) > 1 ? window.scrollY : Math.max(furthest, window.scrollY)
      place = at
      const past = box.getBoundingClientRect().bottom <= headerHeight.current
      if (past || (deepest > 0 && furthest - window.scrollY > 40)) {
        // Moving the page now could stop a flick that is still carrying it. Do
        // it at once only under a finger or a turning wheel, or when the
        // browser keeps the page still itself; otherwise when scrolling rests.
        if (touching || (past ? anchoring : performance.now() - wheeled < 200)) finish()
        else { due = true; wait() }
        return
      }
      const done = Math.min(1, Math.max(0, (pinTop.current - box.getBoundingClientRect().top) / runway))
      lines?.style.setProperty('--progress', (done * count).toFixed(3))
      const i = Math.min(count - 1, Math.floor(done * count))
      // On the way to a chosen tab, the reasons passed over are not shown.
      if (target.current !== null) {
        if (i !== target.current) return
        target.current = null
      }
      deepest = Math.max(deepest, i)
      if (i === current.current) return
      // Focus must not be left inside the picture that is going away.
      const focused = document.activeElement
      if (box.contains(focused) && focused.closest('[role="tabpanel"]')) tabs.current[i]?.focus({ preventScroll: true })
      show(i)
    }

    const settled = () => {
      if (touching) return
      if (driving.current) { driving.current = false; furthest = window.scrollY }
      if (due) finish()
    }
    const wait = () => { clearTimeout(rest); rest = setTimeout(settled, 180) }
    const schedule = () => { frame ||= requestAnimationFrame(update) }
    const scrolled = () => { wait(); schedule() }
    // A swipe or a turn of the wheel takes over from a tab's own scrolling.
    const release = () => { target.current = null; driving.current = false }
    const touch = (e) => { touching = e.touches.length > 0; if (touching) release(); else wait() }
    const wheel = () => { wheeled = performance.now(); release() }
    const touches = ['touchstart', 'touchend', 'touchcancel']
    window.addEventListener('scroll', scrolled, { passive: true })
    window.addEventListener('resize', schedule)
    window.addEventListener('wheel', wheel, { passive: true })
    touches.forEach((type) => window.addEventListener(type, touch, { passive: true }))
    schedule()
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(rest)
      clearTimeout(settle.current)
      release()
      window.removeEventListener('scroll', scrolled)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('wheel', wheel)
      touches.forEach((type) => window.removeEventListener(type, touch))
    }
  }, [held, count, show])

  // Once it has played, it opens on the first reason the next time it is seen.
  useEffect(() => {
    if (!over || !rewind.current || !('IntersectionObserver' in window)) return
    const el = pin.current
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting || !rewind.current) return
      rewind.current = false
      const focused = document.activeElement
      if (el.contains(focused) && focused.closest('[role="tabpanel"]')) tabs.current[0]?.focus({ preventScroll: true })
      show(0)
    })
    io.observe(el)
    return () => io.disconnect()
  }, [over, show])

  useEffect(() => {
    if (!pin.current || !('IntersectionObserver' in window)) return
    // Measured against the screen, not a share of the block, which could be
    // unreachable for a very tall block on a very small screen.
    const io = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting)
      if (entry.isIntersecting) setSeen(true)
    }, { rootMargin: '0px 0px -25% 0px' })
    io.observe(pin.current)
    return () => io.disconnect()
  }, [])

  // The pictures act out their feature, each within five seconds.
  useEffect(() => {
    if (!motion || !inView || touched) return
    const timers = []
    if (active === 1) timers.push(setTimeout(() => setFormat('bibtex'), 2000), setTimeout(() => setFormat('ris'), 3800))
    if (active === 2) timers.push(setTimeout(() => setFull(true), 2800))
    return () => timers.forEach(clearTimeout)
  }, [motion, inView, touched, active])

  function choose(i) {
    show(i)
    rewind.current = false
    if (!held) return
    // Scroll to the middle of that reason's stretch, so the page agrees.
    const box = root.current
    const runway = box.offsetHeight - pin.current.offsetHeight
    target.current = i
    driving.current = true
    clearTimeout(settle.current)
    settle.current = setTimeout(() => { target.current = null; driving.current = false }, 1500)
    window.scrollTo({ top: window.scrollY + box.getBoundingClientRect().top - pinTop.current + runway * (i + 0.5) / count, behavior: 'smooth' })
  }
  function onTabKey(e) {
    const rtl = locale === 'ar'
    const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: 1, ArrowUp: -1 }[e.key]
    const i = step ? (active + step + count) % count
      : e.key === 'Home' ? 0 : e.key === 'End' ? count - 1 : null
    if (i === null) return
    e.preventDefault()
    choose(i)
    tabs.current[i]?.focus({ preventScroll: held })
  }

  const host = siteUrl ? new URL(siteUrl).host : null
  const panels = [
    <FoundPicture key="found" d={d} host={host} year={year} />,
    <CitedPicture key="cited" d={d} siteUrl={siteUrl} year={year} format={format} onFormat={(f) => { setTouched(true); setFormat(f) }} />,
    <ControlPicture key="control" d={d} name={`${id}-setting`} full={full} onFull={(v) => { setTouched(true); setFull(v) }} />,
    <EffortPicture key="effort" d={d} />,
  ]

  return (
    <div
      ref={root}
      className={styles.showcase}
      data-hold={hold}
      data-armed={(motion && 'IntersectionObserver' in window) || undefined}
      data-seen={seen || undefined}
    >
      <div ref={pin} className={styles.pin}>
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
              style={{ '--n': i }}
              onClick={() => choose(i)}
            >
              <TabIcon index={i} />
              <span className={styles.tabName} id={`${id}-name-${i}`}>{r.heading}</span>{' '}
              <span className={styles.tabText} id={`${id}-text-${i}`}>{r.text}</span>
              {(held || i === active) && <span className={styles.progress} aria-hidden="true" />}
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
          <div className={styles.panels}>
            {panels.map((picture, i) => (
              <div
                key={reasons[i].heading}
                role="tabpanel"
                id={`${id}-panel-${i}`}
                aria-labelledby={`${id}-name-${i}`}
                className={styles.panel}
                data-active={i === active || undefined}
                data-past={i < active || undefined}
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

function TabIcon({ index }) {
  const paths = [
    <SearchIcon key="s" />,
    <Icon key="q"><path d="M9.5 7.5H6a1.5 1.5 0 0 0-1.5 1.5v3A1.5 1.5 0 0 0 6 13.5h3.5V12c0 2.5-1.2 4-3.5 4.8M19.5 7.5H16a1.5 1.5 0 0 0-1.5 1.5v3a1.5 1.5 0 0 0 1.5 1.5h3.5V12c0 2.5-1.2 4-3.5 4.8" /></Icon>,
    <Icon key="c"><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8 7.5 9.5 4.3-1.5 7.5-4.9 7.5-9.5V6Z" /><path d="m9 12 2.2 2.2L15.5 10" /></Icon>,
    <Icon key="e"><path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9M4.5 15v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3" /></Icon>,
  ]
  return <span className={styles.tabIcon}>{paths[index]}</span>
}
