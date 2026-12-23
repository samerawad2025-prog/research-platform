// lib/confirm/draft.js
//
// Corrections typed on the confirmation page and not yet confirmed, kept
// in this tab only (sessionStorage) so a reload, or a phone closing the
// tab to save memory, does not lose them. Nothing is sent anywhere, and
// closing the tab erases them.
//
// A draft is only put back over exactly the details it was typed over
// (`base`). If the stored record has changed since, the draft is dropped.

const PREFIX = 'sarp_confirm_draft_'

// The storage key names the submission without repeating its private
// token.
function draftKey(token) {
  let hash = 0x811c9dc5
  for (const ch of String(token)) {
    hash ^= ch.codePointAt(0)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return PREFIX + hash.toString(36)
}

const snapshot = (values, researchers) => JSON.stringify([values, researchers])

function tabStorage() {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage
  } catch {
    return null // blocked storage
  }
}

function clearDraft(token, storage = tabStorage()) {
  try {
    storage?.removeItem(draftKey(token))
  } catch {}
}

// Saves what is on screen, or removes the draft once it matches the base
// again.
function saveDraft(token, base, values, researchers, storage = tabStorage()) {
  if (snapshot(values, researchers) === base) return clearDraft(token, storage)
  try {
    storage?.setItem(draftKey(token), JSON.stringify({ base, values, researchers }))
  } catch {} // full or private mode: the page still works, without a draft
}

function readDraft(token, base, storage = tabStorage()) {
  let draft = null
  try {
    draft = JSON.parse(storage?.getItem(draftKey(token)) || 'null')
  } catch {}
  if (!draft) return null
  if (draft.base !== base || !draft.values || typeof draft.values !== 'object' || !Array.isArray(draft.researchers)) {
    clearDraft(token, storage)
    return null
  }
  return { values: draft.values, researchers: draft.researchers }
}

module.exports = { draftKey, snapshot, saveDraft, readDraft, clearDraft }
