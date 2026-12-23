// Original drawings for the study cards, one per subject, made for this
// platform. No photographs and no third-party art. They are decoration: the
// card's title says what the study is, so each drawing is hidden from screen
// readers, holds no words, and shows no finding (no rising or falling
// figures). Not mirrored in Arabic.

import { CONFLUENCE_PATHS } from '../Confluence'

const NAVY = '#122c42'
const TEAL = '#175a62'
const GOLD = '#d4a75c'
const GOLD_DEEP = '#b88b43'
const MIST = '#bfd6df'
const SAND = '#f5ead3'

// A stack of coins seen slightly from above, `n` coins sitting on `base`.
function Coins({ x, base, n, w = 30 }) {
  const rx = w / 2
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const y = base - i * 7
        return (
          <g key={i}>
            <path d={`M${x - rx} ${y - 6}v5a${rx} 4.5 0 0 0 ${w} 0v-5`} fill={GOLD_DEEP} />
            <ellipse cx={x} cy={y - 6} rx={rx} ry="4.5" fill={GOLD} stroke="#f0d49a" strokeWidth="1" />
          </g>
        )
      })}
    </g>
  )
}

// Insurance: an umbrella over two equal sets of savings, the calm period on
// one side of the handle and the storm on the other.
function Insurance() {
  return (
    <>
      <rect width="360" height="150" fill={NAVY} />
      <circle cx="180" cy="96" r="118" fill="#1b4257" opacity="0.55" />
      <g stroke={MIST} strokeWidth="2" strokeLinecap="round" opacity="0.8">
        <path d="M222 10l-5 11M250 18l-5 11M279 8l-5 11M301 28l-5 11M268 36l-5 11M325 14l-5 11M318 52l-5 11M292 64l-5 11M338 40l-5 11" />
      </g>
      <path d="M100 68C104 36 138 18 180 18s76 18 80 50c-7-7-18-7-27 0-7-7-19-7-27 0-7-7-19-7-26 0-7-7-19-7-27 0-7-7-19-7-26 0-9-7-20-7-27 0z" fill={GOLD} />
      <path d="M180 18c-18 8-27 26-27 50 7-7 19-7 27 0 8-7 20-7 27 0 0-24-9-42-27-50z" fill="#e8c583" />
      <path d="M180 10v8M180 68v52a8 8 0 0 1-16 0" fill="none" stroke="#f7ecd6" strokeWidth="3.5" strokeLinecap="round" />
      <Coins x={116} base={132} n={3} />
      <Coins x={150} base={132} n={5} />
      <Coins x={210} base={132} n={5} />
      <Coins x={244} base={132} n={3} />
      <path d="M36 133h288" stroke={MIST} strokeWidth="2" strokeLinecap="round" opacity="0.45" />
    </>
  )
}

