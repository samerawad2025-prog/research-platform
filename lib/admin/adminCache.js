// What the review list last showed, kept in memory only while this tab is
// open, so going back to it is instant. The list is still fetched again every
// time; this only fills the screen while that happens. Cleared on sign-out.
const pages = new Map()
let view = null
// What the screen that opens next should say or do, set by the one before it.
let arrival = null

const EMPTY = { status: '', institution: '', confirmed: '', q: '' }

export function queueView() {
  return view || { draft: EMPTY, applied: EMPTY, offset: 0 }
}
export function saveQueueView(next) {
  view = next
}
export function readQueue(key) {
  return pages.get(key) || null
}
export function writeQueue(key, data) {
  pages.set(key, data)
}

// Used for the heading of a submission while its details load.
export function peekQueueItem(paperId) {
  for (const data of pages.values()) {
    const hit = data.items?.find((x) => x.paper_id === paperId)
    if (hit) return hit
  }
  return null
}

// A decision or a deletion changes what the list should show; correct the
// cached copy so an old state never flashes up.
export function patchQueueItem(paperId, patch) {
  for (const [key, data] of pages) {
    pages.set(key, { ...data, items: data.items.map((x) => (x.paper_id === paperId ? patch(x) : x)) })
  }
}
export function forgetQueue() {
  pages.clear()
}
export function setArrival(next) {
  arrival = next
}
export function readArrival(paperId) {
  return arrival?.to === paperId ? arrival : null
}
export function clearArrival() {
  arrival = null
}
export function clearAdminCache() {
  pages.clear()
  view = null
  arrival = null
}
