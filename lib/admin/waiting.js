// Which submissions still wait for a decision, and which one to open after the
// one on screen, so a reviewer can move down the list without going back to it.
// Waiting means the sender has confirmed the details and nobody has decided.

const isWaiting = (x) => x.status === 'pending' && !!x.states?.confirmed

// The other waiting submissions, in the queue's order (newest first).
function waitingOthers(items, currentId) {
  return (items || []).filter((x) => x.paper_id !== currentId && isWaiting(x))
}

// The one below the current submission in the list, or the first one when the
// bottom has been reached. The current one is often no longer in the list (it
// has just been decided), so its date places it then.
function nextWaiting(items, currentId, submittedAt) {
  const list = (items || []).filter((x) => x.paper_id === currentId || isWaiting(x))
  const at = list.findIndex((x) => x.paper_id === currentId)
  if (at >= 0) return list[at + 1] || (at > 0 ? list[0] : null)
  const time = Date.parse(submittedAt)
  return list.find((x) => Date.parse(x.submitted_at) < time) || list[0] || null
}

module.exports = { nextWaiting, waitingOthers }