// Dots on a grid inside a simplified outline of Africa.
const AFRICA_DOTS = 'M224.1 10.1h0M230 10.1h0M235.9 10.1h0M206.5 16h0M212.4 16h0M218.3 16h0M224.1 16h0M230 16h0M235.9 16h0M241.8 16h0M200.6 21.9h0M206.5 21.9h0M212.4 21.9h0M218.3 21.9h0M224.1 21.9h0M230 21.9h0M235.9 21.9h0M241.8 21.9h0M247.6 21.9h0M253.5 21.9h0M259.4 21.9h0M265.3 21.9h0M271.1 21.9h0M277 21.9h0M194.8 27.8h0M200.6 27.8h0M206.5 27.8h0M212.4 27.8h0M218.3 27.8h0M224.1 27.8h0M230 27.8h0M235.9 27.8h0M241.8 27.8h0M247.6 27.8h0M253.5 27.8h0M259.4 27.8h0M265.3 27.8h0M271.1 27.8h0M277 27.8h0M194.8 33.6h0M200.6 33.6h0M206.5 33.6h0M212.4 33.6h0M218.3 33.6h0M224.1 33.6h0M230 33.6h0M235.9 33.6h0M241.8 33.6h0M247.6 33.6h0M253.5 33.6h0M259.4 33.6h0M265.3 33.6h0M271.1 33.6h0M277 33.6h0M282.9 33.6h0M194.8 39.5h0M200.6 39.5h0M206.5 39.5h0M212.4 39.5h0M218.3 39.5h0M224.1 39.5h0M230 39.5h0M235.9 39.5h0M241.8 39.5h0M247.6 39.5h0M253.5 39.5h0M259.4 39.5h0M265.3 39.5h0M271.1 39.5h0M277 39.5h0M282.9 39.5h0M194.8 45.4h0M200.6 45.4h0M206.5 45.4h0M212.4 45.4h0M218.3 45.4h0M224.1 45.4h0M230 45.4h0M235.9 45.4h0M241.8 45.4h0M247.6 45.4h0M253.5 45.4h0M259.4 45.4h0M265.3 45.4h0M271.1 45.4h0M277 45.4h0M282.9 45.4h0M194.8 51.3h0M200.6 51.3h0M206.5 51.3h0M212.4 51.3h0M218.3 51.3h0M224.1 51.3h0M230 51.3h0M235.9 51.3h0M241.8 51.3h0M247.6 51.3h0M253.5 51.3h0M259.4 51.3h0M265.3 51.3h0M271.1 51.3h0M277 51.3h0M282.9 51.3h0M288.7 51.3h0M294.6 51.3h0M194.8 57.1h0M200.6 57.1h0M206.5 57.1h0M212.4 57.1h0M218.3 57.1h0M224.1 57.1h0M230 57.1h0M235.9 57.1h0M241.8 57.1h0M247.6 57.1h0M253.5 57.1h0M259.4 57.1h0M265.3 57.1h0M271.1 57.1h0M277 57.1h0M282.9 57.1h0M288.7 57.1h0M294.6 57.1h0M300.5 57.1h0M306.4 57.1h0M200.6 63h0M206.5 63h0M212.4 63h0M218.3 63h0M224.1 63h0M230 63h0M235.9 63h0M241.8 63h0M247.6 63h0M253.5 63h0M259.4 63h0M265.3 63h0M271.1 63h0M277 63h0M282.9 63h0M288.7 63h0M294.6 63h0M300.5 63h0M306.4 63h0M241.8 68.9h0M247.6 68.9h0M253.5 68.9h0M259.4 68.9h0M265.3 68.9h0M271.1 68.9h0M277 68.9h0M282.9 68.9h0M288.7 68.9h0M294.6 68.9h0M300.5 68.9h0M235.9 74.8h0M241.8 74.8h0M247.6 74.8h0M253.5 74.8h0M259.4 74.8h0M265.3 74.8h0M271.1 74.8h0M277 74.8h0M282.9 74.8h0M288.7 74.8h0M294.6 74.8h0M241.8 80.6h0M247.6 80.6h0M253.5 80.6h0M259.4 80.6h0M265.3 80.6h0M271.1 80.6h0M277 80.6h0M282.9 80.6h0M288.7 80.6h0M241.8 86.5h0M247.6 86.5h0M253.5 86.5h0M259.4 86.5h0M265.3 86.5h0M271.1 86.5h0M277 86.5h0M282.9 86.5h0M288.7 86.5h0M247.6 92.4h0M253.5 92.4h0M259.4 92.4h0M265.3 92.4h0M271.1 92.4h0M277 92.4h0M282.9 92.4h0M288.7 92.4h0M247.6 98.2h0M253.5 98.2h0M259.4 98.2h0M265.3 98.2h0M271.1 98.2h0M277 98.2h0M282.9 98.2h0M288.7 98.2h0M306.4 98.2h0M241.8 104.1h0M247.6 104.1h0M253.5 104.1h0M259.4 104.1h0M265.3 104.1h0M271.1 104.1h0M277 104.1h0M282.9 104.1h0M300.5 104.1h0M306.4 104.1h0M247.6 110h0M253.5 110h0M259.4 110h0M265.3 110h0M271.1 110h0M277 110h0M300.5 110h0M247.6 115.9h0M253.5 115.9h0M259.4 115.9h0M265.3 115.9h0M271.1 115.9h0M277 115.9h0M300.5 115.9h0M247.6 121.7h0M253.5 121.7h0M259.4 121.7h0M265.3 121.7h0M271.1 121.7h0M277 121.7h0M253.5 127.6h0M259.4 127.6h0M265.3 127.6h0M271.1 127.6h0M253.5 133.5h0M259.4 133.5h0M265.3 133.5h0'

