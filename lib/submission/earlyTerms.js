// lib/submission/earlyTerms.js
//
// The submission form cannot be drawn until the agreement arrives from
// /api/submissions/terms, and that request used to start only after every
// script had downloaded. The submit page now writes the line below into its
// HTML, so the request starts while the scripts are still on the way; on a
// slow connection that saves a whole round trip. The form takes the answer
// once. An error, an unusable answer, or no script at all (arriving by a link
// inside the site) and the form asks by itself, as before.
//
// It is written as an async module so it runs as soon as it is read; an
// ordinary inline script would wait for the style sheets first. Low priority,
// so it never holds back the first paint.

const EARLY_TERMS_SCRIPT =
  "window.sarpTerms=fetch('/api/submissions/terms',{cache:'no-store',priority:'low'}).then(function(r){return r.json().then(function(b){return{status:r.status,body:b}})}).catch(function(){return null})"

const usable = (res) => Boolean(res && res.status === 200 && res.body && res.body.available && res.body.offer && res.body.offer.token)

// The early answer, or null when there is none to use.
async function takeEarlyTerms(win = typeof window === 'undefined' ? null : window) {
  const early = win && win.sarpTerms
  if (!early) return null
  delete win.sarpTerms
  const res = await early
  return usable(res) ? res : null
}

module.exports = { EARLY_TERMS_SCRIPT, takeEarlyTerms }
