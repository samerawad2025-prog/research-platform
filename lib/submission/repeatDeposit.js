// lib/submission/repeatDeposit.js
//
// Submitting several works one after another: a department contact or
// supervisor with a batch of theses, or a graduate with two papers. When a
// submission is stored, this tab remembers who sent it and how they chose to
// share it, so the next form can start filled in. The form only does that
// when it is opened with "Submit another" (/submit?again=1), so a shared
// computer does not hand one person's details to whoever types the address
// next.
//
// Kept in this tab only (sessionStorage), for a few hours. Never kept: the
// file itself, the authors, the tick that accepts the agreement, the optional
// reader permission or any private link. Every deposit is accepted again.

const KEY = 'sarp_repeat_deposit'
const MAX_AGE_MS = 4 * 60 * 60 * 1000
// How many sent files are remembered, to warn about the same one twice.
const MAX_FILES = 50

const ROLES = ['author', 'coauthor', 'authorized_depositor']
const SETTINGS = ['record_abstract_fulltext', 'record_abstract']
const PROCESSING = ['automatic', 'manual']

function tabStorage() {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage
  } catch {
    return null // blocked storage
  }
}

const text = (value, max) => typeof value === 'string' && value.length <= max

// Exactly these fields, each checked: nothing else is ever stored, and a
// damaged or edited entry is ignored.
function cleanDetails(details) {
  if (!details || typeof details !== 'object') return null
  const { fullName, email, whatsapp, whatsappCountry, role, setting, processing } = details
  if (!text(fullName, 200) || !fullName.trim() || !text(email, 254) || !email.trim()) return null
  if (!text(whatsapp, 40) || !text(whatsappCountry, 2) || !/^[A-Z]{2}$/.test(whatsappCountry)) return null
  if (!ROLES.includes(role) || !SETTINGS.includes(setting) || !PROCESSING.includes(processing)) return null
  return { fullName, email, whatsapp, whatsappCountry, role, setting, processing }
}

const fileId = (file) => (file && typeof file.name === 'string' && Number.isInteger(file.size) ? [file.name, file.size] : null)
const sameFile = (a, b) => a[0] === b[0] && a[1] === b[1]

// What the last submission from this tab was, or null when there is none (or
// it is too old).
function readDeposit({ store = tabStorage(), now = Date.now() } = {}) {
  let entry = null
  try {
    entry = JSON.parse(store?.getItem(KEY) || 'null')
  } catch {}
  const details = cleanDetails(entry?.details)
  if (!details || !(entry.expiresAt > now)) return null
  const files = Array.isArray(entry.files) ? entry.files.filter((f) => Array.isArray(f) && typeof f[0] === 'string' && Number.isInteger(f[1])) : []
  return { details, files }
}

// Called once a submission is stored. `file` is the one that was sent.
function rememberDeposit(details, file, { store = tabStorage(), now = Date.now() } = {}) {
  const clean = cleanDetails(details)
  if (!clean || !store) return false
  const sent = fileId(file)
  const files = (readDeposit({ store, now })?.files || []).filter((f) => !sent || !sameFile(f, sent))
  if (sent) files.push(sent)
  try {
    store.setItem(KEY, JSON.stringify({ expiresAt: now + MAX_AGE_MS, details: clean, files: files.slice(-MAX_FILES) }))
    return true
  } catch {
    return false // full or private mode: the next form simply starts empty
  }
}

function forgetDeposit({ store = tabStorage() } = {}) {
  try {
    store?.removeItem(KEY)
  } catch {}
}

// A file with the same name and size as one already sent from this tab:
// probably the same work chosen twice. Only a warning; the person decides.
function alreadySent(file, options) {
  const id = fileId(file)
  return Boolean(id && readDeposit(options)?.files.some((f) => sameFile(f, id)))
}

module.exports = { ROLES, SETTINGS, PROCESSING, MAX_AGE_MS, MAX_FILES, readDeposit, rememberDeposit, forgetDeposit, alreadySent }