// Finance, technology and sustainability across Africa: the continent as a
// network, and a seedling growing from savings.
function AfricaEconomy() {
  return (
    <>
      <rect width="360" height="150" fill={TEAL} />
      <circle cx="250" cy="75" r="92" fill="#1f6f78" />
      <path d={AFRICA_DOTS} stroke="#cfe9e8" strokeWidth="3.4" strokeLinecap="round" opacity="0.6" fill="none" />
      <g stroke={GOLD} strokeWidth="1.6" fill="none" strokeLinecap="round">
        <path d="M277 46Q270 34 275 21M277 46Q238 22 206 14M277 46Q248 44 225 63M277 46Q286 60 285 77M285 77Q266 96 269 121M225 63Q200 66 189 48" />
      </g>
      <g fill={GOLD} stroke={TEAL} strokeWidth="2">
        <circle cx="277" cy="46" r="6" />
        <circle cx="275" cy="21" r="4.5" />
        <circle cx="225" cy="63" r="4.5" />
        <circle cx="285" cy="77" r="4.5" />
        <circle cx="269" cy="121" r="4.5" />
        <circle cx="189" cy="48" r="4.5" />
        <circle cx="206" cy="14" r="4.5" />
      </g>
      <Coins x={62} base={130} n={3} w={34} />
      <Coins x={100} base={130} n={6} w={34} />
      <path d="M100 89V56" stroke="#a9d3ad" strokeWidth="3" strokeLinecap="round" />
      <path d="M100 68C83 70 72 61 71 47c16-2 29 6 29 21z" fill="#8fc596" />
      <path d="M100 58c-1-17 11-28 29-27 1 17-11 28-29 27z" fill="#b5dbae" />
      <path d="M32 131h112" stroke="#cfe9e8" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
    </>
  )
}

// Recovery of small industry in Khartoum: workshops on the river bank, one
// being rebuilt, joined to each other.
function Industry() {
  return (
    <>
      <rect width="360" height="150" fill={SAND} />
      <circle cx="304" cy="34" r="17" fill="#e9c98b" />
      <g fill="none" stroke={TEAL} strokeWidth="1.8" strokeDasharray="1 6" strokeLinecap="round">
        <path d="M70 56Q120 10 172 42M186 42Q230 14 276 62" />
      </g>
      <g fill={SAND} stroke={TEAL} strokeWidth="3">
        <circle cx="70" cy="58" r="6" />
        <circle cx="179" cy="44" r="6" />
        <circle cx="276" cy="64" r="6" />
      </g>
      {/* first workshop, working */}
      <rect x="42" y="72" width="9" height="26" fill={NAVY} />
      <g fill="#d9c8a4"><circle cx="50" cy="63" r="5" /><circle cx="56" cy="52" r="7" opacity="0.8" /></g>
      <path d="M34 124V92l22 13V92l22 13V92l22 13v19z" fill={NAVY} />
      <path d="M42 112h9v12h-9zM60 112h9v8h-9zM78 112h9v8h-9z" fill={GOLD} />
      {/* second workshop, being rebuilt under a crane */}
      <path d="M146 124V86h66v38z" fill="#2d5a6b" />
      <path d="M157 98h11v10h-11zM190 98h11v10h-11zM173 108h12v16h-12z" fill={SAND} />
      <g stroke={GOLD_DEEP} strokeWidth="1.8" fill="none">
        <path d="M212 124V80M228 124V80M212 82h16M212 98h16M212 112h16M212 98l16-16M212 112l16-14M212 124l16-12" />
      </g>
      <g stroke={NAVY} strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M134 124V24h62M134 40l17-16" />
      </g>
      <path d="M186 24v34" stroke={NAVY} strokeWidth="1.5" />
      <path d="M164 70l22-12 22 12v7h-44z" fill={GOLD} />
      {/* third workshop: a warehouse */}
      <path d="M246 124V92q31-24 62 0v32z" fill={NAVY} />
      <path d="M262 124V98h30v26z" fill={GOLD} />
      <path d="M262 104h30M262 111h30M262 118h30" stroke={NAVY} strokeWidth="1.5" />
      {/* the Nile */}
      <path d="M0 124h360v26H0z" fill="#2b7c86" />
      <path d="M0 134c30-6 60 6 90 0s60-6 90 0 60 6 90 0 60-6 90 0" fill="none" stroke="#bfe0e2" strokeWidth="2" opacity="0.8" />
      <path d="M0 144c30 6 60-6 90 0s60 6 90 0 60-6 90 0 60 6 90 0" fill="none" stroke="#bfe0e2" strokeWidth="1.5" opacity="0.45" />
    </>
  )
}

