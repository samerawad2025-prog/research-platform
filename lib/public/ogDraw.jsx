// Shared pieces for the link preview of a research record, drawn with next/og
// (/research/<id>/share.png): the fonts, one line of text in either direction,
// the study's picture and the two streams that close it. The home, submission
// and library previews are ready-made pictures (scripts/share-art/).

import { Fragment, cloneElement, isValidElement } from 'react'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { rtlPieces } from './shareCard'
import TopicArt from '../../components/research/TopicArt'

// The founder-approved identity surface (app/globals.css, 2026-10-21):
// navy ground, gold rule, light streamlines, as on the home page hero.
export const NAVY = '#122c42'
export const GOLD = '#b88b43'
export const LIGHT = '#bfd6df'
export const SOFT = '#e4edf2'

// IBM Plex Sans Arabic (SIL Open Font License, assets/fonts/OFL.txt). Its
// Arabic and Latin subsets; the drawing library takes each glyph from the
// first listed font that has it.
let fonts = null
export function loadFonts() {
  if (!fonts) {
    const f = (name) => readFile(join(process.cwd(), 'assets/fonts', name))
    fonts = Promise.all([
      f('ibm-plex-sans-arabic-latin-400-normal.woff'), f('ibm-plex-sans-arabic-latin-700-normal.woff'),
      f('ibm-plex-sans-arabic-arabic-400-normal.woff'), f('ibm-plex-sans-arabic-arabic-700-normal.woff'),
    ]).then(([l4, l7, a4, a7]) => [
      { name: 'PlexLatin', data: l4, weight: 400, style: 'normal' },
      { name: 'PlexLatin', data: l7, weight: 700, style: 'normal' },
      { name: 'PlexArabic', data: a4, weight: 400, style: 'normal' },
      { name: 'PlexArabic', data: a7, weight: 700, style: 'normal' },
    ]).catch((e) => { fonts = null; throw e })
  }
  return fonts
}

// The JPEG copy of a study photograph (public/research-art/NAME-share.jpg) as
// a data address, or null when it cannot be read.
export async function loadPhoto(file) {
  try {
    const data = await readFile(join(process.cwd(), 'public', `${file}-share.jpg`))
    return `data:image/jpeg;base64,${data.toString('base64')}`
  } catch {
    return null
  }
}

// One line of text in either direction. Right-to-left text is laid out word
// by word (see rtlPieces in lib/public/shareCard.js).
export function Line({ text, dir, style }) {
  if (dir !== 'rtl') return <div style={{ display: 'flex', ...style }}>{text}</div>
  return (
    <div style={{ display: 'flex', flexDirection: 'row-reverse', flexWrap: 'wrap', columnGap: '0.28em', ...style }}>
      {rtlPieces(text).map((w, i) => <span key={i}>{w}</span>)}
    </div>
  )
}

// The drawing library accepts only plain SVG elements inside <svg>, so the
// site's drawing components are run into the elements they return.
function plain(node) {
  if (Array.isArray(node)) return node.map(plain)
  if (!isValidElement(node)) return node
  if (typeof node.type === 'function') return plain(node.type(node.props))
  if (node.type === Fragment) return plain(node.props.children)
  if (node.props.children === undefined) return node
  return cloneElement(node, { children: plain(node.props.children) })
}

const rgba = (hex, a) => {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  return `rgba(${[0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)).join(',')},${a})`
}

// The picture across the top of a study's card: its photograph, or its subject
// drawing from the site at full height on its own background colour, with
// both sides of the drawing fading into that colour.
export function Picture({ photo, focus = 0.5, topic, width, height }) {
  if (photo) {
    const full = Math.round(width * 500 / 1200)
    return (
      <div style={{ position: 'absolute', top: 0, left: 0, width, height, display: 'flex', overflow: 'hidden' }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={photo} width={width} height={full} style={{ position: 'absolute', left: 0, top: -Math.round((full - height) * focus) }} />
      </div>
    )
  }
  const art = plain(TopicArt({ topic }).props.children)
  const parts = [art].flat(Infinity).filter(Boolean)
  const ground = parts.find((p) => p.type === 'rect')?.props.fill || NAVY
  // Slightly shorter than the space, so the streams cover little of it.
  const tall = height - 18
  const drawn = Math.round(tall * 360 / 150)
  const side = Math.round((width - drawn) / 2)
  const fade = 90
  return (
    <div style={{ position: 'absolute', top: 0, left: 0, width, height, display: 'flex', background: ground }}>
      <svg width={drawn} height={tall} viewBox="0 0 360 150" style={{ position: 'absolute', top: 0, left: side }}>{parts}</svg>
      <div style={{ position: 'absolute', top: 0, left: side - 1, width: fade, height, display: 'flex', background: `linear-gradient(90deg, ${rgba(ground, 1)}, ${rgba(ground, 0)})` }} />
      <div style={{ position: 'absolute', top: 0, left: side + drawn - fade + 1, width: fade, height, display: 'flex', background: `linear-gradient(90deg, ${rgba(ground, 0)}, ${rgba(ground, 1)})` }} />
    </div>
  )
}

// The two streams along the lower edge of every picture on the site
// (components/research/CardArt.jsx).
export function Streams({ width, top, height }) {
  return (
    <svg width={width + 4} height={height} viewBox="0 0 360 24" preserveAspectRatio="none" style={{ position: 'absolute', top, left: -2 }}>
      <path d="M0 17C60 9 120 25 180 18S300 9 360 15V24H0z" fill={NAVY} />
      <path d="M0 14C60 6 120 22 180 15S300 6 360 12" fill="none" stroke="#d4a75c" strokeWidth="1.1" />
      <path d="M0 9C60 2 120 16 180 10S300 2 360 7" fill="none" stroke={LIGHT} strokeWidth="0.7" />
    </svg>
  )
}