// Any other subject: the two Niles meeting at Khartoum.
function ConfluenceArt() {
  return (
    <>
      <rect width="360" height="150" fill="#e3eff1" />
      <g fill="none" stroke={TEAL} strokeWidth="1.8" strokeLinecap="round" transform="translate(78 -34) scale(0.5)">
        {CONFLUENCE_PATHS.map((p) => <path key={p.d} d={p.d} opacity={Math.min(1, p.opacity + 0.15)} vectorEffect="non-scaling-stroke" />)}
      </g>
      <g>
        <path d="M58 30h50l20 20v74a5 5 0 0 1-5 5H58a5 5 0 0 1-5-5V35a5 5 0 0 1 5-5z" fill="#fff" stroke={NAVY} strokeWidth="2.5" />
        <path d="M108 30v15a5 5 0 0 0 5 5h15" fill="none" stroke={NAVY} strokeWidth="2.5" />
        <path d="M67 64h46M67 76h46M67 88h46M67 100h30" stroke={MIST} strokeWidth="4" strokeLinecap="round" />
        <path d="M67 50h24" stroke={GOLD_DEEP} strokeWidth="5" strokeLinecap="round" />
      </g>
    </>
  )
}

// Medicine and public health: a stethoscope listening to a steady pulse. No
// cross: the red cross is a protected emblem.
function Health() {
  return (
    <>
      <rect width="360" height="150" fill={NAVY} />
      <circle cx="262" cy="74" r="96" fill="#1b4257" opacity="0.55" />
      <path d="M18 88h74l9-24 14 50 13-40 8 14h78" fill="none" stroke={MIST} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
      <g fill="none" stroke={GOLD} strokeWidth="6" strokeLinecap="round">
        <path d="M218 24c-12 6-14 24-8 40 6 17 20 26 34 26s28-9 34-26c6-16 4-34-8-40" />
        <path d="M244 90v14c0 17 14 28 30 28s30-11 30-28v-12" />
      </g>
      <g fill={SAND}><circle cx="219" cy="23" r="6" /><circle cx="269" cy="23" r="6" /></g>
      <circle cx="304" cy="78" r="17" fill={GOLD} />
      <circle cx="304" cy="78" r="9" fill="#2d5a6b" />
    </>
  )
}

// Farming and food: sorghum beside a field fed by an irrigation channel.
function Agriculture() {
  const head = (x, y, key) => (
    <g key={key} fill={GOLD_DEEP}>
      {[[0, -18], [-6, -11], [6, -11], [0, -8], [-8, -2], [8, -2], [0, 1], [-6, 7], [6, 7], [0, 10]].map(([dx, dy]) => (
        <ellipse key={`${dx},${dy}`} cx={x + dx} cy={y + dy} rx="4.6" ry="6" />
      ))}
    </g>
  )
  return (
    <>
      <rect width="360" height="150" fill={SAND} />
      <circle cx="286" cy="38" r="20" fill="#e9c98b" />
      <path d="M0 92c60-14 120-14 180-6s120 6 180-4v68H0z" fill="#c9b47e" />
      <g stroke="#a98f55" strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M214 98L136 150M244 100L196 150M276 100L262 150M308 98L330 150M338 94L380 132" />
      </g>
      <path d="M156 90c12 8 14 22 0 34-14 13-18 18-6 26h34c-14-8-8-14 4-26 14-14 6-30-10-35z" fill="#2b7c86" />
      <g stroke={TEAL} strokeWidth="3.5" fill="none" strokeLinecap="round">
        <path d="M46 150V66M80 150V52M112 150V76" />
        <path d="M46 108c-16-4-24-14-26-26M46 98c14-4 22-14 24-24M80 96c-16-4-24-14-26-26M80 118c14-4 24-14 26-26M112 116c14-3 22-12 25-24" />
      </g>
      {head(46, 56, 'a')}
      {head(80, 42, 'b')}
      {head(112, 66, 'c')}
    </>
  )
}

// Water, climate and the environment: a drop, the river and an acacia.
function Environment() {
  return (
    <>
      <rect width="360" height="150" fill="#e3eff1" />
      <circle cx="78" cy="40" r="18" fill="#e9c98b" />
      <path d="M0 112c46-12 108-12 172 14H0z" fill="#d9c8a4" />
      <path d="M56 114V84M56 96l-14-14M56 90l16-12" stroke={NAVY} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M14 76c6-12 20-16 30-12 8-8 26-8 34 0 14-3 26 4 28 14-20 6-72 6-92-2z" fill="#3f7d66" />
      <path d="M262 18c22 30 40 52 40 74a40 40 0 0 1-80 0c0-22 18-44 40-74z" fill={TEAL} />
      <path d="M240 96a22 22 0 0 0 16 20" fill="none" stroke="#bfe0e2" strokeWidth="5" strokeLinecap="round" />
      <path d="M0 126h360v24H0z" fill="#2b7c86" />
      <path d="M0 134c30-6 60 6 90 0s60-6 90 0 60 6 90 0 60-6 90 0" fill="none" stroke="#bfe0e2" strokeWidth="2" opacity="0.8" />
      <path d="M0 144c30 6 60-6 90 0s60 6 90 0 60-6 90 0 60 6 90 0" fill="none" stroke="#bfe0e2" strokeWidth="1.5" opacity="0.45" />
    </>
  )
}

// Education: an open book under a lamp.
function Education() {
  return (
    <>
      <rect width="360" height="150" fill={TEAL} />
      <path d="M92 24l74 108H18z" fill="#f7ecd6" opacity="0.14" />
      <g fill="none" stroke={MIST} strokeWidth="4" strokeLinecap="round">
        <path d="M30 138h60M60 138L42 92l44-52" />
      </g>
      <path d="M78 30l28 20a18 18 0 0 1-28-20z" fill={GOLD} />
      <g>
        <path d="M118 118c30-12 62-12 90 4V54c-28-16-60-16-90-4z" fill="#fdf8ec" />
        <path d="M298 118c-30-12-62-12-90 4V54c28-16 60-16 90-4z" fill={SAND} />
        <path d="M208 54v68" stroke={GOLD_DEEP} strokeWidth="2" />
        <g stroke="#b9ab8b" strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M134 66c20-6 40-5 58 3M134 80c20-6 40-5 58 3M134 94c20-6 40-5 58 3M224 69c18-8 38-9 58-3M224 83c18-8 38-9 58-3M224 97c18-8 38-9 58-3" />
        </g>
        <path d="M262 46v32l-9-8-9 8V45" fill={GOLD} />
        <path d="M108 124c34-12 70-10 100 8 30-18 66-20 100-8" fill="none" stroke={NAVY} strokeWidth="5" strokeLinecap="round" />
      </g>
    </>
  )
}

// Energy and engineering: a solar array and a bridge over the river.
function Energy() {
  return (
    <>
      <rect width="360" height="150" fill={SAND} />
      <circle cx="66" cy="44" r="20" fill={GOLD} />
      <g stroke={GOLD} strokeWidth="3" strokeLinecap="round">
        <path d="M66 10v8M66 70v8M32 44h8M92 44h8M42 20l6 6M84 62l6 6M90 20l-6 6M48 62l-6 6" />
      </g>
      <g stroke={TEAL} strokeWidth="3" fill="none">
        <path d="M178 112q68-70 136 0M178 112h136M200 94v18M222 80v32M246 74v38M270 80v32M292 94v18" />
      </g>
      <path d="M0 112h360v38H0z" fill="#2b7c86" />
      <path d="M0 126c30-6 60 6 90 0s60-6 90 0 60 6 90 0 60-6 90 0" fill="none" stroke="#bfe0e2" strokeWidth="2" opacity="0.7" />
      <path d="M36 134l26-52h104l-18 52z" fill={NAVY} />
      <g stroke="#6f96a5" strokeWidth="1.6">
        <path d="M49 108h107M56 95h105M62 134l26-52M88 134l24-52M114 134l24-52" />
      </g>
    </>
  )
}

// Computing and information systems: a processor wired to its network.
function Computing() {
  return (
    <>
      <rect width="360" height="150" fill={NAVY} />
      <g stroke={GOLD} strokeWidth="2" fill="none">
        <path d="M150 58H96L74 36H44M150 75H58M150 92h-46l-24 24H38M210 58h54l20-20h34M210 75h90M210 92h40l26 26h42M164 45V26l-18-14M196 45V14M164 105v26M196 105v18l20 16" />
      </g>
      <g fill={NAVY} stroke={GOLD} strokeWidth="2.5">
        <circle cx="44" cy="36" r="6" /><circle cx="58" cy="75" r="6" /><circle cx="38" cy="116" r="6" />
        <circle cx="318" cy="38" r="6" /><circle cx="300" cy="75" r="6" /><circle cx="318" cy="118" r="6" />
        <circle cx="146" cy="12" r="5" /><circle cx="196" cy="14" r="5" /><circle cx="164" cy="131" r="5" /><circle cx="216" cy="139" r="5" />
      </g>
      <rect x="150" y="45" width="60" height="60" rx="12" fill={TEAL} stroke={MIST} strokeWidth="2.5" />
      <rect x="166" y="61" width="28" height="28" rx="6" fill="#cfe9e8" opacity="0.9" />
      <circle cx="180" cy="75" r="6" fill={GOLD_DEEP} />
    </>
  )
}

// Law and governance: the scales, level.
function Law() {
  return (
    <>
      <rect width="360" height="150" fill={TEAL} />
      <circle cx="180" cy="80" r="100" fill="#1f6f78" />
      <g stroke={GOLD} strokeWidth="5" fill="none" strokeLinecap="round">
        <path d="M180 30v98M150 128h60M96 40h168" />
      </g>
      <circle cx="180" cy="28" r="8" fill={GOLD} />
      <g stroke="#f7ecd6" strokeWidth="2" fill="none">
        <path d="M96 40L68 92M96 40l28 52M264 40l-28 52M264 40l28 52" />
      </g>
      <path d="M62 92h68c-4 16-18 24-34 24s-30-8-34-24zM230 92h68c-4 16-18 24-34 24s-30-8-34-24z" fill={SAND} />
      <path d="M126 134h108" stroke={MIST} strokeWidth="6" strokeLinecap="round" />
    </>
  )
}

// Money, banking, accounting and economics: a bank front and its savings.
function Finance() {
  return (
    <>
      <rect width="360" height="150" fill={SAND} />
      <circle cx="292" cy="40" r="34" fill="#ecd9ae" />
      <path d="M62 56l74-36 74 36z" fill={NAVY} />
      <circle cx="136" cy="42" r="7" fill={GOLD} />
      <path d="M62 56h148v9H62zM56 120h160v8H56zM46 128h180v8H46z" fill={NAVY} />
      <path d="M74 69h16v47H74zM107 69h16v47h-16zM149 69h16v47h-16zM182 69h16v47h-16z" fill={TEAL} />
      <Coins x={256} base={136} n={4} w={34} />
      <Coins x={294} base={136} n={7} w={34} />
      <path d="M24 137h312" stroke={TEAL} strokeWidth="2" strokeLinecap="round" opacity="0.5" />
    </>
  )
}

const ART = {
  insurance: Insurance, 'africa-economy': AfricaEconomy, industry: Industry, health: Health,
  agriculture: Agriculture, environment: Environment, education: Education, energy: Energy,
  computing: Computing, law: Law, finance: Finance, confluence: ConfluenceArt,
}

export default function TopicArt({ topic }) {
  const Art = ART[topic] || ConfluenceArt
  return (
    <svg viewBox="0 0 360 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <Art />
    </svg>
  )
}
